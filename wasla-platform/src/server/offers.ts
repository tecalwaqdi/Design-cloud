import "server-only";
import type { PartCondition } from "@prisma/client";
import { db } from "./db";
import { getSettings } from "./settings";
import { nextCode } from "./codes";
import { requestEvent, audit } from "./audit";
import { schedule, cancelJobs } from "./jobs";
import { round2 } from "@/lib/utils";

export type OfferInput = {
  items: { requestItemId: string; available: boolean; condition: PartCondition; quantity: number; unitPrice: number; note?: string | null }[];
  deliveryAvailable: boolean;
  deliveryFee: number;
  deliveryDays?: number | null;
  preparationHours?: number | null;
  warrantyMonths: number;
  validityHours: number;
  notes?: string | null;
};

export async function loadRoutingForSupplier(where: { token: string } | { id: string; supplierId: string }) {
  const routing = await db.requestRouting.findFirst({
    where: "token" in where ? { token: where.token } : { id: where.id, supplierId: where.supplierId },
    include: {
      supplier: true,
      request: {
        include: {
          city: true,
          make: true,
          model: true,
          items: { include: { part: { include: { category: true } } } },
          offers: { where: {}, include: { items: true } },
        },
      },
    },
  });
  if (!routing) return null;
  const offer = routing.request.offers.find((o) => o.supplierId === routing.supplierId) ?? null;
  return { routing, request: routing.request, offer, supplier: routing.supplier };
}

export function routingIsOpen(r: { status: string; tokenExpiresAt: Date }, requestStatus: string) {
  return ["OPEN", "HAS_OFFERS"].includes(requestStatus) && r.tokenExpiresAt > new Date() && r.status !== "EXPIRED";
}

export async function markViewed(routingId: string) {
  await db.requestRouting.updateMany({ where: { id: routingId, status: "NOTIFIED" }, data: { status: "VIEWED", viewedAt: new Date() } });
}

export async function submitOffer(routingId: string, input: OfferInput) {
  const s = await getSettings();
  const routing = await db.requestRouting.findUnique({
    where: { id: routingId },
    include: { supplier: true, request: { include: { items: true } } },
  });
  if (!routing) throw new Error("الطلب غير موجود");
  const { request, supplier } = routing;
  if (supplier.status !== "ACTIVE") throw new Error("حسابك غير نشط حاليًا");
  if (!routingIsOpen(routing, request.status)) throw new Error("انتهت مهلة تقديم العروض على هذا الطلب");
  const existing = await db.offer.findUnique({ where: { requestId_supplierId: { requestId: request.id, supplierId: supplier.id } } });
  if (existing && existing.status !== "SUBMITTED") throw new Error("لا يمكن تعديل العرض بعد اختياره");

  const itemMap = new Map(request.items.map((i) => [i.id, i]));
  const lines = input.items.filter((i) => itemMap.has(i.requestItemId));
  if (lines.length !== request.items.length) throw new Error("يجب تحديد حالة كل صنف");
  const available = lines.filter((l) => l.available);
  if (available.length === 0) throw new Error("حدد صنفًا متوفرًا واحدًا على الأقل، أو اختر «غير متوفر»");

  const computed = lines.map((l) => {
    const req = itemMap.get(l.requestItemId)!;
    if (!l.available) return { ...l, quantity: 0, unitPrice: 0, lineTotal: 0 };
    const qty = Math.floor(l.quantity);
    if (qty < 1 || qty > req.quantity) throw new Error(`الكمية غير صحيحة للصنف: ${req.name}`);
    if (!(l.unitPrice > 0) || l.unitPrice > 1_000_000) throw new Error(`السعر غير صحيح للصنف: ${req.name}`);
    return { ...l, quantity: qty, unitPrice: round2(l.unitPrice), lineTotal: round2(qty * l.unitPrice) };
  });
  const subtotal = round2(computed.reduce((a, c) => a + c.lineTotal, 0));
  const deliveryFee = input.deliveryAvailable ? round2(Math.max(0, input.deliveryFee)) : 0;
  const total = round2(subtotal + deliveryFee);
  const validityHours = Math.min(168, Math.max(2, Math.floor(input.validityHours || s.timing.offerValidityHours)));
  const validUntil = new Date(Math.min(Date.now() + validityHours * 3600_000, request.expiresAt.getTime() + 24 * 3600_000));

  const offer = await db.$transaction(async (tx) => {
    const data = {
      subtotal,
      deliveryAvailable: input.deliveryAvailable,
      deliveryFee,
      deliveryDays: input.deliveryAvailable ? input.deliveryDays ?? null : null,
      preparationHours: input.preparationHours ?? null,
      warrantyMonths: Math.max(0, Math.min(60, Math.floor(input.warrantyMonths))),
      validUntil,
      vatRegistered: supplier.vatRegistered,
      total,
      notes: input.notes?.trim() || null,
    };
    let o;
    if (existing) {
      await tx.offerItem.deleteMany({ where: { offerId: existing.id } });
      o = await tx.offer.update({ where: { id: existing.id }, data });
    } else {
      o = await tx.offer.create({ data: { ...data, code: await nextCode("offer", tx), requestId: request.id, supplierId: supplier.id } });
    }
    await tx.offerItem.createMany({
      data: computed.map((c) => ({
        offerId: o.id,
        requestItemId: c.requestItemId,
        available: c.available,
        condition: c.condition,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
        lineTotal: c.lineTotal,
        note: c.note?.trim() || null,
      })),
    });
    await tx.requestRouting.update({ where: { id: routing.id }, data: { status: "OFFERED", respondedAt: new Date() } });
    if (request.status === "OPEN") await tx.request.update({ where: { id: request.id }, data: { status: "HAS_OFFERS" } });
    await requestEvent(request.id, "offer", `${existing ? "عدّل" : "قدّم"} مورد العرض ${o.code} بإجمالي ${total} ر.س`, supplier.code, tx);
    return o;
  });

  await cancelJobs(`remind:${routing.id}`);
  await schedule("customer_offers_digest", new Date(Date.now() + 5 * 60_000), { requestId: request.id }, `digest:${request.id}`);
  const expiringAt = new Date(validUntil.getTime() - 3 * 3600_000);
  if (expiringAt > new Date()) {
    await schedule("customer_offer_expiring", expiringAt, { requestId: request.id }, `expiring:${request.id}`);
  }
  await audit({ type: "supplier", id: supplier.id, name: supplier.name }, existing ? "offer.update" : "offer.create", "Offer", offer.id, { total });
  return offer;
}

export async function declineRouting(routingId: string, reason?: string) {
  const routing = await db.requestRouting.findUnique({ where: { id: routingId }, include: { request: true, supplier: true } });
  if (!routing) throw new Error("الطلب غير موجود");
  const offer = await db.offer.findUnique({ where: { requestId_supplierId: { requestId: routing.requestId, supplierId: routing.supplierId } } });
  if (offer && offer.status !== "SUBMITTED") throw new Error("تم اختيار عرضك بالفعل");
  await db.$transaction(async (tx) => {
    if (offer) await tx.offer.update({ where: { id: offer.id }, data: { status: "WITHDRAWN" } });
    await tx.requestRouting.update({
      where: { id: routing.id },
      data: { status: "DECLINED", respondedAt: new Date(), declineReason: reason?.slice(0, 200) || "غير متوفر" },
    });
    await requestEvent(routing.requestId, "declined", `اعتذر المورد ${routing.supplier.code}: ${reason || "غير متوفر"}`, routing.supplier.code, tx);
    if (offer && routing.request.status === "HAS_OFFERS") {
      const remaining = await tx.offer.count({ where: { requestId: routing.requestId, status: "SUBMITTED" } });
      if (remaining === 0) await tx.request.update({ where: { id: routing.requestId }, data: { status: "OPEN" } });
    }
  });
  await cancelJobs(`remind:${routing.id}`);
}
