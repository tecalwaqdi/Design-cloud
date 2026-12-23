import { invoicePath, INVOICE_STATUSES } from "../../lib/invoice";
import { ngeniusCheck } from "../../lib/payments/ngenius";
import { and, asc, count, desc, eq, gte, inArray, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { maskPhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { decryptField, encryptField, hmacHex, newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { checkPayment, DEFAULT_TAX, fulfil, orderEvent, refreshOrderStatus, taxSettingsSchema } from "../../lib/orders";
import { DEFAULT_PAYMENT_SETTINGS, paymentSettingsSchema, PaymentProviderError, zeroProvider } from "../../lib/payments";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";
import { loyaltyOnRefund } from "../../lib/loyalty";

const preview = (code: string) => (code.length <= 6 ? "•".repeat(code.length) : `${code.slice(0, 3)}••••${code.slice(-2)}`);

export const adminOrders = new Hono<AppEnv>()
  // ─── Orders ───
  .get("/orders", requireStaff("orders.view"), async (c) => {
    const q = c.req.query();
    const db = getDb(c.env.DB);
    const where: SQL[] = [];
    if (q.status) where.push(eq(schema.orders.status, q.status as never));
    if (q.q && /^\d+$/.test(q.q)) where.push(eq(schema.orders.number, Number(q.q)));
    const page = Math.max(1, Number(q.page) || 1);
    const perPage = Math.min(Number(q.perPage) || 25, 100);
    const cond = where.length ? and(...where) : undefined;
    const [rows, total, counts] = await Promise.all([
      db.select({ o: schema.orders, cu: { id: schema.customers.id, name: schema.customers.name, phone: schema.customers.phone } }).from(schema.orders).innerJoin(schema.customers, eq(schema.customers.id, schema.orders.customerId)).where(cond).orderBy(desc(schema.orders.createdAt)).limit(perPage).offset((page - 1) * perPage),
      db.select({ n: count() }).from(schema.orders).where(cond).get(),
      db.select({ status: schema.orders.status, n: count() }).from(schema.orders).groupBy(schema.orders.status),
    ]);
    const pii = c.get("staff").permissions.has("customers.pii");
    return c.json({
      items: rows.map(({ o, cu }) => ({ id: o.id, number: o.number, status: o.status, total: o.totalHalalas / 100, createdAt: o.createdAt, paidAt: o.paidAt, customer: { id: cu.id, name: cu.name, phone: pii ? cu.phone : maskPhone(cu.phone) } })),
      total: total?.n ?? 0,
      counts: Object.fromEntries(counts.map((x) => [x.status, x.n])),
      page,
      perPage,
    });
  })
  .get("/orders/:id", requireStaff("orders.view"), async (c) => {
    const db = getDb(c.env.DB);
    const o = await db.select().from(schema.orders).where(eq(schema.orders.id, c.req.param("id"))).get();
    if (!o) throw new ApiError(404, "not_found", "الطلب غير موجود");
    const [cu, items, units, pays, events] = await Promise.all([
      db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get(),
      db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)),
      db.select().from(schema.orderUnits).where(eq(schema.orderUnits.orderId, o.id)).orderBy(asc(schema.orderUnits.idx)),
      db.select().from(schema.payments).where(eq(schema.payments.orderId, o.id)).orderBy(desc(schema.payments.createdAt)),
      db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, o.id)).orderBy(asc(schema.orderEvents.id)),
    ]);
    const pii = c.get("staff").permissions.has("customers.pii");
    const invoice = INVOICE_STATUSES.has(o.status) ? await invoicePath(c.env, o) : null;
    return c.json({
      invoicePath: invoice,
      ...o,
      total: o.totalHalalas / 100,
      vat: o.vatHalalas / 100,
      customer: cu ? { id: cu.id, name: cu.name, phone: pii ? cu.phone : maskPhone(cu.phone) } : null,
      items: items.map((i) => ({ ...i, unitPrice: i.unitPriceHalalas / 100, total: i.totalHalalas / 100, units: units.filter((u) => u.orderItemId === i.id).map((u) => ({ id: u.id, idx: u.idx, status: u.status, source: u.source, deliveredAt: u.deliveredAt, deliveredBy: u.deliveredBy, hasData: !!u.payloadEnc })) })),
      payments: pays.map((p) => ({ id: p.id, provider: p.provider, ref: p.providerRef, status: p.status, amount: p.amountHalalas / 100, fee: p.feeHalalas == null ? null : p.feeHalalas / 100, method: p.method, paidAt: p.paidAt, checks: p.checks, lastCheckedAt: p.lastCheckedAt, checkoutUrl: p.checkoutUrl })),
      events,
    });
  })
  /** Manual delivery of one unit (or correction of a delivered one). */
  .post("/orders/:id/units/:unitId/deliver", requireStaff("orders.edit"), async (c) => {
    const { data } = await parseJson(c, z.object({ data: z.string().min(1).max(4000) }));
    const db = getDb(c.env.DB);
    const o = await db.select().from(schema.orders).where(eq(schema.orders.id, c.req.param("id"))).get();
    if (!o) throw new ApiError(404, "not_found", "الطلب غير موجود");
    if (!["paid", "processing", "delivered"].includes(o.status)) throw new ApiError(409, "not_paid", "لا يمكن التسليم قبل الدفع");
    const u = await db.select().from(schema.orderUnits).where(and(eq(schema.orderUnits.id, c.req.param("unitId")), eq(schema.orderUnits.orderId, o.id))).get();
    if (!u) throw new ApiError(404, "not_found", "العنصر غير موجود");
    const staff = c.get("staff");
    await db.update(schema.orderUnits).set({ status: "delivered", payloadEnc: await encryptField(c.env.DATA_KEY, data.trim()), source: "manual", deliveredBy: staff.name, deliveredAt: Date.now() }).where(eq(schema.orderUnits.id, u.id));
    await orderEvent(db, o.id, u.status === "delivered" ? "redelivered" : "manual_delivery", u.status === "delivered" ? "تم تعديل بيانات التسليم" : "تم التسليم يدويًا", { type: "staff", name: staff.name });
    await audit(c, "order.deliver", "order", o.id, null, { unitId: u.id });
    await refreshOrderStatus(c.env, o.id);
    return c.json({ ok: true });
  })
  /** Reveal delivered data to staff (audited). */
  .post("/orders/:id/units/:unitId/reveal", requireStaff("codes.reveal"), async (c) => {
    const u = await getDb(c.env.DB).select().from(schema.orderUnits).where(and(eq(schema.orderUnits.id, c.req.param("unitId")), eq(schema.orderUnits.orderId, c.req.param("id")))).get();
    if (!u?.payloadEnc) throw new ApiError(404, "not_found", "لا توجد بيانات");
    await audit(c, "order.reveal_delivery", "order", u.orderId, null, { unitId: u.id });
    return c.json({ data: await decryptField(c.env.DATA_KEY, u.payloadEnc) });
  })
  .post("/orders/:id/check-payment", requireStaff("orders.view"), async (c) => {
    const db = getDb(c.env.DB);
    const pay = await db.select().from(schema.payments).where(eq(schema.payments.orderId, c.req.param("id"))).orderBy(desc(schema.payments.createdAt)).get();
    if (!pay) throw new ApiError(404, "not_found", "لا يوجد دفع");
    return c.json({ result: await checkPayment(c.env, pay.id) });
  })
  /** Retry automatic delivery (e.g. after restocking codes). */
  .post("/orders/:id/retry-delivery", requireStaff("orders.edit"), async (c) => {
    const o = await getDb(c.env.DB).select().from(schema.orders).where(eq(schema.orders.id, c.req.param("id"))).get();
    if (!o || !["paid", "processing"].includes(o.status)) throw new ApiError(409, "bad_state", "الطلب ليس بانتظار التسليم");
    await fulfil(c.env, o.id);
    return c.json({ ok: true });
  })
  .post("/orders/:id/cancel", requireStaff("orders.edit"), async (c) => {
    const { reason } = await parseJson(c, z.object({ reason: z.string().max(500).default("") }));
    const r = await c.env.DB.prepare("UPDATE orders SET status='cancelled', cancelled_at=?, updated_at=? WHERE id=? AND status IN ('pending_payment','expired') RETURNING id").bind(Date.now(), Date.now(), c.req.param("id")).first();
    if (!r) throw new ApiError(409, "bad_state", "يمكن إلغاء الطلبات غير المدفوعة فقط. للمدفوعة استخدم «تسجيل استرداد»");
    await orderEvent(getDb(c.env.DB), c.req.param("id"), "cancelled", `أُلغي الطلب${reason ? `: ${reason}` : ""}`, { type: "staff", name: c.get("staff").name });
    await audit(c, "order.cancel", "order", c.req.param("id"), null, { reason });
    return c.json({ ok: true });
  })
  /** Zero has no refund API: the refund is done in the Zero dashboard, then recorded here. */
  .post("/orders/:id/mark-refunded", requireStaff("orders.refund"), async (c) => {
    const { reason } = await parseJson(c, z.object({ reason: z.string().min(2).max(500) }));
    const id = c.req.param("id");
    const r = await c.env.DB.prepare("UPDATE orders SET status='refunded', updated_at=? WHERE id=? AND status IN ('paid','processing','delivered') RETURNING id").bind(Date.now(), id).first();
    if (!r) throw new ApiError(409, "bad_state", "الطلب غير مدفوع");
    await c.env.DB.prepare("UPDATE payments SET status='refunded' WHERE order_id=? AND status='paid'").bind(id).run();
    await orderEvent(getDb(c.env.DB), id, "refunded", `تم تسجيل الاسترداد: ${reason}`, { type: "staff", name: c.get("staff").name });
    await loyaltyOnRefund(c.env, id).catch((e) => console.error("loyalty refund", e));
    await audit(c, "order.refund", "order", id, null, { reason });
    return c.json({ ok: true });
  })
  .post("/orders/:id/note", requireStaff("orders.edit"), async (c) => {
    const { note } = await parseJson(c, z.object({ note: z.string().max(2000) }));
    await getDb(c.env.DB).update(schema.orders).set({ internalNote: note, updatedAt: Date.now() }).where(eq(schema.orders.id, c.req.param("id")));
    return c.json({ ok: true });
  })

  // ─── Code stock ───
  .get("/products/:id/codes", requireStaff("codes.view"), async (c) => {
    const db = getDb(c.env.DB);
    const pid = c.req.param("id");
    const [counts, recent] = await Promise.all([
      db.select({ status: schema.codeStock.status, n: count() }).from(schema.codeStock).where(eq(schema.codeStock.productId, pid)).groupBy(schema.codeStock.status),
      db.select({ id: schema.codeStock.id, preview: schema.codeStock.preview, status: schema.codeStock.status, batch: schema.codeStock.batch, createdAt: schema.codeStock.createdAt, deliveredAt: schema.codeStock.deliveredAt }).from(schema.codeStock).where(eq(schema.codeStock.productId, pid)).orderBy(desc(schema.codeStock.createdAt)).limit(200),
    ]);
    return c.json({ counts: Object.fromEntries(counts.map((x) => [x.status, x.n])), items: recent });
  })
  /** Bulk add: one code/account per line (or blocks separated by a line with ---). Duplicates are rejected by hash. */
  .post("/products/:id/codes", requireStaff("products.edit"), async (c) => {
    const { text, batch, separator } = await parseJson(c, z.object({ text: z.string().min(1).max(500_000), batch: z.string().max(80).optional(), separator: z.enum(["line", "block"]).default("line") }));
    const db = getDb(c.env.DB);
    const p = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!p) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const raw = separator === "block" ? text.split(/\n\s*---+\s*\n/) : text.split(/\r?\n/);
    const codes = [...new Set(raw.map((s) => s.trim()).filter(Boolean))];
    if (codes.length > 5000) throw new ApiError(422, "too_many", "الحد الأقصى 5000 في المرة الواحدة");
    let added = 0;
    let duplicates = raw.map((s) => s.trim()).filter(Boolean).length - codes.length;
    for (const code of codes) {
      const hash = await hmacHex(c.env.DATA_KEY, `code:${p.id}:${code.replace(/\s+/g, " ")}`);
      const r = await c.env.DB.prepare("INSERT OR IGNORE INTO code_stock (id, product_id, payload_enc, code_hash, preview, status, batch, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'available', ?, ?, ?)")
        .bind(newId(), p.id, await encryptField(c.env.DATA_KEY, code), hash, preview(code.split("\n")[0]!), batch ?? null, c.get("staff").id, Date.now())
        .run();
      if (r.meta.changes) added++;
      else duplicates++;
    }
    await audit(c, "codes.import", "product", p.id, null, { added, duplicates, batch });
    // Restock may unblock orders waiting for codes.
    const waiting = await c.env.DB.prepare(
      "SELECT DISTINCT o.id FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.status='processing' AND i.product_id=? AND i.delivery_mode='automatic' LIMIT 20",
    ).bind(p.id).all<{ id: string }>();
    for (const w of waiting.results) await fulfil(c.env, w.id);
    return c.json({ added, duplicates, unblockedOrders: waiting.results.length });
  })
  .post("/codes/:id/reveal", requireStaff("codes.reveal"), async (c) => {
    const row = await getDb(c.env.DB).select().from(schema.codeStock).where(eq(schema.codeStock.id, c.req.param("id"))).get();
    if (!row) throw new ApiError(404, "not_found", "غير موجود");
    await audit(c, "codes.reveal", "code", row.id, null, { productId: row.productId });
    return c.json({ data: await decryptField(c.env.DATA_KEY, row.payloadEnc) });
  })
  .delete("/codes/:id", requireStaff("products.edit"), async (c) => {
    const r = await c.env.DB.prepare("UPDATE code_stock SET status='void' WHERE id=? AND status='available' RETURNING product_id").bind(c.req.param("id")).first();
    if (!r) throw new ApiError(409, "not_available", "لا يمكن إلغاء كود مُسلَّم");
    await audit(c, "codes.void", "code", c.req.param("id"));
    return c.json({ ok: true });
  })

  // ─── Payment & tax settings ───
  .get("/settings/payments", requireStaff("settings.edit"), async (c) => {
    const s = await getSetting(c.env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
    return c.json({ provider: s.provider, zeroKeyConfigured: !!s.zeroApiKeyEnc || !!c.env.ZERO_API_KEY, zeroKeyPreview: s.zeroKeyPreview, ngeniusKeyConfigured: !!s.ngeniusKeyEnc, ngeniusKeyPreview: s.ngeniusKeyPreview, ngeniusOutlet: s.ngeniusOutlet, ngeniusEnv: s.ngeniusEnv, ngeniusSessionKeyConfigured: !!s.ngeniusSessionKey, ngeniusSessionKeyPreview: s.ngeniusSessionKey ? `${s.ngeniusSessionKey.slice(0, 4)}…${s.ngeniusSessionKey.slice(-4)}` : "", ngeniusEmbedded: s.ngeniusEmbedded, expireMinutes: s.expireMinutes, environment: c.env.ENVIRONMENT });
  })
  .put("/settings/payments", requireStaff("settings.edit"), async (c) => {
    if (!c.get("staff").isOwner) throw new ApiError(403, "owner_only", "إعدادات الدفع للمالك فقط");
    const b = await parseJson(c, z.object({ provider: z.enum(["none", "zero", "test", "ngenius"]), zeroApiKey: z.string().min(10).max(500).optional(), ngeniusApiKey: z.string().trim().min(20).max(1000).optional(), ngeniusOutlet: z.string().trim().max(80).optional(), ngeniusEnv: z.enum(["sandbox", "live"]).optional(), ngeniusSessionKey: z.union([z.literal(""), z.string().trim().min(20).max(1000).regex(/^[A-Za-z0-9+/=_.:-]+$/, "مفتاح غير صالح")]).optional(), ngeniusEmbedded: z.boolean().optional(), expireMinutes: z.number().int().min(15).max(10080).optional() }));
    if (b.provider === "test" && c.env.ENVIRONMENT === "production") throw new ApiError(422, "test_in_prod", "بوابة التجربة غير متاحة في الإنتاج");
    const cur = await getSetting(c.env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
    const next = { ...cur, provider: b.provider, expireMinutes: b.expireMinutes ?? cur.expireMinutes };
    if (b.zeroApiKey) {
      // Validate the key against Zero before saving: an unknown paylink returns 404 for a valid key, 401/403 otherwise.
      try {
        await zeroProvider(b.zeroApiKey).getStatus("yuki-key-check");
      } catch (e) {
        if (!(e instanceof PaymentProviderError) || e.httpStatus === 401 || e.httpStatus === 403) throw new ApiError(422, "bad_key", "مفتاح Zero غير صالح أو لا يملك صلاحية روابط الدفع");
      }
      next.zeroApiKeyEnc = await encryptField(c.env.DATA_KEY, b.zeroApiKey.trim());
      next.zeroKeyPreview = `${b.zeroApiKey.trim().slice(0, 4)}…${b.zeroApiKey.trim().slice(-4)}`;
    }
    if (b.ngeniusOutlet !== undefined) next.ngeniusOutlet = b.ngeniusOutlet;
    if (b.ngeniusEnv) next.ngeniusEnv = b.ngeniusEnv;
    if (b.ngeniusSessionKey !== undefined) next.ngeniusSessionKey = b.ngeniusSessionKey;
    if (b.ngeniusEmbedded !== undefined) next.ngeniusEmbedded = b.ngeniusEmbedded;
    const ngChanged = !!b.ngeniusApiKey || b.ngeniusOutlet !== undefined || !!b.ngeniusEnv;
    if (next.provider === "ngenius" || b.ngeniusApiKey) {
      const apiKey = b.ngeniusApiKey ?? (next.ngeniusKeyEnc ? await decryptField(c.env.DATA_KEY, next.ngeniusKeyEnc) : "");
      if (!apiKey || !next.ngeniusOutlet) throw new ApiError(422, "no_key", "أدخل مفتاح N-Genius ومعرّف المنفذ (Outlet Reference)");
      if (ngChanged || cur.provider !== "ngenius") {
        const r = await ngeniusCheck({ apiKey, outlet: next.ngeniusOutlet, env: next.ngeniusEnv });
        if (!r.ok) throw new ApiError(422, "bad_key", r.status === 401 || r.status === 403 ? `رفضت N-Genius المفتاح أو المنفذ (${r.status}). تأكد أن المفتاح من «حساب خدمة» وأن البيئة (${next.ngeniusEnv === "live" ? "فعلي" : "تجريبي"}) صحيحة` : `تعذر التحقق من N-Genius: ${r.error}`);
      }
      if (b.ngeniusApiKey) { next.ngeniusKeyEnc = await encryptField(c.env.DATA_KEY, b.ngeniusApiKey); next.ngeniusKeyPreview = `${b.ngeniusApiKey.slice(0, 4)}…${b.ngeniusApiKey.slice(-4)}`; }
    }
    if (next.provider === "zero" && !next.zeroApiKeyEnc && !c.env.ZERO_API_KEY) throw new ApiError(422, "no_key", "أدخل مفتاح Zero API أولًا");
    await putSetting(c.env.DB, "payments", next);
    await audit(c, "settings.payments", "settings", "payments", { provider: cur.provider }, { provider: next.provider, keyChanged: !!b.zeroApiKey || !!b.ngeniusApiKey, ngeniusEnv: next.ngeniusEnv, embedded: !!next.ngeniusSessionKey && next.ngeniusEmbedded });
    return c.json({ ok: true });
  })
  .get("/settings/tax", requireStaff("settings.edit"), async (c) => c.json(await getSetting(c.env.DB, "tax", taxSettingsSchema, DEFAULT_TAX)))
  .put("/settings/tax", requireStaff("settings.edit"), async (c) => {
    const b = await parseJson(c, taxSettingsSchema);
    await putSetting(c.env.DB, "tax", b);
    await audit(c, "settings.tax", "settings", "tax", null, b);
    return c.json(b);
  })

  // ─── Sales summary for the dashboard ───
  .get("/sales-summary", requireStaff("dashboard.view"), async (c) => {
    const since = Date.now() - 30 * 86400_000;
    const paidStatuses = ["paid", "processing", "delivered"] as const;
    const db = getDb(c.env.DB);
    const [agg, pending, awaiting, fees] = await Promise.all([
      db.select({ n: count(), revenue: sql<number>`coalesce(sum(${schema.orders.totalHalalas}),0)` }).from(schema.orders).where(and(inArray(schema.orders.status, [...paidStatuses]), gte(schema.orders.paidAt, since))).get(),
      db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.status, "pending_payment")).get(),
      db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.status, "processing")).get(),
      db.select({ fee: sql<number>`coalesce(sum(${schema.payments.feeHalalas}),0)` }).from(schema.payments).where(and(eq(schema.payments.status, "paid"), gte(schema.payments.paidAt, since))).get(),
    ]);
    const cost = await c.env.DB.prepare(
      "SELECT coalesce(sum(coalesce(i.cost_halalas,0)*i.qty),0) AS c FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.status IN ('paid','processing','delivered') AND o.paid_at >= ?",
    ).bind(since).first<{ c: number }>();
    const revenue = (agg?.revenue ?? 0) / 100;
    const fee = (fees?.fee ?? 0) / 100;
    return c.json({ orders30d: agg?.n ?? 0, revenue30d: revenue, fees30d: fee, cost30d: (cost?.c ?? 0) / 100, netProfit30d: Math.round((revenue - fee - (cost?.c ?? 0) / 100) * 100) / 100, avgOrder30d: agg?.n ? Math.round((revenue / agg.n) * 100) / 100 : 0, pendingPayment: pending?.n ?? 0, awaitingDelivery: awaiting?.n ?? 0 });
  });
