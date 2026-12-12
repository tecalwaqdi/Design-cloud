import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { deliver, sendWhatsApp } from "./whatsapp";
import { routeRequest, alertAdmins } from "./rfq";
import { askConfirmation, resolve } from "./confirm";
import { expirePayment } from "./payments";
import { requestEvent } from "./audit";
import { appUrl } from "./links";

type Payload = Record<string, string>;

const handlers: Record<string, (p: Payload) => Promise<void>> = {
  deliver_message: async ({ messageId }) => deliver(messageId),

  supplier_reminder: async ({ routingId }) => {
    const r = await db.requestRouting.findUnique({ where: { id: routingId }, include: { supplier: true, request: { include: { make: true, model: true } } } });
    if (!r || !["NOTIFIED", "VIEWED"].includes(r.status)) return;
    if (!["OPEN", "HAS_OFFERS"].includes(r.request.status)) return;
    await sendWhatsApp({
      to: r.supplier.phone,
      recipientType: "supplier",
      recipientName: r.supplier.name,
      template: "supplier_reminder",
      vars: { code: r.request.code, car: `${r.request.make.name} ${r.request.model.name} ${r.request.year}` },
      link: appUrl(`/s/o/${r.token}`),
      requestId: r.requestId,
    });
  },

  no_offers_check: async ({ requestId }) => {
    const s = await getSettings();
    const r = await db.request.findUnique({ where: { id: requestId }, include: { customer: true } });
    if (!r || r.status !== "OPEN") return;
    const added = await routeRequest(r, s.routing.extraWave, s);
    if (added > 0) {
      await requestEvent(r.id, "rerouted", `لم تصل عروض — وُجّه الطلب إلى ${added} موردين إضافيين`, "النظام");
      await sendWhatsApp({ to: r.customer.phone, recipientType: "customer", template: "customer_searching", vars: { code: r.code }, requestId: r.id });
    } else {
      await alertAdmins(`الطلب ${r.code} بلا عروض بعد ${s.timing.noOffersCheckHours} ساعات`, r.id);
    }
  },

  customer_offers_digest: async ({ requestId }) => {
    const r = await db.request.findUnique({ where: { id: requestId }, include: { customer: true } });
    if (!r || !["HAS_OFFERS", "OFFER_SELECTED"].includes(r.status)) return;
    const count = await db.offer.count({ where: { requestId, status: { in: ["SUBMITTED", "SELECTED"] } } });
    if (count === 0) return;
    await sendWhatsApp({ to: r.customer.phone, recipientType: "customer", template: "customer_new_offers", vars: { count, code: r.code }, link: appUrl(`/my/requests/${r.code}`), requestId });
  },

  customer_offer_expiring: async ({ requestId }) => {
    const r = await db.request.findUnique({ where: { id: requestId }, include: { customer: true } });
    if (!r || r.status !== "HAS_OFFERS") return;
    await sendWhatsApp({ to: r.customer.phone, recipientType: "customer", template: "customer_offer_expiring", vars: { code: r.code }, link: appUrl(`/my/requests/${r.code}`), requestId });
  },

  payment_incomplete: async ({ paymentId }) => {
    const p = await db.payment.findUnique({ where: { id: paymentId }, include: { request: true, customer: true } });
    if (!p || p.status !== "PENDING" || !p.request || !p.customer) return;
    await sendWhatsApp({ to: p.customer.phone, recipientType: "customer", template: "customer_payment_incomplete", vars: { code: p.request.code }, link: appUrl(`/my/requests/${p.request.code}`), requestId: p.requestId });
  },

  payment_expire: async ({ paymentId }) => expirePayment(paymentId),

  confirm_ask: async ({ requestId }) => askConfirmation(requestId),

  confirm_default: async ({ requestId }) => resolve(requestId, true),

  request_expire: async ({ requestId }) => {
    const r = await db.request.findUnique({ where: { id: requestId } });
    if (!r || !["OPEN", "HAS_OFFERS"].includes(r.status)) return;
    await db.$transaction([
      db.request.update({ where: { id: r.id }, data: { status: "EXPIRED", closedAt: new Date() } }),
      db.offer.updateMany({ where: { requestId: r.id, status: { in: ["SUBMITTED", "SELECTED"] } }, data: { status: "EXPIRED" } }),
      db.requestRouting.updateMany({ where: { requestId: r.id, status: { in: ["NOTIFIED", "VIEWED"] } }, data: { status: "EXPIRED" } }),
    ]);
    await requestEvent(r.id, "expired", "انتهت صلاحية الطلب", "النظام");
  },
};

let running = false;

/** ينفذ المهام المستحقة؛ آمن للاستدعاء المتكرر */
export async function runDueJobs(limit = 50) {
  if (running) return { processed: 0 };
  running = true;
  let processed = 0;
  try {
    const jobs = await db.job.findMany({ where: { status: "PENDING", runAt: { lte: new Date() } }, orderBy: { runAt: "asc" }, take: limit });
    for (const job of jobs) {
      // حجز المهمة لمنع التنفيذ المزدوج بين أكثر من عامل
      const claimed = await db.job.updateMany({ where: { id: job.id, status: "PENDING", attempts: job.attempts }, data: { attempts: { increment: 1 } } });
      if (claimed.count === 0) continue;
      const handler = handlers[job.type];
      try {
        if (!handler) throw new Error(`نوع مهمة غير معروف: ${job.type}`);
        await handler(job.payload as Payload);
        await db.job.update({ where: { id: job.id }, data: { status: "DONE", doneAt: new Date() } });
      } catch (e) {
        const failed = job.attempts + 1 >= 5;
        await db.job.update({
          where: { id: job.id },
          data: {
            status: failed ? "FAILED" : "PENDING",
            lastError: e instanceof Error ? e.message : String(e),
            runAt: new Date(Date.now() + 60_000 * (job.attempts + 1)),
          },
        });
      }
      processed++;
    }
  } finally {
    running = false;
  }
  return { processed };
}
