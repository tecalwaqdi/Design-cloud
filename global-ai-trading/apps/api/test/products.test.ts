import { describe, expect, it } from 'vitest';
import { accrued, addMonths, productProblems, SPEC, terms } from '../src/domain/products.js';
import { INSTRUMENTS } from '../src/settings/seed-data.js';

const T = '2026-12-28';
const bond = { type: 'BOND', multiplier: 1, priceUnit: 0.01, spec: { couponPct: 4.25, frequency: 2, maturity: '2036-11-15', dayCount: 'ACT/ACT', quote: 'PERCENT_OF_PAR_CLEAN' } };
const opt = { type: 'OPTION', multiplier: 100, priceUnit: 1, spec: { underlying: 'AAPL', right: 'CALL', strike: 250, expiry: '2027-06-18', style: 'AMERICAN', settlement: 'PHYSICAL' } };
const fut = { type: 'FUTURE', multiplier: 50, priceUnit: 1, spec: { expiry: '2027-03-19', settlement: 'CASH', marginRequired: true } };
const fx = { type: 'FX', multiplier: 1, priceUnit: 1, spec: { base: 'EUR', quote: 'USD', settlement: 'T+2', session: '24x5' } };

describe('products other than shares (08)', () => {
  it('bonds: percent of par, accrued interest, maturity', () => {
    // 43 of 181 days of a 2.125 coupon
    expect(accrued(bond.spec as any, T).toFixed(6)).toBe((2.125 * 43 / 181).toFixed(6));
    expect(accrued(bond.spec as any, '2027-05-15').toNumber()).toBe(0);
    expect(accrued({ ...bond.spec, dayCount: '30/360' } as any, '2027-02-15').toFixed(6)).toBe((4.25 / 4).toFixed(6));
    const t = terms(bond, 10_000, 98.5, T);
    expect([t.notional, t.accrued, t.cashNow]).toEqual(['9850.00', '50.48', '9900.48']);
    expect(productProblems(bond, 'BUY', false, '2036-11-15')).toEqual(['PRODUCT_EXPIRED']);
  });
  it('coupon dates keep the end of the month', () => { expect(addMonths('2028-08-31', -6)).toBe('2028-02-29'); expect(addMonths('2027-01-15', -2)).toBe('2026-11-15'); });
  it('options: multiplier, premium at risk, no uncovered sale', () => {
    const t = terms(opt, 2, 12.5, T);
    expect([t.cashNow, t.maxLoss, t.notional]).toEqual(['2500.00', '2500.00', '50000.00']);
    expect(productProblems(opt, 'SELL', false, T)).toEqual(['UNCOVERED_OPTION']);
    expect(productProblems(opt, 'SELL', true, T)).toEqual([]);
  });
  it('futures: loss has no limit and margin stops the order', () => {
    const t = terms(fut, 1, 5000, T);
    expect(t.notional).toBe('250000.00'); expect(t.maxLoss).toBeNull(); expect(t.cashNow).toBeNull();
    expect(productProblems(fut, 'BUY', false, T)).toEqual(['PRODUCT_NEEDS_MARGIN']);
  });
  it('currencies settle on their own date', () => { expect(terms(fx, 1000, 1.08, T)).toMatchObject({ notional: '1080.00', settlement: 'T+2' }); });
  it('a wrong description stops the product', () => { expect(productProblems({ ...opt, spec: { strike: -1 } }, 'BUY', false, T)).toEqual(['PRODUCT_SPEC_INVALID']); });
  it('every built-in product of these kinds is described correctly and closed to trading', () => {
    const l = (INSTRUMENTS as any[]).filter((i) => i.type in SPEC);
    expect(l.length).toBeGreaterThan(3);
    for (const i of l) { expect((SPEC as any)[i.type].safeParse(i.spec).success, i.symbol).toBe(true); expect(i.tradable).toBe(false); expect(i.blockReason).toBeTruthy(); }
  });
});
