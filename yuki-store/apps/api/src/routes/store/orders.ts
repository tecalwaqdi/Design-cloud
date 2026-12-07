import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { decryptField } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, clientIp, parseJson } from "../../lib/http";
import { cartItemsSchema, checkPayment, createOrder, quoteCart } from "../../lib/orders";
import { rateLimit } from "../../lib/ratelimit";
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
