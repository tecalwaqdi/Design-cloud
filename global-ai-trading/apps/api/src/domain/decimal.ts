import Decimal from 'decimal.js';
Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_EVEN });
export { Decimal };
export type Num = Decimal.Value | { toString(): string };
export const D = (v: Num | null | undefined): Decimal => new Decimal(v === null || v === undefined ? 0 : (v.toString() as string));
export const ZERO = new Decimal(0);
export const round = (v: Decimal, dp = 8) => v.toDecimalPlaces(dp);
export const isMultipleOf = (v: Num, step: Num) => D(v).mod(D(step)).isZero();
