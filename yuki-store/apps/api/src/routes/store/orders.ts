import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { decryptField } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, clientIp, parseJson } from "../../lib/http";
import { cartItemsSchema, checkPayment, createOrder, orderEvent, quoteCart } from "../../lib/orders";
import { embeddedPaymentConfig, ngeniusFor, PaymentProviderError } from "../../lib/payments";
import { rateLimit } from "../../lib/ratelimit";
import { buildInvoice, invoicePath, invoiceToken, INVOICE_STATUSES } from "../../lib/invoice";
import { optionalCustomer, requireCustomer } from "../../lib/session";
import { attributionSchema, cookieValue } from "../../lib/pixels";

const STATUS_AR: Record<string, string> = {
  pending_payment: "بانتظار الدفع",
  paid: "مدفوع",
  processing: "قيد التنفيذ",
  delivered: "تم التسليم",
  cancelled: "ملغى",
  refunded: "مسترد",
  expired: "منتهي (لم يُدفع)",
};

export const storeOrders = new Hono<AppEnv>()
  /** Re-price a client-side cart. */
  .post("/cart/quote", async (c) => {
    const { items, couponCode, usePoints } = await parseJson(c, z.object({ items: cartItemsSchema, couponCode: z.string().max(40).nullish(), usePoints: z.boolean().default(false) }));
    const me = await optionalCustomer(c);
    return c.json(await quoteCart(c.env, items, { couponCode, customerId: me?.id ?? null, usePoints }));
  })

  .post("/checkout", requireCustomer(), async (c) => {
    const body = await parseJson(c, z.object({ items: cartItemsSchema, note: z.string().max(500).optional(), storefrontBase: z.string().url().optional(), couponCode: z.string().max(40).nullish(), attribution: attributionSchema.optional(), usePoints: z.boolean().default(false) }));
    await rateLimit(c.env.DB, `checkout:${c.get("customer").id}`, 10, 15 * 60_000);
    const me = await getDb(c.env.DB).select().from(schema.customers).where(eq(schema.customers.id, c.get("customer").id)).get();
    if (!me) throw new ApiError(401, "unauthenticated", "يجب تسجيل الدخول");
    const r = await createOrder(c.env, { id: me.id, phone: me.phone, name: me.name, email: me.email }, body.items, body.note ?? null, body.storefrontBase ?? "", body.couponCode, body.usePoints);
    // Ad-platform identifiers for server-side conversion events (cookies set by the pixels + click ids).
    const ck = c.req.header("cookie");
    const a = body.attribution ?? {};
    const attribution = Object.fromEntries(
      Object.entries({
        ip: c.req.header("cf-connecting-ip"),
        ua: c.req.header("user-agent")?.slice(0, 512),
        url: a.url,
        fbp: cookieValue(ck, "_fbp") ?? a.fbp,
        fbc: cookieValue(ck, "_fbc") ?? a.fbc,
        ttp: cookieValue(ck, "_ttp") ?? a.ttp,
        ttclid: a.ttclid,
        scid: cookieValue(ck, "_scid") ?? a.scid,
        sccid: a.sccid,
      }).filter(([, v]) => v),
    );
    await c.env.DB.prepare("UPDATE orders SET attribution=? WHERE number=? AND customer_id=?").bind(JSON.stringify(attribution), r.number, me.id).run();
    return c.json(r, 201);
  })

  .get("/orders", requireCustomer(), async (c) => {
    const db = getDb(c.env.DB);
    const rows = await db.select().from(schema.orders).where(eq(schema.orders.customerId, c.get("customer").id)).orderBy(desc(schema.orders.createdAt)).limit(50);
    const items = rows.length ? await db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, rows.map((r) => r.id))) : [];
    return c.json(
      rows.map((o) => ({ number: o.number, status: o.status, statusLabel: STATUS_AR[o.status], total: o.totalHalalas / 100, createdAt: o.createdAt, items: items.filter((i) => i.orderId === o.id).map((i) => ({ name: i.optionLabel ? `${i.name} (${i.optionLabel})` : i.name, qty: i.qty })) })),
    );
  })

  /** Order detail for its owner. While unpaid, checks the gateway (Zero has no webhook). */
  // Public by design: the signed token in the link is the credential (shared from the order page or by staff).
  .get("/invoice/:number", async (c) => {
    const number = Number(c.req.param("number"));
    const t = c.req.query("t") ?? "";
    const o = Number.isInteger(number) ? await getDb(c.env.DB).select({ id: schema.orders.id, status: schema.orders.status }).from(schema.orders).where(eq(schema.orders.number, number)).get() : undefined;
    if (!o || t.length !== 24 || t !== (await invoiceToken(c.env, o.id)) || !INVOICE_STATUSES.has(o.status)) throw new ApiError(404, "not_found", "الفاتورة غير موجودة");
    c.header("cache-control", "private, no-store");
    return c.json(await buildInvoice(c.env, o.id));
  })
  .get("/orders/:number", requireCustomer(), async (c) => {
    const db = getDb(c.env.DB);
    const number = Number(c.req.param("number"));
    let order = await db.select().from(schema.orders).where(and(eq(schema.orders.number, number), eq(schema.orders.customerId, c.get("customer").id))).get();
    if (!order) throw new ApiError(404, "not_found", "الطلب غير موجود");
    const pay = await db.select().from(schema.payments).where(eq(schema.payments.orderId, order.id)).orderBy(desc(schema.payments.createdAt)).get();
    if (pay && (order.status === "pending_payment" || order.status === "expired") && (pay.status === "pending" || pay.status === "expired")) {
      // Protect the external gateway: at most one live check per payment every 3 seconds.
      if (pay.provider === "test" || !pay.lastCheckedAt || Date.now() - pay.lastCheckedAt > 3_000) {
        await checkPayment(c.env, pay.id);
        order = (await db.select().from(schema.orders).where(eq(schema.orders.id, order.id)).get())!;
      }
    }
    const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id));
    const units = await db.select().from(schema.orderUnits).where(eq(schema.orderUnits.orderId, order.id));
    const delivered = await Promise.all(
      units.filter((u) => u.status === "delivered" && u.payloadEnc).map(async (u) => ({ itemId: u.orderItemId, idx: u.idx, data: await decryptField(c.env.DATA_KEY, u.payloadEnc!) })),
    );
    return c.json({
      id: order.id,
      number: order.number,
      status: order.status,
      statusLabel: STATUS_AR[order.status],
      total: order.totalHalalas / 100,
      subtotal: order.subtotalHalalas / 100,
      discount: order.discountHalalas / 100,
      couponCode: order.couponCode,
      vat: order.vatHalalas / 100,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      payUrl: order.status === "pending_payment" ? (pay?.checkoutUrl ?? null) : null,
      payPath: order.status === "pending_payment" && pay?.provider === "ngenius" ? `/pay/${order.number}` : null,
      invoicePath: INVOICE_STATUSES.has(order.status) ? await invoicePath(c.env, order) : null,
      items: items.map((i) => ({
        id: i.id,
        productId: i.productId,
        name: i.name,
        image: i.image,
        optionLabel: i.optionLabel,
        fields: i.fields ?? [],
        qty: i.qty,
        unitPrice: i.unitPriceHalalas / 100,
        total: i.totalHalalas / 100,
        deliveryMode: i.deliveryMode,
        delivered: delivered.filter((d) => d.itemId === i.id).sort((a, b) => a.idx - b.idx).map((d) => d.data),
      })),
    });
  })

  /** Public Web SDK settings for the store's own pay page (null = use the gateway's hosted page). */
  .get("/payment-config", async (c) => c.json({ embedded: await embeddedPaymentConfig(c.env) }))

  /** Pay an order with a one-time Web SDK session (card fields embedded on our pay page). */
  .post("/orders/:number/pay/session", requireCustomer(), async (c) => {
    const { sessionId } = await parseJson(c, z.object({ sessionId: z.string().trim().min(8).max(200).regex(/^[A-Za-z0-9_.:-]+$/) }));
    await rateLimit(c.env.DB, `paysession:${c.get("customer").id}`, 20, 15 * 60_000);
    const { order, pay } = await payableOrder(c, Number(c.req.param("number")));
    // A previous attempt may already have gone through (e.g. after 3-D Secure): never charge twice.
    if (pay.providerRef && (await checkPayment(c.env, pay.id)) === "paid") return c.json({ paid: true });
    const ng = await ngeniusFor(c.env);
    if (!ng) throw new ApiError(503, "payments_unavailable", "الدفع الإلكتروني غير متاح حاليًا");
    let res: any;
    try {
      res = await ng.payWithSession(sessionId, pay.amountHalalas, order.number);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await orderEvent(getDb(c.env.DB), order.id, "payment_error", "تعذر تنفيذ الدفع بالبطاقة", { type: "system" }, { error: msg.slice(0, 300) });
      throw new ApiError(502, "payment_failed", e instanceof PaymentProviderError && e.httpStatus < 500 ? "تعذر تنفيذ العملية، تأكد من بيانات البطاقة وحاول مرة أخرى" : "تعذر الاتصال ببوابة الدفع، حاول مرة أخرى");
    }
    const ref = typeof res?.orderReference === "string" ? res.orderReference : null;
    if (ref) {
      await c.env.DB.prepare("UPDATE payments SET provider_ref=?, checkout_url=NULL, last_checked_at=NULL WHERE id=? AND status IN ('pending','expired')").bind(ref, pay.id).run();
      if (["PURCHASED", "CAPTURED"].includes(res?.state) && (await checkPayment(c.env, pay.id)) === "paid") return c.json({ paid: true, payment: res });
    }
    return c.json({ paid: false, payment: res });
  })

  /** Fallback / Apple Pay: the gateway's hosted page for this order. */
  .post("/orders/:number/pay/page", requireCustomer(), async (c) => {
    const { storefrontBase } = await parseJson(c, z.object({ storefrontBase: z.string().url().optional() }));
    await rateLimit(c.env.DB, `paypage:${c.get("customer").id}`, 20, 15 * 60_000);
    const { order, pay } = await payableOrder(c, Number(c.req.param("number")));
    if (pay.checkoutUrl) return c.json({ url: pay.checkoutUrl });
    if (pay.providerRef && (await checkPayment(c.env, pay.id)) === "paid") return c.json({ paid: true });
    const ng = await ngeniusFor(c.env, storefrontBase ?? "");
    if (!ng) throw new ApiError(503, "payments_unavailable", "الدفع الإلكتروني غير متاح حاليًا");
    const me = await getDb(c.env.DB).select().from(schema.customers).where(eq(schema.customers.id, c.get("customer").id)).get();
    let ck: { ref: string; url: string };
    try {
      ck = await ng.createCheckout({ orderId: order.id, orderNumber: order.number, amountHalalas: pay.amountHalalas, title: `طلب #${order.number}`, customer: { phone: me!.phone, name: me!.name, email: me!.email } });
    } catch (e) {
      await orderEvent(getDb(c.env.DB), order.id, "payment_error", "تعذر إنشاء رابط الدفع", { type: "system" }, { error: String((e as Error).message).slice(0, 300) });
      throw new ApiError(502, "payment_link_failed", "تعذر الاتصال ببوابة الدفع، حاول مرة أخرى");
    }
    await c.env.DB.prepare("UPDATE payments SET provider_ref=?, checkout_url=?, last_checked_at=NULL WHERE id=? AND status IN ('pending','expired')").bind(ck.ref, ck.url, pay.id).run();
    return c.json({ url: ck.url });
  })

  /** Simulated gateway page actions (staging only). */
  .post("/test-pay/:ref/complete", async (c) => {
    if (c.env.ENVIRONMENT === "production") throw new ApiError(404, "not_found", "غير موجود");
    await rateLimit(c.env.DB, `testpay:${clientIp(c)}`, 30, 3600_000);
    const key = `testpay:${c.req.param("ref")}`;
    const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first<{ value: string }>();
    if (!row) throw new ApiError(404, "not_found", "عملية غير موجودة");
    const v = JSON.parse(row.value);
    await c.env.DB.prepare("UPDATE settings SET value = ? WHERE key = ?").bind(JSON.stringify({ ...v, paid: true }), key).run();
    const pay = await getDb(c.env.DB).select().from(schema.payments).where(and(eq(schema.payments.provider, "test"), eq(schema.payments.providerRef, c.req.param("ref")))).get();
    const order = pay ? await getDb(c.env.DB).select().from(schema.orders).where(eq(schema.orders.id, pay.orderId)).get() : null;
    return c.json({ ok: true, orderNumber: order?.number ?? null, amount: v.amount / 100 });
  })
  .get("/test-pay/:ref", async (c) => {
    if (c.env.ENVIRONMENT === "production") throw new ApiError(404, "not_found", "غير موجود");
    const row = await c.env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind(`testpay:${c.req.param("ref")}`).first<{ value: string }>();
    if (!row) throw new ApiError(404, "not_found", "عملية غير موجودة");
    const v = JSON.parse(row.value);
    return c.json({ amount: v.amount / 100, paid: v.paid });
  });

/** The customer's own unpaid order and its latest N-Genius payment row. */
async function payableOrder(c: Context<AppEnv>, number: number) {
  const db = getDb(c.env.DB);
  const order = await db.select().from(schema.orders).where(and(eq(schema.orders.number, number), eq(schema.orders.customerId, c.get("customer").id))).get();
  if (!order) throw new ApiError(404, "not_found", "الطلب غير موجود");
  const pay = await db.select().from(schema.payments).where(eq(schema.payments.orderId, order.id)).orderBy(desc(schema.payments.createdAt)).get();
  if (order.status !== "pending_payment" || !pay || pay.provider !== "ngenius") throw new ApiError(409, "not_payable", order.status === "pending_payment" ? "لا يمكن الدفع لهذا الطلب" : "تم دفع هذا الطلب أو انتهت مهلته");
  if (pay.status !== "pending") throw new ApiError(409, "not_payable", "تم دفع هذا الطلب أو انتهت مهلته");
  return { order, pay };
}
