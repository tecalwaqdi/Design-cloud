import type { Lang } from "../types";
import type { Coupon, Product, ShipMethod, ShopCountry } from "./types";

/** Rounds to the country's minor unit (2 or 3 decimals). */
export const round = (n: number, d = 2) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;

/**
 * Official currency signs. SAR (U+20C1) and AED (U+20C3) are the new central-bank
 * symbols, drawn by the "MtxCurrency" web font; the rest use their usual abbreviations.
 */
const SIGNS: Record<string, { ar: string; en: string }> = {
  SAR: { ar: "\u20C1", en: "\u20C1" },
  AED: { ar: "\u20C3", en: "\u20C3" },
  KWD: { ar: "د.ك", en: "KD" },
  QAR: { ar: "ر.ق", en: "QR" },
  BHD: { ar: "د.ب", en: "BD" },
  OMR: { ar: "ر.ع", en: "OMR" },
  GBP: { ar: "£", en: "£" },
  EUR: { ar: "€", en: "€" },
  USD: { ar: "$", en: "$" },
};

export const currencySign = (c: Pick<ShopCountry, "symbol"> & { currency?: string }, lang: Lang) =>
  (c.currency && SIGNS[c.currency]?.[lang]) || c.symbol[lang] || c.symbol.en;

export function money(n: number, c: Pick<ShopCountry, "symbol" | "decimals"> & { currency?: string }, lang: Lang) {
  const d = c.decimals ?? 2;
  const s = new Intl.NumberFormat(lang === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : d,
    maximumFractionDigits: d,
  }).format(n);
  const sym = currencySign(c, lang);
  // the sign sits to the left of the amount in both languages (SAMA guidance)
  return lang === "ar" ? `${s}\u00a0${sym}` : `${sym}\u00a0${s}`;
}

export const priceIn = (p: Product, country: string) => {
  const x = p.prices[country];
  return x && x.enabled && x.price > 0 ? x : null;
};

export const inStock = (p: Product, country: string, qty = 1) => {
  const x = priceIn(p, country);
  return !!x && (x.stock < 0 || x.stock >= qty);
};

export function couponDiscount(coupon: Coupon | undefined, subtotal: number, country: string, today = new Date().toISOString().slice(0, 10)) {
  if (!coupon || !coupon.enabled) return { ok: false as const, reason: "invalid" as const };
  if (coupon.expiresAt && coupon.expiresAt < today) return { ok: false as const, reason: "expired" as const };
  if (coupon.maxUses > 0 && coupon.used >= coupon.maxUses) return { ok: false as const, reason: "used" as const };
  if (coupon.countries.length && !coupon.countries.includes(country)) return { ok: false as const, reason: "country" as const };
  if (subtotal < coupon.minSubtotal) return { ok: false as const, reason: "min" as const };
  const amount = coupon.type === "percent" ? (subtotal * Math.min(coupon.value, 100)) / 100 : Math.min(coupon.value, subtotal);
  return { ok: true as const, amount };
}

export interface ShipChoice {
  method?: string;
  zone?: string;
  /** Total cart weight in kg. */
  weight?: number;
}

/** The delivery methods a country offers right now (falls back to its flat fee). */
export function shipMethods(c: ShopCountry): ShipMethod[] {
  const list = (c.shipping?.methods ?? []).filter((m) => m.enabled);
  return list.length
    ? list
    : [{ id: "std", name: { ar: "توصيل عادي", en: "Standard delivery" }, days: c.deliveryDays, fee: c.shippingFee, freeOver: c.freeShippingOver, enabled: true, pickup: false, address: { ar: "", en: "" } }];
}

/** Works out the delivery fee for a cart, method, zone and weight. Free-delivery thresholds cover the base fee only. */
export function shippingFor(c: ShopCountry, after: number, ch: ShipChoice = {}) {
  const methods = shipMethods(c);
  const m = methods.find((x) => x.id === ch.method) ?? methods[0];
  const zones = c.shipping?.zones ?? [];
  const z = m.pickup ? undefined : (zones.find((x) => x.id === ch.zone) ?? zones[0]);
  const base = m.freeOver > 0 && after >= m.freeOver ? 0 : m.fee;
  const zoneExtra = z?.extra ?? 0;
  const heavy = !m.pickup && (c.shipping?.heavyOverKg ?? 0) > 0 && (ch.weight ?? 0) > c.shipping.heavyOverKg ? c.shipping.heavyFee : 0;
  return { method: m, zone: z, base, zoneExtra, heavy, fee: base + zoneExtra + heavy };
}

/** Totals for a cart. Prices are VAT-inclusive; the VAT share is reported for the invoice. */
export function totals(c: ShopCountry, subtotal: number, discount: number, ch: ShipChoice = {}) {
  const d = c.decimals ?? 2;
  const after = Math.max(0, subtotal - discount);
  const ship = shippingFor(c, after, ch);
  const shipping = subtotal === 0 ? 0 : ship.fee;
  const total = round(after + shipping, d);
  const vat = c.vat > 0 ? round(total - total / (1 + c.vat / 100), d) : 0;
  return { subtotal: round(subtotal, d), discount: round(discount, d), shipping: round(shipping, d), vat, total, ship };
}
