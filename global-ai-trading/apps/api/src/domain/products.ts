import { z } from 'zod';
import { D, Decimal } from './decimal.js';

/**
 * Pricing, settlement and risk facts of every product that is not a plain share (section 08).
 * None of these products can be traded yet. The rules are here, tested, so that a product is opened by
 * adding a broker that supports it, not by treating it as a share.
 */
const day = z.string().regex(/^\d{4}-\d\d-\d\d$/);
export const SPEC = {
  BOND: z.object({ couponPct: z.number().min(0).max(100), frequency: z.union([z.literal(1), z.literal(2), z.literal(4)]), maturity: day, dayCount: z.enum(['ACT/ACT', '30/360']), quote: z.literal('PERCENT_OF_PAR_CLEAN') }),
  FX: z.object({ base: z.string().length(3), quote: z.string().length(3), settlement: z.enum(['T+1', 'T+2']), session: z.string() }),
  OPTION: z.object({ underlying: z.string(), right: z.enum(['CALL', 'PUT']), strike: z.number().positive(), expiry: day, style: z.enum(['AMERICAN', 'EUROPEAN']), settlement: z.enum(['PHYSICAL', 'CASH']) }),
  FUTURE: z.object({ expiry: day, settlement: z.enum(['CASH', 'PHYSICAL']), marginRequired: z.literal(true) }),
};
export type ProductType = keyof typeof SPEC;
export const isDerived = (t: string): t is ProductType => t in SPEC;
interface P { type: string; spec: unknown; multiplier: Decimal.Value; priceUnit: Decimal.Value }

const utc = (d: string) => Date.parse(`${d}T00:00:00Z`), DAY = 86400_000;
/** Moves a date by whole months and keeps the last day when the month is shorter. */
export function addMonths(d: string, n: number) {
  const [y, m, x] = d.split('-').map(Number), first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(x, last))).toISOString().slice(0, 10);
}
/** Interest the buyer owes the seller on top of the quoted (clean) price, per 100 of par. */
export function accrued(spec: z.infer<(typeof SPEC)['BOND']>, settle: string): Decimal {
  const step = 12 / spec.frequency;
  if (utc(settle) >= utc(spec.maturity)) return D(0);
  let k = 1;
  while (utc(addMonths(spec.maturity, -step * k)) > utc(settle)) k++;
  const from = addMonths(spec.maturity, -step * k), to = addMonths(spec.maturity, -step * (k - 1)), coupon = D(spec.couponPct).div(spec.frequency);
  if (spec.dayCount === '30/360') {
    const [a, b] = [from, settle].map((x) => x.split('-').map(Number)), d1 = Math.min(a[2], 30), d2 = d1 === 30 ? Math.min(b[2], 30) : b[2];
    return D(spec.couponPct).mul((b[0] - a[0]) * 360 + (b[1] - a[1]) * 30 + (d2 - d1)).div(360);
  }
  return coupon.mul((utc(settle) - utc(from)) / DAY).div((utc(to) - utc(from)) / DAY);
}
export interface Terms { notional: string; cashNow: string | null; accrued: string | null; maxLoss: string | null; settlement: string; lastDay: string | null; risks: string[] }
/** What one long position costs and what it can lose. A null maximum loss means that it has no limit. */
export function terms(i: P, qty: Decimal.Value, price: Decimal.Value, today: string): Terms {
  if (!isDerived(i.type)) throw new Error('not a derived product');
  const s: any = SPEC[i.type].parse(i.spec), flat = D(qty).mul(D(price)).mul(D(i.multiplier)).mul(D(i.priceUnit)), f = (x: Decimal) => x.toFixed(2);
  if (i.type === 'BOND') {
    const a = D(qty).mul(accrued(s, today)).div(100);
    return { notional: f(flat), cashNow: f(flat.plus(a)), accrued: f(a), maxLoss: f(flat.plus(a)), settlement: 'T+1', lastDay: s.maturity, risks: ['RATE', 'CREDIT', 'LIQUIDITY'] };
  }
  if (i.type === 'FX') return { notional: f(flat), cashNow: f(flat), accrued: null, maxLoss: f(flat), settlement: s.settlement, lastDay: null, risks: ['CURRENCY', 'WEEKEND_GAP'] };
  // Exposure is the value of the underlying, the premium is what a buyer can lose.
  if (i.type === 'OPTION') return { notional: f(D(qty).mul(s.strike).mul(D(i.multiplier))), cashNow: f(flat), accrued: null, maxLoss: f(flat), settlement: 'T+1', lastDay: s.expiry, risks: ['TIME_DECAY', 'TOTAL_LOSS_AT_EXPIRY', ...(s.settlement === 'PHYSICAL' ? ['ASSIGNMENT'] : [])] };
  return { notional: f(flat), cashNow: null, accrued: null, maxLoss: null, settlement: 'DAILY_MARK', lastDay: s.expiry, risks: ['LEVERAGE', 'MARGIN_CALL', 'LOSS_ABOVE_DEPOSIT'] };
}
/** Reasons that stop an order in this product, besides the general ones. */
export function productProblems(i: P, side: 'BUY' | 'SELL', holds: boolean, today: string): string[] {
  if (!isDerived(i.type)) return [];
  const r = SPEC[i.type].safeParse(i.spec);
  if (!r.success) return ['PRODUCT_SPEC_INVALID'];
  const s: any = r.data, last = s.expiry ?? s.maturity, out: string[] = [];
  if (last && utc(last) <= utc(today)) out.push('PRODUCT_EXPIRED');
  if (s.marginRequired) out.push('PRODUCT_NEEDS_MARGIN');
  if (i.type === 'OPTION' && side === 'SELL' && !holds) out.push('UNCOVERED_OPTION');
  return out;
}
