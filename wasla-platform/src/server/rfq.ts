import "server-only";
import type { Request as Rfq } from "@prisma/client";
import { db } from "./db";
import { getSettings, type PlatformSettings } from "./settings";
import { nextCode, secureToken } from "./codes";
import { requestEvent, audit } from "./audit";
import { schedule } from "./jobs";
import { sendWhatsApp } from "./whatsapp";
import { blockedSupplierIds } from "./credit";
import { appUrl } from "./links";

export type NewRequestInput = {
  cityId: string;
  makeId: string;
  modelId: string;
  year: number;
  engine?: string | null;
  vin?: string | null;
  notes?: string | null;
  imageUrls?: string[];
  items: { partId?: string | null; name: string; quantity: number; partNumber?: string | null; note?: string | null }[];
};

export async function createRequest(customerId: string, input: NewRequestInput) {
  const s = await getSettings();
  const [city, model] = await Promise.all([
    db.city.findFirst({ where: { id: input.cityId, active: true } }),
    db.carModel.findFirst({ where: { id: input.modelId, makeId: input.makeId, active: true } }),
  ]);
  if (!city) throw new Error("المدينة غير متاحة حاليًا");
  if (!model) throw new Error("بيانات السيارة غير صحيحة");
  if (input.year < model.yearFrom || input.year > model.yearTo) throw new Error("سنة الصنع غير متوافقة مع الموديل");
  if (input.items.length === 0) throw new Error("أضف قطعة واحدة على الأقل");

  const partIds = input.items.map((i) => i.partId).filter((x): x is string => Boolean(x));
  const parts = partIds.length ? await db.part.findMany({ where: { id: { in: partIds }, active: true }, select: { id: true, name: true } }) : [];
  const partMap = new Map(parts.map((p) => [p.id, p]));

  const request = await db.$transaction(async (tx) => {
    const code = await nextCode("request", tx);
    const r = await tx.request.create({
      data: {
        code,
        customerId,
        cityId: city.id,
        makeId: input.makeId,
        modelId: model.id,
        year: input.year,
        engine: input.engine || null,
        vin: input.vin ? input.vin.toUpperCase() : null,
        notes: input.notes || null,
        imageUrls: input.imageUrls ?? [],
        expiresAt: new Date(Date.now() + s.timing.requestExpiryHours * 3600_000),
        items: {
          create: input.items.map((i) => {
            const part = i.partId ? partMap.get(i.partId) : undefined;
            return {
              partId: part?.id ?? null,
              name: part?.name ?? i.name.trim(),
              quantity: Math.max(1, Math.min(20, Math.floor(i.quantity))),
              partNumber: i.partNumber || null,
              note: i.note || null,
            };
          }),
        },
      },
    });
    await requestEvent(r.id, "created", "تم إنشاء الطلب", "العميل", tx);
    return r;
  });

  const routed = await routeRequest(request, s.routing.maxSuppliers, s);
  await schedule("no_offers_check", new Date(Date.now() + s.timing.noOffersCheckHours * 3600_000), { requestId: request.id }, `nooffers:${request.id}`);
  await schedule("request_expire", request.expiresAt, { requestId: request.id }, `expire:${request.id}`);
  if (routed === 0) {
    await alertAdmins(`الطلب ${request.code} لم يجد موردين مطابقين في ${city.name}`, request.id);
  }
  return request;
}

export async function eligibleSuppliers(request: Rfq, limit: number, s: PlatformSettings) {
  const existing = await db.requestRouting.findMany({ where: { requestId: request.id }, select: { supplierId: true } });
  const categoryRows = await db.requestItem.findMany({
    where: { requestId: request.id, partId: { not: null } },
    select: { part: { select: { categoryId: true } } },
  });
  const categoryIds = [...new Set(categoryRows.map((r) => r.part?.categoryId).filter((x): x is string => Boolean(x)))];

  const candidates = await db.supplier.findMany({
    where: {
      status: "ACTIVE",
      id: { notIn: existing.map((e) => e.supplierId) },
      OR: [{ cityId: request.cityId }, { cities: { some: { cityId: request.cityId } } }],
      AND: [
        { OR: [{ allMakes: true }, { makes: { some: { makeId: request.makeId } } }] },
        categoryIds.length
          ? { OR: [{ allCategories: true }, { categories: { some: { categoryId: { in: categoryIds } } } }] }
          : {},
      ],
    },
    orderBy: [{ lastAssignedAt: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
    take: limit * 3,
  });
  const blocked = await blockedSupplierIds(candidates.map((c) => c.id), s);
  return candidates.filter((c) => !blocked.has(c.id)).slice(0, limit);
}

export async function routeRequest(request: Rfq, limit: number, s?: PlatformSettings) {
  const settings = s ?? (await getSettings());
  const suppliers = await eligibleSuppliers(request, limit, settings);
  if (suppliers.length === 0) return 0;
  const full = await db.request.findUniqueOrThrow({
    where: { id: request.id },
    include: { city: true, make: true, model: true, items: true },
  });
  const car = `${full.make.name} ${full.model.name} ${full.year}${full.engine ? ` — ${full.engine}` : ""}`;
  const itemsText = full.items.map((i) => `${i.name} ×${i.quantity}`).join("، ");

  for (const sup of suppliers) {
    const routing = await db.requestRouting.create({
      data: { requestId: request.id, supplierId: sup.id, token: secureToken(), tokenExpiresAt: request.expiresAt },
    });
    await db.supplier.update({ where: { id: sup.id }, data: { lastAssignedAt: new Date() } });
    await sendWhatsApp({
      to: sup.phone,
      recipientType: "supplier",
      recipientName: sup.name,
      template: "supplier_new_request",
      vars: { code: full.code, city: full.city.name, car, items: itemsText },
      link: appUrl(`/s/o/${routing.token}`),
      requestId: request.id,
    });
    await schedule(
      "supplier_reminder",
      new Date(Date.now() + settings.timing.supplierReminderHours * 3600_000),
      { routingId: routing.id },
      `remind:${routing.id}`,
    );
  }
  await requestEvent(request.id, "routed", `تم توجيه الطلب إلى ${suppliers.length} موردين`, "النظام");
  return suppliers.length;
}

export async function alertAdmins(text: string, requestId?: string) {
  const s = await getSettings();
  await db.message.create({
    data: {
      to: s.supportPhone,
      recipientType: "admin",
      recipientName: "الإدارة",
      template: "admin_alert",
      body: `تنبيه: ${text}`,
      provider: "internal",
      status: "SENT",
      sentAt: new Date(),
      requestId: requestId ?? null,
    },
  });
}

export async function cancelRequestByCustomer(customerId: string, requestId: string) {
  const r = await db.request.findFirst({ where: { id: requestId, customerId } });
  if (!r) throw new Error("الطلب غير موجود");
  if (!["OPEN", "HAS_OFFERS"].includes(r.status)) throw new Error("لا يمكن إلغاء الطلب في حالته الحالية");
  await db.$transaction([
    db.request.update({ where: { id: r.id }, data: { status: "CANCELLED", closedAt: new Date() } }),
    db.offer.updateMany({ where: { requestId: r.id, status: "SUBMITTED" }, data: { status: "EXPIRED" } }),
    db.requestRouting.updateMany({ where: { requestId: r.id, status: { in: ["NOTIFIED", "VIEWED"] } }, data: { status: "EXPIRED" } }),
  ]);
  await requestEvent(r.id, "cancelled", "ألغى العميل الطلب", "العميل");
  await audit({ type: "customer", id: customerId }, "request.cancel", "Request", r.id);
}
