import "server-only";
import { db } from "./db";
import { getSettings, computeOpeningFee, computeCommission } from "./settings";
import { nextCode } from "./codes";
import { requestEvent, audit } from "./audit";
import { schedule, cancelJobs } from "./jobs";
import { sendWhatsApp } from "./whatsapp";
import { supplierCredit } from "./credit";
import { gateway } from "./gateway";
import { appUrl } from "./links";
import { toNumber, round2 } from "@/lib/utils";
import { money } from "@/lib/format";
import { displayPhone } from "@/lib/phone";

/** اختيار العرض وإنشاء عملية دفع رسوم الفتح */
export async function selectOfferAndCreatePayment(customerId: string, requestId: string, offerId: string) {
  const s = await getSettings();
  const request = await db.request.findFirst({ where: { id: requestId, customerId } });
  if (!request) throw new Error("الطلب غير موجود");
  if (!["HAS_OFFERS", "OFFER_SELECTED"].includes(request.status)) throw new Error("لا يمكن اختيار عرض في حالة الطلب الحالية");
  const offer = await db.offer.findFirst({ where: { id: offerId, requestId: request.id, status: { in: ["SUBMITTED", "SELECTED"] } } });
  if (!offer) throw new Error("العرض غير متاح");
  const windowMs = s.timing.paymentWindowMinutes * 60_000;
  if (offer.validUntil.getTime() - Date.now() < windowMs) throw new Error("هذا العرض على وشك الانتهاء ولا يمكن الدفع له");

  const amount = computeOpeningFee(s, toNumber(offer.total));
  const provider = gateway();
  const payment = await db.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { requestId: request.id, purpose: "OPENING_FEE", status: "PENDING" },
      data: { status: "EXPIRED", failureReason: "تم اختيار عرض آخر أو إعادة المحاولة" },
    });
    await tx.offer.updateMany({ where: { requestId: request.id, status: "SELECTED", id: { not: offer.id } }, data: { status: "SUBMITTED" } });
    await tx.offer.update({ where: { id: offer.id }, data: { status: "SELECTED" } });
    await tx.request.update({ where: { id: request.id }, data: { status: "OFFER_SELECTED", selectedOfferId: offer.id } });
    const p = await tx.payment.create({
      data: {
        reference: await nextCode("payment", tx),
        purpose: "OPENING_FEE",
        amount,
        provider: provider.name,
        customerId,
        requestId: request.id,
        offerId: offer.id,
        expiresAt: new Date(Math.min(Date.now() + windowMs, offer.validUntil.getTime())),
      },
    });
    await requestEvent(request.id, "selected", `اختار العميل العرض ${offer.code}`, "العميل", tx);
    return p;
  });
  await schedule("payment_incomplete", new Date(Date.now() + 10 * 60_000), { paymentId: payment.id }, `payrem:${payment.id}`);
  await schedule("payment_expire", payment.expiresAt, { paymentId: payment.id }, `payexp:${payment.id}`);
  return { payment, checkoutUrl: provider.checkoutUrl(payment) };
}

/** يتحقق من حالة الدفع مباشرة من البوابة (لا نعتمد على صفحة النجاح) ثم يطبّق النتيجة مرة واحدة فقط */
export async function verifyPayment(reference: string) {
  const payment = await db.payment.findUnique({ where: { reference } });
  if (!payment) return { state: "missing" as const };
  if (payment.status !== "PENDING") return { state: payment.status, payment };
  const result = await gateway(payment.provider).fetchStatus(payment);
  if (result.status === "pending") {
    if (payment.expiresAt < new Date()) {
      await expirePayment(payment.id);
      return { state: "EXPIRED" as const, payment };
    }
    return { state: "PENDING" as const, payment };
  }
  if (result.status === "failed") {
    await failPayment(payment.id, result.message ?? "فشل الدفع");
    return { state: "FAILED" as const, payment };
  }
  if (payment.purpose === "OPENING_FEE") await applyOpeningFeePaid(payment.id, result.method);
  else await applySettlementPaid(payment.id, result.method);
  return { state: "PAID" as const, payment };
}

async function releaseSelection(requestId: string | null, offerId: string | null) {
  if (!requestId || !offerId) return;
  await db.offer.updateMany({ where: { id: offerId, status: "SELECTED" }, data: { status: "SUBMITTED" } });
  await db.request.updateMany({ where: { id: requestId, status: "OFFER_SELECTED" }, data: { status: "HAS_OFFERS", selectedOfferId: null } });
}

export async function failPayment(paymentId: string, reason: string) {
  const res = await db.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "FAILED", failureReason: reason } });
  if (res.count === 0) return;
  const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (p.purpose === "OPENING_FEE") {
    await releaseSelection(p.requestId, p.offerId);
    if (p.requestId) await requestEvent(p.requestId, "payment_failed", `فشل الدفع ${p.reference}: ${reason}`, "البوابة");
  }
  await cancelJobs(`payrem:${paymentId}`);
}

export async function expirePayment(paymentId: string) {
  const res = await db.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "EXPIRED", failureReason: "انتهت مهلة الدفع" } });
  if (res.count === 0) return;
  const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  if (p.purpose === "OPENING_FEE") await releaseSelection(p.requestId, p.offerId);
}

async function applyOpeningFeePaid(paymentId: string, method?: string) {
  const s = await getSettings();
  const outcome = await db.$transaction(async (tx) => {
    const upd = await tx.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "PAID", paidAt: new Date(), method } });
    if (upd.count === 0) return null; // تمت معالجته مسبقًا (تأكيد مكرر)
    const p = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    const offer = await tx.offer.findUniqueOrThrow({ where: { id: p.offerId! }, include: { supplier: true } });
    const request = await tx.request.findUniqueOrThrow({ where: { id: p.requestId! }, include: { customer: true } });
    await tx.offer.update({ where: { id: offer.id }, data: { status: "WON" } });
    await tx.offer.updateMany({ where: { requestId: request.id, id: { not: offer.id }, status: { in: ["SUBMITTED", "SELECTED"] } }, data: { status: "LOST" } });
    await tx.requestRouting.updateMany({ where: { requestId: request.id, status: { in: ["NOTIFIED", "VIEWED"] } }, data: { status: "EXPIRED" } });
    await tx.request.update({ where: { id: request.id }, data: { status: "REVEALED", revealedAt: new Date(), selectedOfferId: offer.id } });
    const base = toNumber(offer.total);
    const c = computeCommission(s, base, offer.supplier.commissionRate !== null ? toNumber(offer.supplier.commissionRate) : null);
    await tx.commission.create({
      data: { supplierId: offer.supplierId, requestId: request.id, offerId: offer.id, amount: round2(c.amount), baseAmount: base, rate: c.rate },
    });
    await requestEvent(request.id, "paid", `تم دفع رسوم الفتح ${money(p.amount)} وكشف بيانات المورد`, "البوابة", tx);
    return { p, offer, request };
  });
  if (!outcome) return;
  const { offer, request, p } = outcome;
  await cancelJobs(`payrem:${p.id}`);
  await cancelJobs(`payexp:${p.id}`);
  await cancelJobs(`expire:${request.id}`);
  await cancelJobs(`nooffers:${request.id}`);
  await cancelJobs(`expiring:${request.id}`);

  await sendWhatsApp({
    to: offer.supplier.phone,
    recipientType: "supplier",
    recipientName: offer.supplier.name,
    template: "supplier_offer_won",
    vars: { offer: offer.code, code: request.code, customer: request.customer.name ?? "عميل وصلة", phone: displayPhone(request.customer.phone) },
    link: appUrl("/supplier/deals"),
    requestId: request.id,
    urgent: true,
  });
  await sendWhatsApp({
    to: request.customer.phone,
    recipientType: "customer",
    template: "customer_revealed",
    vars: { offer: offer.code, code: request.code, supplier: offer.supplier.name, phone: displayPhone(offer.supplier.phone), address: offer.supplier.address },
    link: appUrl(`/my/requests/${request.code}`),
    requestId: request.id,
    urgent: true,
  });
  await schedule("confirm_ask", new Date(Date.now() + s.timing.confirmAfterHours * 3600_000), { requestId: request.id }, `confirm:${request.id}`);
  await audit({ type: "system", name: "payments" }, "payment.paid", "Payment", p.id, { amount: toNumber(p.amount) });
  await checkCreditThresholds(offer.supplierId);
}

export async function checkCreditThresholds(supplierId: string) {
  const s = await getSettings();
  const credit = await supplierCredit(supplierId, s);
  const supplier = await db.supplier.findUniqueOrThrow({ where: { id: supplierId } });
  if (credit.blocked) {
    await sendWhatsApp({
      to: supplier.phone,
      recipientType: "supplier",
      recipientName: supplier.name,
      template: "supplier_suspended",
      vars: { used: money(credit.outstanding) },
      link: appUrl("/supplier/dues"),
    });
  } else if (credit.warn) {
    await sendWhatsApp({
      to: supplier.phone,
      recipientType: "supplier",
      recipientName: supplier.name,
      template: "supplier_credit_warning",
      vars: { used: money(credit.outstanding), limit: money(credit.limitAmount) },
      link: appUrl("/supplier/dues"),
    });
  }
}

/** إنشاء رابط سداد العمولات المستحقة على المورد */
export async function createSettlementPayment(supplierId: string) {
  const supplier = await db.supplier.findUniqueOrThrow({ where: { id: supplierId } });
  const due = await db.commission.findMany({ where: { supplierId, status: { in: ["ACCRUED", "CONFIRMED"] } } });
  if (due.length === 0) throw new Error("لا توجد مستحقات حالية");
  const gross = round2(due.reduce((a, c) => a + toNumber(c.amount), 0));
  const balance = toNumber(supplier.creditBalance);
  const amount = round2(gross - balance);

  if (amount <= 0) {
    // الرصيد يغطي المستحقات بالكامل
    await db.$transaction([
      db.commission.updateMany({ where: { id: { in: due.map((d) => d.id) } }, data: { status: "PAID", paidAt: new Date() } }),
      db.supplier.update({ where: { id: supplierId }, data: { creditBalance: round2(balance - gross) } }),
    ]);
    return { covered: true as const };
  }
  const provider = gateway();
  const payment = await db.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { supplierId, purpose: "COMMISSION_SETTLEMENT", status: "PENDING" },
      data: { status: "EXPIRED", failureReason: "أُنشئ رابط سداد أحدث" },
    });
    const p = await tx.payment.create({
      data: {
        reference: await nextCode("payment", tx),
        purpose: "COMMISSION_SETTLEMENT",
        amount,
        provider: provider.name,
        supplierId,
        expiresAt: new Date(Date.now() + 3 * 24 * 3600_000),
      },
    });
    await tx.commission.updateMany({ where: { id: { in: due.map((d) => d.id) } }, data: { settlementPaymentId: p.id } });
    return p;
  });
  return { covered: false as const, payment, checkoutUrl: provider.checkoutUrl(payment) };
}

async function applySettlementPaid(paymentId: string, method?: string) {
  const before = await db.payment.findUniqueOrThrow({ where: { id: paymentId } });
  const wasBlocked = before.supplierId ? (await supplierCredit(before.supplierId)).blocked : false;
  const done = await db.$transaction(async (tx) => {
    const upd = await tx.payment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "PAID", paidAt: new Date(), method } });
    if (upd.count === 0) return false;
    const covered = await tx.commission.findMany({ where: { settlementPaymentId: paymentId, status: { in: ["ACCRUED", "CONFIRMED"] } } });
    const gross = round2(covered.reduce((a, c) => a + toNumber(c.amount), 0));
    await tx.commission.updateMany({ where: { id: { in: covered.map((c) => c.id) } }, data: { status: "PAID", paidAt: new Date() } });
    // ما زاد عن المغطى (أو ما خُصم من الرصيد) يُسوّى في رصيد المورد
    const supplier = await tx.supplier.findUniqueOrThrow({ where: { id: before.supplierId! } });
    const newBalance = round2(toNumber(supplier.creditBalance) + toNumber(before.amount) - gross);
    await tx.supplier.update({ where: { id: supplier.id }, data: { creditBalance: Math.max(0, newBalance) } });
    return true;
  });
  if (!done || !before.supplierId) return;
  const supplier = await db.supplier.findUniqueOrThrow({ where: { id: before.supplierId } });
  await audit({ type: "supplier", id: supplier.id, name: supplier.name }, "commission.settled", "Payment", paymentId, { amount: toNumber(before.amount) });
  if (wasBlocked) {
    await sendWhatsApp({ to: supplier.phone, recipientType: "supplier", recipientName: supplier.name, template: "supplier_reactivated", urgent: true });
  }
}

/** تسجيل سداد يدوي (تحويل بنكي) من لوحة المالية */
export async function recordManualSettlement(adminId: string, adminName: string, supplierId: string) {
  const res = await createSettlementPayment(supplierId);
  if (res.covered) return;
  await db.gatewayCharge.create({ data: { paymentId: res.payment.id, status: "captured", method: "تحويل بنكي", message: `سجّله ${adminName}` } });
  await verifyPayment(res.payment.reference);
  await audit({ type: "admin", id: adminId, name: adminName }, "commission.manual_settlement", "Supplier", supplierId, { amount: toNumber(res.payment.amount) });
}

export async function refundPayment(adminId: string, adminName: string, paymentId: string, reason: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId } });
  if (!p || p.status !== "PAID" || p.purpose !== "OPENING_FEE") throw new Error("لا يمكن استرداد هذه العملية");
  await db.payment.update({ where: { id: p.id }, data: { status: "REFUNDED", refundedAt: new Date(), refundReason: reason } });
  if (p.requestId) await requestEvent(p.requestId, "refund", `تم استرداد رسوم الفتح: ${reason}`, adminName);
  await audit({ type: "admin", id: adminId, name: adminName }, "payment.refund", "Payment", p.id, { reason, amount: toNumber(p.amount) });
}
