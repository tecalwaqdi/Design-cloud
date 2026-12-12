import "server-only";
import type { Answer } from "@prisma/client";
import { db } from "./db";
import { getSettings } from "./settings";
import { requestEvent, audit } from "./audit";
import { schedule, cancelJobs } from "./jobs";
import { sendWhatsApp } from "./whatsapp";
import { alertAdmins } from "./rfq";
import { appUrl } from "./links";
import { toNumber, round2 } from "@/lib/utils";

const CLOSABLE = ["REVEALED"];

export async function recordAnswer(requestId: string, party: "customer" | "supplier", answer: Answer) {
  const r = await db.request.findUnique({ where: { id: requestId } });
  if (!r) throw new Error("الطلب غير موجود");
  if (!CLOSABLE.includes(r.status)) throw new Error("تم إغلاق هذا الطلب مسبقًا");
  if (party === "customer" && r.customerAnswer) throw new Error("تم تسجيل إجابتك مسبقًا");
  if (party === "supplier" && r.supplierAnswer) throw new Error("تم تسجيل إجابتك مسبقًا");
  const updated = await db.request.update({
    where: { id: requestId },
    data: party === "customer" ? { customerAnswer: answer, customerAnsweredAt: new Date() } : { supplierAnswer: answer, supplierAnsweredAt: new Date() },
  });
  await requestEvent(requestId, "answer", `${party === "customer" ? "العميل" : "المورد"}: ${answer === "YES" ? "تم الشراء/البيع" : "لم يتم"}`, party === "customer" ? "العميل" : "المورد");
  if (updated.customerAnswer && updated.supplierAnswer) await resolve(requestId);
}

export async function resolve(requestId: string, fromDefault = false) {
  const r = await db.request.findUniqueOrThrow({ where: { id: requestId }, include: { commission: true } });
  if (!CLOSABLE.includes(r.status)) return;
  const c = r.customerAnswer;
  const sAns = r.supplierAnswer;

  if (c === "YES" && sAns === "YES") return closeSold(r.id, "اتفق الطرفان على إتمام البيع");
  if (c === "NO" && sAns === "NO") return closeNotSold(r.id, "اتفق الطرفان على عدم إتمام البيع");
  if (c && sAns && c !== sAns) return openDispute(r.id, "تعارض إجابات العميل والمورد");
  if (!fromDefault) return;
  // قاعدة عدم الرد بعد انتهاء المهلة
  if (!sAns) {
    if (c === "NO") return openDispute(r.id, "العميل أفاد بعدم الشراء ولم يرد المورد");
    return closeSold(r.id, "لم يعترض المورد خلال المهلة — يعتبر البيع مكتملًا");
  }
  if (sAns === "YES") return closeSold(r.id, "أكد المورد البيع ولم يرد العميل");
  return closeNotSold(r.id, "أفاد المورد بعدم البيع ولم يرد العميل");
}

export async function closeSold(requestId: string, note: string, actor = "النظام") {
  const r = await db.request.update({
    where: { id: requestId },
    data: { status: "COMPLETED", closedAt: new Date() },
    include: { customer: true },
  });
  await db.commission.updateMany({ where: { requestId, status: "ACCRUED" }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
  await requestEvent(requestId, "completed", note, actor);
  await cancelJobs(`confdef:${requestId}`);
  await sendWhatsApp({
    to: r.customer.phone,
    recipientType: "customer",
    template: "customer_rate",
    vars: { code: r.code },
    link: appUrl(`/my/requests/${r.code}`),
    requestId,
  });
}

export async function closeNotSold(requestId: string, note: string, actor = "النظام") {
  await db.$transaction(async (tx) => {
    await tx.request.update({ where: { id: requestId }, data: { status: "NOT_SOLD", closedAt: new Date() } });
    const com = await tx.commission.findUnique({ where: { requestId } });
    if (com && com.status !== "CANCELLED") {
      if (com.status === "PAID") {
        // السداد المبكر يتحول رصيدًا للمورد
        const sup = await tx.supplier.findUniqueOrThrow({ where: { id: com.supplierId } });
        await tx.supplier.update({ where: { id: sup.id }, data: { creditBalance: round2(toNumber(sup.creditBalance) + toNumber(com.amount)) } });
      }
      await tx.commission.update({ where: { id: com.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    }
    await requestEvent(requestId, "not_sold", note, actor, tx);
  });
  await cancelJobs(`confdef:${requestId}`);
}

export async function openDispute(requestId: string, reason: string) {
  const r = await db.request.update({ where: { id: requestId }, data: { status: "DISPUTED" } });
  await db.dispute.upsert({ where: { requestId }, create: { requestId, reason }, update: { status: "OPEN", reason } });
  await requestEvent(requestId, "dispute", `فتح نزاع تلقائي: ${reason}`, "النظام");
  await cancelJobs(`confdef:${requestId}`);
  await alertAdmins(`نزاع جديد على الطلب ${r.code}: ${reason}`, requestId);
}

export async function resolveDispute(adminId: string, adminName: string, disputeId: string, sold: boolean, resolution: string) {
  const d = await db.dispute.findUnique({ where: { id: disputeId } });
  if (!d || d.status !== "OPEN") throw new Error("النزاع غير متاح");
  await db.dispute.update({
    where: { id: d.id },
    data: { status: sold ? "RESOLVED_SOLD" : "RESOLVED_NOT_SOLD", resolution, resolvedById: adminId, resolvedAt: new Date() },
  });
  await db.request.update({ where: { id: d.requestId }, data: { status: "REVEALED" } });
  if (sold) await closeSold(d.requestId, `قرار الإدارة: ${resolution}`, adminName);
  else await closeNotSold(d.requestId, `قرار الإدارة: ${resolution}`, adminName);
  await audit({ type: "admin", id: adminId, name: adminName }, "dispute.resolve", "Dispute", d.id, { sold, resolution });
}

export async function askConfirmation(requestId: string) {
  const s = await getSettings();
  const r = await db.request.findUnique({
    where: { id: requestId },
    include: { customer: true, selectedOffer: { include: { supplier: true } } },
  });
  if (!r || r.status !== "REVEALED" || !r.selectedOffer) return;
  if (!r.customerAnswer) {
    await sendWhatsApp({ to: r.customer.phone, recipientType: "customer", template: "customer_confirm_purchase", vars: { code: r.code }, link: appUrl(`/my/requests/${r.code}`), requestId });
  }
  if (!r.supplierAnswer) {
    const sup = r.selectedOffer.supplier;
    await sendWhatsApp({ to: sup.phone, recipientType: "supplier", recipientName: sup.name, template: "supplier_confirm_sale", vars: { code: r.code }, link: appUrl("/supplier/deals"), requestId });
  }
  await requestEvent(requestId, "confirm_ask", "أُرسل سؤال تأكيد البيع للطرفين", "النظام");
  await schedule("confirm_default", new Date(Date.now() + s.timing.noReplyDefaultDays * 24 * 3600_000), { requestId }, `confdef:${requestId}`);
}

export async function rateRequest(customerId: string, requestId: string, rating: number, comment?: string) {
  const r = await db.request.findFirst({ where: { id: requestId, customerId }, include: { selectedOffer: true } });
  if (!r || !r.selectedOffer) throw new Error("الطلب غير موجود");
  if (r.status !== "COMPLETED" && r.customerAnswer !== "YES") throw new Error("التقييم متاح بعد تأكيد الشراء");
  if (r.rating) throw new Error("تم التقييم مسبقًا");
  const stars = Math.max(1, Math.min(5, Math.round(rating)));
  await db.$transaction([
    db.request.update({ where: { id: r.id }, data: { rating: stars, ratingComment: comment?.slice(0, 500) || null } }),
    db.supplier.update({ where: { id: r.selectedOffer.supplierId }, data: { ratingSum: { increment: stars }, ratingCount: { increment: 1 } } }),
  ]);
}
