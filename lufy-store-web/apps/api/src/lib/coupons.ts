import { and, count, eq, inArray, sql } from "drizzle-orm";
import type { Env } from "../env";
import { getDb, schema } from "./db";

export interface CouponLine {
  productId: string;
  totalHalalas: number;
}

export interface CouponResult {
  ok: boolean;
  code: string;
  couponId?: string;
  discountHalalas: number;
  error?: string;
}

export const normalizeCode = (c: string) => c.trim().toUpperCase().replace(/\s+/g, "");

/** Validates a coupon against the cart (server-side only) and computes the discount. */
export async function evaluateCoupon(env: Env, rawCode: string, customerId: string | null, lines: CouponLine[]): Promise<CouponResult> {
  const code = normalizeCode(rawCode);
  const fail = (error: string): CouponResult => ({ ok: false, code, discountHalalas: 0, error });
  const db = getDb(env.DB);
  const c = await db.select().from(schema.coupons).where(eq(schema.coupons.code, code)).get();
  if (!c || !c.isActive) return fail("الكوبون غير صحيح");
  const now = Date.now();
  if (c.startsAt && now < c.startsAt) return fail("الكوبون لم يبدأ بعد");
  if (c.endsAt && now > c.endsAt) return fail("انتهت صلاحية الكوبون");
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return fail("تم استخدام الكوبون بالكامل");
  const subtotal = lines.reduce((s, l) => s + l.totalHalalas, 0);
  if (c.minSubtotalHalalas && subtotal < c.minSubtotalHalalas) return fail(`الحد الأدنى للطلب ${(c.minSubtotalHalalas / 100).toFixed(2)} ريال`);

  if ((c.perCustomerLimit != null || c.firstOrderOnly) && !customerId) return fail("سجّل الدخول لاستخدام هذا الكوبون");
  if (customerId && c.perCustomerLimit != null) {
    const used = await db.select({ n: count() }).from(schema.couponRedemptions).where(and(eq(schema.couponRedemptions.couponId, c.id), eq(schema.couponRedemptions.customerId, customerId))).get();
    if ((used?.n ?? 0) >= c.perCustomerLimit) return fail("استخدمت هذا الكوبون مسبقًا");
  }
  if (customerId && c.firstOrderOnly) {
    const paid = await db.select({ n: count() }).from(schema.orders).where(and(eq(schema.orders.customerId, customerId), inArray(schema.orders.status, ["paid", "processing", "delivered"]))).get();
    if ((paid?.n ?? 0) > 0) return fail("الكوبون للطلب الأول فقط");
  }

  // Eligible lines: restricted to products and/or categories when configured.
  let eligible = lines;
  if (c.productIds.length || c.categoryIds.length) {
    const inCats = c.categoryIds.length
      ? new Set((await db.select({ id: schema.productCategories.productId }).from(schema.productCategories).where(inArray(schema.productCategories.categoryId, c.categoryIds))).map((r) => r.id))
      : new Set<string>();
    eligible = lines.filter((l) => c.productIds.includes(l.productId) || inCats.has(l.productId));
    if (!eligible.length) return fail("الكوبون لا ينطبق على منتجات السلة");
  }
  const base = eligible.reduce((s, l) => s + l.totalHalalas, 0);
  let discount = c.kind === "percent" ? Math.floor((base * c.value) / 100) : Math.min(c.value, base);
  if (c.maxDiscountHalalas != null) discount = Math.min(discount, c.maxDiscountHalalas);
  discount = Math.max(0, Math.min(discount, subtotal - 100)); // never below 1 SAR to pay
  return { ok: true, code, couponId: c.id, discountHalalas: discount };
}

/** Counts a redemption once the order is paid (unpaid orders never consume a coupon). */
export async function redeemCoupon(env: Env, orderId: string) {
  const o = await getDb(env.DB).select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o?.couponCode || o.discountHalalas - o.offerDiscountHalalas - o.pointsDiscountHalalas - o.groupDiscountHalalas <= 0) return;
  const c = await getDb(env.DB).select().from(schema.coupons).where(eq(schema.coupons.code, o.couponCode)).get();
  if (!c) return;
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO coupon_redemptions (order_id, coupon_id, customer_id, discount_halalas, created_at) VALUES (?, ?, ?, ?, ?)").bind(o.id, c.id, o.customerId, Math.max(0, o.discountHalalas - o.offerDiscountHalalas - o.pointsDiscountHalalas - o.groupDiscountHalalas), Date.now()).run();
  if (ins.meta.changes) await getDb(env.DB).update(schema.coupons).set({ usedCount: sql`${schema.coupons.usedCount} + 1` }).where(eq(schema.coupons.id, c.id));
}
