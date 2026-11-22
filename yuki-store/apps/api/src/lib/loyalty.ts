import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Env } from "../env";
import { newId } from "./crypto";
import { getDb, schema } from "./db";
import { getSetting } from "./settings";

/**
 * Loyalty points and referrals.
 * - Earn: points per 1 SAR actually paid, credited when the order is paid (once per order).
 * - Redeem: in the cart, up to a % of the order, at a fixed value per point; deducted when the order is paid.
 *   Points used by the customer's other unpaid orders (last 2h) are held so they cannot be spent twice.
 * - Referral: a new customer who arrives with a referral link; on their FIRST paid order both sides get points.
 * - Refund: earned points are taken back and redeemed points returned.
 */
export const loyaltySettingsSchema = z.object({
  enabled: z.boolean().default(false),
  earnPerSar: z.number().min(0).max(100).default(1),
  pointValueHalalas: z.number().int().min(1).max(1000).default(5), // 1 point = 0.05 SAR → 100 points = 5 SAR
  minRedeem: z.number().int().min(1).max(100_000).default(100),
  maxRedeemPercent: z.number().int().min(1).max(100).default(50),
  referral: z
    .object({ enabled: z.boolean().default(false), referrerPoints: z.number().int().min(0).max(100_000).default(200), refereePoints: z.number().int().min(0).max(100_000).default(100) })
    .default({}),
});
export type LoyaltySettings = z.infer<typeof loyaltySettingsSchema>;
export const DEFAULT_LOYALTY = loyaltySettingsSchema.parse({});
export const getLoyalty = (env: Env) => getSetting(env.DB, "loyalty", loyaltySettingsSchema, DEFAULT_LOYALTY);

export const REASON_AR: Record<string, string> = {
  earn: "نقاط من طلب",
  redeem: "استخدام نقاط في طلب",
  referral_referrer: "مكافأة دعوة صديق",
  referral_welcome: "هدية الانضمام عبر دعوة",
  refund_earn: "إلغاء نقاط طلب مسترد",
  refund_redeem: "إرجاع نقاط طلب مسترد",
  adjust: "تعديل من المتجر",
};

/** Adds a ledger entry once (per order+reason+customer) and updates the cached balance (never below 0). */
export async function addPoints(env: Env, customerId: string, delta: number, reason: string, orderId: string | null = null, note: string | null = null): Promise<boolean> {
  if (!delta) return false;
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO points_ledger (id, customer_id, delta, reason, order_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(newId(), customerId, Math.trunc(delta), reason, orderId, note, Date.now())
    .run();
  if (!ins.meta.changes) return false;
  await env.DB.prepare("UPDATE customers SET points = max(0, points + ?) WHERE id = ?").bind(Math.trunc(delta), customerId).run();
  return true;
}

export const earnFor = (s: LoyaltySettings, paidHalalas: number) => (s.enabled ? Math.floor((paidHalalas / 100) * s.earnPerSar) : 0);

/** Points the customer can spend now (balance minus points held by their recent unpaid orders). */
export async function spendablePoints(env: Env, customerId: string): Promise<number> {
  const r = await env.DB.prepare(
    "SELECT c.points p, coalesce((SELECT sum(points_redeemed) FROM orders WHERE customer_id=c.id AND status='pending_payment' AND created_at > ?),0) held FROM customers c WHERE c.id=?",
  ).bind(Date.now() - 2 * 3600_000, customerId).first<{ p: number; held: number }>();
  return Math.max(0, (r?.p ?? 0) - (r?.held ?? 0));
}

/** How many points to apply to a cart total (halalas, after other discounts). */
export function pointsToApply(s: LoyaltySettings, spendable: number, payableHalalas: number) {
  if (!s.enabled) return { points: 0, discountHalalas: 0, reason: "disabled" as const };
  const capHalalas = Math.max(0, Math.min(Math.floor((payableHalalas * s.maxRedeemPercent) / 100), payableHalalas - 100));
  const points = Math.min(spendable, Math.floor(capHalalas / s.pointValueHalalas));
  if (points < s.minRedeem) return { points: 0, discountHalalas: 0, reason: "below_min" as const };
  return { points, discountHalalas: points * s.pointValueHalalas, reason: null };
}

/** Called once an order is paid. Idempotent. */
export async function loyaltyOnPaid(env: Env, orderId: string) {
  const s = await getLoyalty(env);
  const db = getDb(env.DB);
  const o = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return;
  // Redeemed points are always honoured, even if the program was switched off meanwhile.
  if (o.pointsRedeemed > 0) await addPoints(env, o.customerId, -o.pointsRedeemed, "redeem", o.id);
  if (!s.enabled) return;
  await addPoints(env, o.customerId, earnFor(s, o.totalHalalas), "earn", o.id);
  if (!s.referral.enabled) return;
  const cu = await db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get();
  if (!cu?.referredBy) return;
  const paid = await env.DB.prepare("SELECT count(*) n FROM orders WHERE customer_id=? AND status IN ('paid','processing','delivered')").bind(cu.id).first<{ n: number }>();
  if ((paid?.n ?? 0) !== 1) return; // first paid order only
  await addPoints(env, cu.referredBy, s.referral.referrerPoints, "referral_referrer", o.id, cu.name ?? null);
  await addPoints(env, cu.id, s.referral.refereePoints, "referral_welcome", o.id);
}

export async function loyaltyOnRefund(env: Env, orderId: string) {
  const rows = await env.DB.prepare("SELECT customer_id, delta, reason FROM points_ledger WHERE order_id=? AND reason IN ('earn','redeem')").bind(orderId).all<{ customer_id: string; delta: number; reason: string }>();
  for (const r of rows.results) {
    await addPoints(env, r.customer_id, -r.delta, r.reason === "earn" ? "refund_earn" : "refund_redeem", orderId);
  }
}

/** Customer id for a referral code from the `yk_ref` cookie (ignored for self-referral). */
export async function referrerFromCookie(env: Env, cookieHeader: string | undefined | null): Promise<string | null> {
  const m = (cookieHeader ?? "").match(/(?:^|;\s*)yk_ref=([A-Za-z0-9]{4,16})/);
  if (!m) return null;
  const r = await getDb(env.DB).select({ id: schema.customers.id }).from(schema.customers).where(eq(schema.customers.referralCode, m[1]!.toUpperCase())).get();
  return r?.id ?? null;
}
