import { eq, inArray } from "drizzle-orm";
import type { Env } from "../env";
import { getDb, schema } from "./db";

/**
 * Automatic offers (no code needed):
 *  - sale: X% (or X SAR per unit) off eligible products — a time-boxed sale.
 *  - qty:  buy at least N eligible units → X% (or X SAR once) off those lines.
 *  - cart: cart total of eligible lines ≥ amount → X% (or X SAR) off.
 * Only the single best offer applies to a cart. An offer can refuse to stack with coupons.
 */
export type Offer = typeof schema.offers.$inferSelect;
export type OfferLine = { productId: string; qty: number; totalHalalas: number };

export const OFFER_KIND_AR: Record<Offer["kind"], string> = { sale: "تخفيض على منتجات", qty: "خصم عند شراء كمية", cart: "خصم عند حد أدنى للسلة" };

export function isLive(o: Offer, now = Date.now()) {
  return o.isActive && (!o.startsAt || o.startsAt <= now) && (!o.endsAt || o.endsAt > now);
}

export async function liveOffers(env: Env): Promise<Offer[]> {
  const rows = await getDb(env.DB).select().from(schema.offers).where(eq(schema.offers.isActive, true));
  return rows.filter((o) => isLive(o));
}

/** product id → category ids, for scope checks. */
export async function categoryMap(env: Env, productIds: string[]): Promise<Map<string, Set<string>>> {
  const m = new Map<string, Set<string>>();
  if (!productIds.length) return m;
  const rows = await getDb(env.DB).select().from(schema.productCategories).where(inArray(schema.productCategories.productId, productIds));
  for (const r of rows) {
    if (!m.has(r.productId)) m.set(r.productId, new Set());
    m.get(r.productId)!.add(r.categoryId);
  }
  return m;
}

export function inScope(o: Pick<Offer, "productIds" | "categoryIds">, productId: string, cats: Map<string, Set<string>>) {
  if (!o.productIds.length && !o.categoryIds.length) return true;
  if (o.productIds.includes(productId)) return true;
  const pc = cats.get(productId);
  return !!pc && o.categoryIds.some((c) => pc.has(c));
}

/** Discount (halalas) this offer gives the cart, or 0 when its condition is not met. */
export function offerDiscount(o: Offer, lines: OfferLine[], cats: Map<string, Set<string>>): number {
  const el = lines.filter((l) => inScope(o, l.productId, cats));
  const base = el.reduce((s, l) => s + l.totalHalalas, 0);
  const units = el.reduce((s, l) => s + l.qty, 0);
  if (!base) return 0;
  let d = 0;
  if (o.kind === "sale") {
    d = o.discountType === "percent" ? Math.round((base * o.value) / 100) : el.reduce((s, l) => s + Math.min(o.value * l.qty, l.totalHalalas), 0);
  } else if (o.kind === "qty") {
    if (units < (o.minQty ?? 2)) return 0;
    d = o.discountType === "percent" ? Math.round((base * o.value) / 100) : o.value;
  } else {
    if (base < (o.minSubtotalHalalas ?? 0)) return 0;
    d = o.discountType === "percent" ? Math.round((base * o.value) / 100) : o.value;
  }
  if (o.maxDiscountHalalas != null) d = Math.min(d, o.maxDiscountHalalas);
  return Math.max(0, Math.min(d, base));
}

export function bestOffer(offers: Offer[], lines: OfferLine[], cats: Map<string, Set<string>>): { offer: Offer; discountHalalas: number } | null {
  let best: { offer: Offer; discountHalalas: number } | null = null;
  for (const o of offers) {
    const d = offerDiscount(o, lines, cats);
    if (d > 0 && (!best || d > best.discountHalalas)) best = { offer: o, discountHalalas: d };
  }
  return best;
}

/** Short label shown on product cards / pages for products covered by a live offer. */
export function offerLabel(o: Offer): string {
  if (o.badge.trim()) return o.badge.trim();
  const v = o.discountType === "percent" ? `${o.value}%` : `${o.value / 100} ر.س`;
  if (o.kind === "sale") return `خصم ${v}`;
  if (o.kind === "qty") return `اشترِ ${o.minQty ?? 2} ووفّر ${v}`;
  return `خصم ${v} للطلبات فوق ${(o.minSubtotalHalalas ?? 0) / 100} ر.س`;
}

/** Adds `offer` (label) to product cards covered by a live offer. */
export async function withOfferBadges<T extends { id: string }>(env: Env, items: T[]): Promise<(T & { offer?: string })[]> {
  if (!items.length) return items;
  // Public badges only: group-only offers stay private to their members.
  const offers = (await liveOffers(env)).filter((o) => !o.groupIds.length && (o.kind !== "cart" || o.productIds.length || o.categoryIds.length));
  if (!offers.length) return items;
  const cats = await categoryMap(env, items.map((i) => i.id));
  return items.map((i) => {
    const o = offers.find((x) => inScope(x, i.id, cats));
    return o ? { ...i, offer: offerLabel(o) } : i;
  });
}

export async function offersForCart(env: Env, lines: OfferLine[], groupId: string | null = null) {
  const offers = (await liveOffers(env)).filter((o) => !o.groupIds.length || (groupId != null && o.groupIds.includes(groupId)));
  if (!offers.length || !lines.length) return null;
  return bestOffer(offers, lines, await categoryMap(env, lines.map((l) => l.productId)));
}

