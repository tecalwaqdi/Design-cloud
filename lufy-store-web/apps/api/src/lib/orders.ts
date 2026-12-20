import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Env } from "../env";
import { newId } from "./crypto";
import { getDb, schema } from "./db";
import { ApiError } from "./http";
import { getSetting } from "./settings";
import { notifyOrderDelivered, notifyOrderPaid } from "./whatsapp";
import { evaluateCoupon, redeemCoupon } from "./coupons";
import { sendPurchaseEvents } from "./pixels";
import { pushToStaff } from "./push";
import { offersForCart } from "./offers";
import { earnFor, getLoyalty, loyaltyOnPaid, pointsToApply, spendablePoints } from "./loyalty";

/** A purchase clears the customer's saved cart; if we had reminded them, the order counts as recovered. */
async function closeCartAfterPurchase(env: Env, orderId: string) {
  const o = await getDb(env.DB).select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return;
  const cart = await env.DB.prepare("DELETE FROM carts WHERE customer_id=? RETURNING reminded_at").bind(o.customerId).first<{ reminded_at: number | null }>();
  if (cart?.reminded_at) await env.DB.prepare("UPDATE orders SET from_abandoned_cart=1 WHERE id=?").bind(orderId).run();
}
import { DEFAULT_PAYMENT_SETTINGS, embeddedPaymentConfig, paymentSettingsSchema, PaymentProviderError, providerFor, resolvePaymentProvider, type ProviderStatus } from "./payments";

export const taxSettingsSchema = z.object({
  vatRegistered: z.boolean().default(false),
  vatNumber: z.string().default(""),
  rateBp: z.number().int().min(0).max(5000).default(1500),
});
export const DEFAULT_TAX = taxSettingsSchema.parse({});

type DB = ReturnType<typeof getDb>;
type Actor = { type: "system" | "staff" | "customer"; name?: string | null };

export async function orderEvent(db: DB, orderId: string, type: string, message: string, actor: Actor, data?: unknown) {
  await db.insert(schema.orderEvents).values({ orderId, type, message, actorType: actor.type, actorName: actor.name ?? null, data: data ?? null });
}

async function nextOrderNumber(d1: D1Database): Promise<number> {
  const row = await d1
    .prepare("INSERT INTO counters (name, value) VALUES ('order', 10001) ON CONFLICT(name) DO UPDATE SET value = value + 1 RETURNING value")
    .first<{ value: number }>();
  return row!.value;
}

export const cartItemsSchema = z
  .array(
    z.object({
      productId: z.string(),
      qty: z.number().int().min(1).max(20),
      optionId: z.string().max(40).nullish(),
      fields: z.record(z.string().max(40), z.string().max(500)).nullish(),
    }),
  )
  .min(1)
  .max(30);

export interface QuotedLine {
  key: string;
  productId: string;
  optionId: string | null;
  optionLabel: string | null;
  fields: { id: string; label: string; value: string }[];
  slug: string;
  name: string;
  image: string | null;
  unitPrice: number;
  qty: number;
  total: number;
  deliveryMode: "automatic" | "manual" | "none";
  type: string;
  available: boolean;
  problem: string | null;
}

/** Re-prices a cart from the database (never trusts client prices) and flags unavailable lines. */
export async function quoteCart(env: Env, items: z.infer<typeof cartItemsSchema>, opts: { couponCode?: string | null; customerId?: string | null; usePoints?: boolean } = {}) {
  const db = getDb(env.DB);
  // Lines are distinct per product + option + typed fields.
  const merged = new Map<string, z.infer<typeof cartItemsSchema>[number]>();
  for (const i of items) {
    const fields = Object.fromEntries(Object.entries(i.fields ?? {}).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const key = `${i.productId}|${i.optionId ?? ""}|${JSON.stringify(Object.entries(fields).sort())}`;
    const prev = merged.get(key);
    merged.set(key, { ...i, fields, qty: Math.min(20, (prev?.qty ?? 0) + i.qty) });
  }
  const ids = [...new Set([...merged.values()].map((i) => i.productId))];
  const prods = await db.select().from(schema.products).where(inArray(schema.products.id, ids));
  const stock = await db
    .select({ productId: schema.codeStock.productId, n: sql<number>`count(*)` })
    .from(schema.codeStock)
    .where(and(inArray(schema.codeStock.productId, ids), eq(schema.codeStock.status, "available")))
    .groupBy(schema.codeStock.productId);
  const lines: QuotedLine[] = [];
  for (const [key, item] of merged) {
    const p = prods.find((x) => x.id === item.productId);
    if (!p) continue;
    const qty = item.qty;
    let problem: string | null = null;
    const opt = p.options.length ? p.options.find((o) => o.id === item.optionId) : null;
    if (p.status !== "active" || p.deletedAt) problem = "المنتج غير متاح حاليًا";
    else if (p.options.length && !opt) problem = `اختر ${p.optionName || "الخيار"}`;
    else if (p.maxPerCustomer && qty > p.maxPerCustomer) problem = `الحد الأقصى ${p.maxPerCustomer} لكل طلب`;
    else if (p.deliveryMode === "automatic" && p.type === "digital_code") {
      const avail = stock.find((s) => s.productId === p.id)?.n ?? 0;
      if (avail < qty) problem = avail === 0 ? "نفدت الكمية" : `المتوفر ${avail} فقط`;
    }
    const fields = p.inputFields.map((f) => ({ id: f.id, label: f.label, value: (item.fields ?? {})[f.id] ?? "" }));
    const missing = p.inputFields.find((f) => f.required && !(item.fields ?? {})[f.id]);
    if (!problem && missing) problem = `أدخل: ${missing.label}`;
    const unit = opt ? opt.priceHalalas : p.priceHalalas;
    if (!problem && unit <= 0) problem = "السعر غير محدد، تواصل معنا";
    lines.push({
      key,
      productId: p.id,
      optionId: opt?.id ?? null,
      optionLabel: opt?.label ?? null,
      fields: fields.filter((f) => f.value),
      slug: p.slug,
      name: p.nameAr,
      image: p.images[0]?.url ?? null,
      unitPrice: unit / 100,
      qty,
      total: (unit * qty) / 100,
      deliveryMode: p.deliveryMode,
      type: p.type,
      available: !problem,
      problem,
    });
  }
  const tax = await getSetting(env.DB, "tax", taxSettingsSchema, DEFAULT_TAX);
  const subtotalHalalas = lines.filter((l) => l.available).reduce((s, l) => s + Math.round(l.total * 100), 0);
  const coupon = opts.couponCode
    ? await evaluateCoupon(env, opts.couponCode, opts.customerId ?? null, lines.filter((l) => l.available).map((l) => ({ productId: l.productId, totalHalalas: Math.round(l.total * 100) })))
    : null;
  // Automatic offer (best single one), combined with the coupon unless the offer forbids stacking.
  const avail = lines.filter((l) => l.available).map((l) => ({ productId: l.productId, qty: l.qty, totalHalalas: Math.round(l.total * 100) }));
  const group = opts.customerId
    ? await env.DB.prepare("SELECT g.id, g.name, g.discount_percent pct FROM customers c JOIN customer_groups g ON g.id=c.group_id WHERE c.id=?").bind(opts.customerId).first<{ id: string; name: string; pct: number }>()
    : null;
  let offer = await offersForCart(env, avail, group?.id ?? null);
  if (offer && coupon?.ok && !offer.offer.stackWithCoupon) {
    if (coupon.discountHalalas > offer.discountHalalas) offer = null;
    else Object.assign(coupon, { ok: false, discountHalalas: 0, error: `لا يمكن استخدام الكوبون مع عرض «${offer.offer.name}» وهو الأوفر لك` });
  }
  const offerHalalas = offer?.discountHalalas ?? 0;
  const couponHalalas = coupon?.ok ? coupon.discountHalalas : 0;
  // Always leave at least 1 SAR to pay.
  // Group (VIP/wholesale) discount on the subtotal, stacked with the offer and coupon.
  const groupHalalas = group?.pct ? Math.round((subtotalHalalas * group.pct) / 100) : 0;
  const baseDiscount = Math.max(0, Math.min(offerHalalas + couponHalalas + groupHalalas, subtotalHalalas - 100));
  // Loyalty points (after offer + coupon)
  const loyalty = await getLoyalty(env);
  const spendable = loyalty.enabled && opts.customerId ? await spendablePoints(env, opts.customerId) : 0;
  const pts = opts.usePoints && opts.customerId ? pointsToApply(loyalty, spendable, subtotalHalalas - baseDiscount) : { points: 0, discountHalalas: 0, reason: null };
  const discountHalalas = baseDiscount + pts.discountHalalas;
  const totalHalalas = subtotalHalalas - discountHalalas;
  // Prices are VAT-inclusive; VAT is extracted only when the store is VAT-registered.
  const vatHalalas = tax.vatRegistered ? totalHalalas - Math.round((totalHalalas * 10000) / (10000 + tax.rateBp)) : 0;
  return {
    lines,
    subtotalHalalas,
    discountHalalas,
    totalHalalas,
    vatHalalas,
    subtotal: subtotalHalalas / 100,
    discount: discountHalalas / 100,
    total: totalHalalas / 100,
    vat: vatHalalas / 100,
    vatRegistered: tax.vatRegistered,
    coupon: coupon ? { code: coupon.code, ok: coupon.ok, discount: coupon.discountHalalas / 100, error: coupon.error ?? null } : null,
    offer: offer ? { id: offer.offer.id, name: offer.offer.name, discount: Math.min(offerHalalas, discountHalalas) / 100 } : null,
    offerHalalas: offer ? Math.min(offerHalalas, discountHalalas) : 0,
    points: loyalty.enabled
      ? {
          available: spendable,
          used: pts.points,
          discount: pts.discountHalalas / 100,
          min: loyalty.minRedeem,
          value: loyalty.pointValueHalalas / 100,
          canUse: !!opts.customerId && pointsToApply(loyalty, spendable, subtotalHalalas - baseDiscount).points > 0,
          earn: earnFor(loyalty, totalHalalas),
        }
      : null,
    group: group ? { name: group.name, percent: group.pct, discount: Math.min(groupHalalas, baseDiscount) / 100 } : null,
    groupHalalas: Math.min(groupHalalas, baseDiscount),
    pointsUsed: pts.points,
    pointsHalalas: pts.discountHalalas,
    ok: lines.length > 0 && lines.every((l) => l.available),
  };
}

/** Creates a pending order + payment link. The order total is computed server-side only. */
export async function createOrder(env: Env, customer: { id: string; phone: string; name: string | null; email: string | null }, items: z.infer<typeof cartItemsSchema>, note: string | null, storefrontBase: string, couponCode?: string | null, usePoints = false): Promise<{ orderId: string; number: number; payUrl: string | null; payPath: string | null; total: number }> {
  const quote = await quoteCart(env, items, { couponCode, customerId: customer.id, usePoints });
  if (quote.coupon && !quote.coupon.ok) throw new ApiError(422, "coupon_invalid", quote.coupon.error ?? "الكوبون غير صالح");
  if (!quote.ok) throw new ApiError(409, "cart_invalid", quote.lines.find((l) => l.problem)?.problem ?? "السلة غير صالحة");
  if (quote.totalHalalas < 100) throw new ApiError(422, "amount_too_small", "الحد الأدنى للطلب 1 ريال");
  if (quote.totalHalalas > 3_000_000) throw new ApiError(422, "amount_too_large", "الحد الأقصى للطلب 30,000 ريال");

  const provider = await resolvePaymentProvider(env, storefrontBase);
  if (!provider) throw new ApiError(503, "payments_unavailable", "الدفع الإلكتروني غير مفعّل حاليًا، تواصل معنا عبر واتساب");

  const db = getDb(env.DB);
  const prods = await db.select().from(schema.products).where(inArray(schema.products.id, quote.lines.map((l) => l.productId)));
  const orderId = newId();
  const number = await nextOrderNumber(env.DB);
  await db.batch([
    db.insert(schema.orders).values({ id: orderId, number, customerId: customer.id, subtotalHalalas: quote.subtotalHalalas, discountHalalas: quote.discountHalalas, couponCode: quote.coupon?.ok ? quote.coupon.code : null, offerId: quote.offer?.id ?? null, offerName: quote.offer?.name ?? null, offerDiscountHalalas: quote.offerHalalas, pointsRedeemed: quote.pointsUsed, pointsDiscountHalalas: quote.pointsHalalas, groupDiscountHalalas: quote.groupHalalas, vatHalalas: quote.vatHalalas, totalHalalas: quote.totalHalalas, customerNote: note }),
    ...quote.lines.map((l) =>
      db.insert(schema.orderItems).values({
        id: newId(),
        orderId,
        productId: l.productId,
        name: l.name,
        image: l.image,
        optionId: l.optionId,
        optionLabel: l.optionLabel,
        fields: l.fields.length ? l.fields.map((f) => ({ label: f.label, value: f.value })) : null,
        unitPriceHalalas: Math.round(l.unitPrice * 100),
        costHalalas: prods.find((p) => p.id === l.productId)?.costHalalas ?? null,
        qty: l.qty,
        totalHalalas: Math.round(l.total * 100),
        deliveryMode: l.deliveryMode,
        productType: l.type,
      }),
    ),
  ]);
  await orderEvent(db, orderId, "created", `تم إنشاء الطلب #${number}`, { type: "customer", name: customer.name });

  // Card fields on the store's own pay page: the gateway order is created when the customer pays.
  if (provider.name === "ngenius" && (await embeddedPaymentConfig(env))) {
    await db.insert(schema.payments).values({ id: newId(), orderId, provider: "ngenius", providerRef: null, checkoutUrl: null, amountHalalas: quote.totalHalalas });
    return { orderId, number, payUrl: null, payPath: `/pay/${number}`, total: quote.total };
  }

  let checkout: { ref: string; url: string };
  try {
    checkout = await provider.createCheckout({
      orderId,
      orderNumber: number,
      amountHalalas: quote.totalHalalas,
      title: `طلب #${number}`,
      customer,
    });
  } catch (e) {
    await db.update(schema.orders).set({ status: "cancelled", cancelledAt: Date.now() }).where(eq(schema.orders.id, orderId));
    await orderEvent(db, orderId, "payment_error", "تعذر إنشاء رابط الدفع", { type: "system" }, { error: String((e as Error).message) });
    throw new ApiError(502, "payment_link_failed", "تعذر الاتصال ببوابة الدفع، حاول مرة أخرى");
  }
  await db.insert(schema.payments).values({ id: newId(), orderId, provider: provider.name, providerRef: checkout.ref, checkoutUrl: checkout.url, amountHalalas: quote.totalHalalas });
  await orderEvent(db, orderId, "payment_link", "أُنشئ رابط الدفع", { type: "system" }, { provider: provider.name });
  return { orderId, number, payUrl: checkout.url, payPath: null, total: quote.total };
}

/**
 * Asks the provider for the payment status and, if paid, settles the order exactly once.
 * Safe to call concurrently (cron + customer + staff): every state transition is a conditional UPDATE.
 */
export async function checkPayment(env: Env, paymentId: string): Promise<"paid" | "pending" | "mismatch" | "error" | "already"> {
  const db = getDb(env.DB);
  const pay = await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).get();
  if (!pay || !pay.providerRef) return "error";
  if (pay.status !== "pending" && pay.status !== "expired") return "already";
  const provider = await providerFor(env, pay.provider);
  if (!provider) return "error";
  let st: ProviderStatus;
  try {
    st = await provider.getStatus(pay.providerRef);
  } catch (e) {
    const why = { error: e instanceof Error ? e.message : String(e), status: e instanceof PaymentProviderError ? e.httpStatus : null };
    await db.update(schema.payments).set({ checks: sql`${schema.payments.checks} + 1`, lastCheckedAt: Date.now(), raw: why }).where(eq(schema.payments.id, pay.id));
    if (e instanceof PaymentProviderError && e.httpStatus === 401) console.error("payment provider rejected API key");
    return "error";
  }
  await db.update(schema.payments).set({ checks: sql`${schema.payments.checks} + 1`, lastCheckedAt: Date.now(), ...(st.paid ? {} : { raw: st.raw }) }).where(eq(schema.payments.id, pay.id));
  if (!st.paid) return "pending";
  return settlePaid(env, pay.id, st);
}

export async function settlePaid(env: Env, paymentId: string, st: ProviderStatus): Promise<"paid" | "mismatch" | "already"> {
  const db = getDb(env.DB);
  const pay = (await db.select().from(schema.payments).where(eq(schema.payments.id, paymentId)).get())!;
  // Amount & currency must match exactly what we asked for.
  if (st.amountHalalas !== pay.amountHalalas || (st.currency && st.currency !== "SAR")) {
    const flagged = await env.DB.prepare("UPDATE payments SET status='mismatch', raw=? WHERE id=? AND status IN ('pending','expired') RETURNING id").bind(JSON.stringify(st.raw), pay.id).first();
    if (flagged) await orderEvent(db, pay.orderId, "payment_mismatch", `مبلغ الدفع لا يطابق الطلب (${(st.amountHalalas ?? 0) / 100} بدل ${pay.amountHalalas / 100}) — يحتاج مراجعة`, { type: "system" }, st.raw);
    return "mismatch";
  }
  const now = Date.now();
  const won = await env.DB
    .prepare("UPDATE payments SET status='paid', paid_at=?, method=?, fee_halalas=?, provider_order_id=?, raw=? WHERE id=? AND status IN ('pending','expired') RETURNING id")
    .bind(now, st.method ?? null, st.feeHalalas ?? null, st.providerOrderId ?? null, JSON.stringify(st.raw), pay.id)
    .first();
  if (!won) return "already"; // someone else settled it
  const ord = await env.DB
    .prepare("UPDATE orders SET status='paid', paid_at=?, updated_at=? WHERE id=? AND status IN ('pending_payment','expired') RETURNING id")
    .bind(now, now, pay.orderId)
    .first();
  await orderEvent(db, pay.orderId, "paid", `تم الدفع (${st.method ?? "—"})`, { type: "system" }, { fee: st.feeHalalas, providerOrderId: st.providerOrderId });
  if (!ord) {
    // Paid after cancellation: keep the money trail visible for a refund decision.
    await orderEvent(db, pay.orderId, "paid_after_cancel", "وصل دفع لطلب ملغى — يحتاج مراجعة واسترداد", { type: "system" });
    return "paid";
  }
  await redeemCoupon(env, pay.orderId).catch((e) => console.error("redeem coupon", e));
  await closeCartAfterPurchase(env, pay.orderId).catch((e) => console.error("close cart", e));
  await fulfil(env, pay.orderId);
  // Notifications must never break settlement.
  await notifyOrderPaid(env, pay.orderId).catch((e) => console.error("notify paid", e));
  await loyaltyOnPaid(env, pay.orderId).catch((e) => console.error("loyalty", e));
  await pushNewOrder(env, pay.orderId).catch((e) => console.error("push", e));
  await sendPurchaseEvents(env, pay.orderId).catch((e) => console.error("capi", e));
  return "paid";
}

/** Creates delivery units and auto-delivers codes from stock. Idempotent. */
export async function fulfil(env: Env, orderId: string) {
  const db = getDb(env.DB);
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  for (const it of items) {
    for (let i = 0; i < it.qty; i++) {
      await env.DB.prepare("INSERT OR IGNORE INTO order_units (id, order_item_id, order_id, idx, status) VALUES (?, ?, ?, ?, 'pending')").bind(newId(), it.id, orderId, i).run();
    }
  }
  const units = await db.select().from(schema.orderUnits).where(and(eq(schema.orderUnits.orderId, orderId), eq(schema.orderUnits.status, "pending")));
  let outOfStock = 0;
  for (const u of units) {
    const it = items.find((x) => x.id === u.orderItemId)!;
    if (it.deliveryMode !== "automatic") continue;
    // Atomic allocation: a code can only ever be bound to one unit (unique unit_id + conditional update).
    const code = await env.DB
      .prepare(
        `UPDATE code_stock SET status='delivered', unit_id=?1, delivered_at=?2
         WHERE id = (SELECT id FROM code_stock WHERE product_id=?3 AND status='available' ORDER BY created_at, id LIMIT 1) AND status='available'
         RETURNING payload_enc`,
      )
      .bind(u.id, Date.now(), it.productId)
      .first<{ payload_enc: string }>();
    if (!code) {
      outOfStock++;
      continue;
    }
    await env.DB.prepare("UPDATE order_units SET status='delivered', payload_enc=?, source='stock', delivered_by='system', delivered_at=? WHERE id=? AND status='pending'").bind(code.payload_enc, Date.now(), u.id).run();
  }
  for (const it of items) await env.DB.prepare("UPDATE products SET sales_count = sales_count + ? WHERE id = ?").bind(it.qty, it.productId).run().catch(() => {});
  if (outOfStock) await orderEvent(db, orderId, "out_of_stock", `نفد مخزون الأكواد لعدد ${outOfStock} — يحتاج تسليمًا يدويًا`, { type: "system" });
  await refreshOrderStatus(env, orderId);
}

/** paid → processing (something left to deliver) → delivered (all units delivered). */
export async function refreshOrderStatus(env: Env, orderId: string) {
  const db = getDb(env.DB);
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
  const units = await db.select().from(schema.orderUnits).where(eq(schema.orderUnits.orderId, orderId));
  const needsDelivery = units.filter((u) => items.find((i) => i.id === u.orderItemId)?.deliveryMode !== "none");
  const allDone = needsDelivery.every((u) => u.status === "delivered");
  const now = Date.now();
  if (allDone) {
    const r = await env.DB.prepare("UPDATE orders SET status='delivered', delivered_at=?, updated_at=? WHERE id=? AND status IN ('paid','processing') RETURNING id").bind(now, now, orderId).first();
    if (r) {
      await orderEvent(db, orderId, "delivered", "تم تسليم الطلب بالكامل", { type: "system" });
      await notifyOrderDelivered(env, orderId).catch((e) => console.error("notify delivered", e));
    }
  } else {
    const r = await env.DB.prepare("UPDATE orders SET status='processing', updated_at=? WHERE id=? AND status='paid' RETURNING id").bind(now, orderId).first();
    if (r) await orderEvent(db, orderId, "processing", "الطلب بانتظار التسليم", { type: "system" });
  }
}

/** Cron: poll pending payments (Zero has no webhook) and expire stale unpaid orders. */
export async function sweepPayments(env: Env, limit = 25) {
  const db = getDb(env.DB);
  const s = await getSetting(env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
  const now = Date.now();
  const due = await env.DB
    .prepare("SELECT id FROM payments WHERE status='pending' AND provider_ref IS NOT NULL AND created_at > ? AND (last_checked_at IS NULL OR last_checked_at < ?) ORDER BY last_checked_at IS NOT NULL, last_checked_at LIMIT ?")
    .bind(now - s.expireMinutes * 60_000, now - 45_000, limit)
    .all<{ id: string }>();
  for (const p of due.results) await checkPayment(env, p.id);
  // Expire: one final check, then mark expired.
  const stale = await env.DB.prepare("SELECT id, order_id FROM payments WHERE status='pending' AND created_at <= ? LIMIT 20").bind(now - s.expireMinutes * 60_000).all<{ id: string; order_id: string }>();
  for (const p of stale.results) {
    if ((await checkPayment(env, p.id)) === "paid") continue;
    const r = await env.DB.prepare("UPDATE payments SET status='expired' WHERE id=? AND status='pending' RETURNING id").bind(p.id).first();
    if (r) {
      await env.DB.prepare("UPDATE orders SET status='expired', updated_at=? WHERE id=? AND status='pending_payment'").bind(now, p.order_id).run();
      await orderEvent(db, p.order_id, "expired", "انتهت مهلة الدفع", { type: "system" });
    }
  }
  // The payment link stays payable after expiry, so keep watching expired payments for 7 days (every ~30 min).
  const late = await env.DB
    .prepare("SELECT id FROM payments WHERE status='expired' AND provider_ref IS NOT NULL AND created_at > ? AND (last_checked_at IS NULL OR last_checked_at < ?) LIMIT 10")
    .bind(now - 7 * 86400_000, now - 30 * 60_000)
    .all<{ id: string }>();
  for (const p of late.results) await checkPayment(env, p.id);
  return { checked: due.results.length, expired: stale.results.length, late: late.results.length };
}


/** Push alert to staff phones for a newly paid order (free, via the admin panel's Web Push). */
export async function pushNewOrder(env: Env, orderId: string) {
  const o = await env.DB.prepare("SELECT o.number, o.total_halalas t, o.status, c.name FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=?").bind(orderId).first<{ number: number; t: number; status: string; name: string | null }>();
  if (!o) return;
  const items = await env.DB.prepare("SELECT name, option_label opt, qty FROM order_items WHERE order_id=?").bind(orderId).all<{ name: string; opt: string | null; qty: number }>();
  const products = items.results.map((i) => `${i.name}${i.opt ? ` (${i.opt})` : ""}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join("، ");
  const state = o.status === "delivered" ? "سُلِّم آليًا" : "بانتظار التسليم";
  await pushToStaff(env, {
    title: `🛒 طلب جديد #${o.number} · ${(o.t / 100).toFixed(2)} ر.س`,
    body: `${o.name?.trim() || "عميل"}: ${products}\n${state}`.slice(0, 300),
    url: `/orders/${orderId}`,
    tag: `order-${orderId}`,
  });
}
