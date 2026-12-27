import { D, Decimal } from './decimal.js';
import { localTime } from './calendar.js';

export interface RiskInput {
  side: 'BUY' | 'SELL';
  instrumentId: string;
  qty: Decimal;
  valueBase: Decimal; // notional in account base currency
  costNative: Decimal; // notional + fees in instrument currency
  spreadBps: number | null;
  positionQty: Decimal;
  positionValueBase: Decimal;
  grossExposureBase: Decimal;
  equityBase: Decimal;
  cashNativeSettled: Decimal;
  reserved: { buysBase: Decimal; buysNative: Decimal; instrumentBuysBase: Decimal; sellQty: Decimal };
  openOrders: number;
  ordersToday: number;
  loss: { day: Decimal; week: Decimal; month: Decimal; drawdownPct: Decimal };
  reduceOnly: boolean;
  now: Date;
}
export interface Limits {
  resetTimezone: string; capital: any; maxOrderValue: any; maxPositionValue: any; maxGrossExposure: any; maxConcentrationPct: any;
  maxOpenOrders: number; maxOrdersPerDay: number; maxDailyLoss: any; maxWeeklyLoss: any; maxMonthlyLoss: any; maxDrawdownPct: any;
  maxSpreadBps: number; allowInstruments: string[]; blockInstruments: string[]; tradeFrom: string | null; tradeTo: string | null;
  allowShort: boolean; allowMargin: boolean;
}
export interface RiskCheck { code: string; ok: boolean; actual?: string; limit?: string }
export interface RiskResult { ok: boolean; checks: RiskCheck[]; failed: string[] }

/** Pure risk evaluation. Every manual and automated order passes through here, and again at send time. */
export function evaluateRisk(i: RiskInput, l: Limits): RiskResult {
  const checks: RiskCheck[] = [];
  const max = (code: string, actual: Decimal, limit: any) => checks.push({ code, ok: actual.lte(D(limit)), actual: actual.toFixed(2), limit: D(limit).toFixed(2) });
  const flag = (code: string, ok: boolean, actual?: string, limit?: string) => checks.push({ code, ok, actual, limit });
  const increasing = i.side === 'BUY';

  flag('QTY_POSITIVE', i.qty.gt(0), i.qty.toString());

  if (increasing) {
    // These limits concern growing risk only. None of them can stand in the way of reducing a position.
    flag('NOT_BLOCKED_INSTRUMENT', !l.blockInstruments.includes(i.instrumentId));
    flag('ALLOWED_INSTRUMENT', !l.allowInstruments.length || l.allowInstruments.includes(i.instrumentId));
    max('MAX_ORDER_VALUE', i.valueBase, l.maxOrderValue);
    max('MAX_OPEN_ORDERS', D(i.openOrders + 1), l.maxOpenOrders);
    max('MAX_ORDERS_PER_DAY', D(i.ordersToday + 1), l.maxOrdersPerDay);
    if (l.tradeFrom && l.tradeTo) {
      const t = localTime(i.now, l.resetTimezone).time;
      const inside = l.tradeFrom <= l.tradeTo ? t >= l.tradeFrom && t < l.tradeTo : t >= l.tradeFrom || t < l.tradeTo;
      flag('TRADING_WINDOW', inside, t, `${l.tradeFrom}-${l.tradeTo}`);
    }
    if (i.spreadBps !== null) max('MAX_SPREAD_BPS', D(i.spreadBps), l.maxSpreadBps);
    flag('REDUCE_ONLY', !i.reduceOnly);
    const pos = i.positionValueBase.plus(i.reserved.instrumentBuysBase).plus(i.valueBase);
    const gross = i.grossExposureBase.plus(i.reserved.buysBase).plus(i.valueBase);
    max('MAX_POSITION_VALUE', pos, l.maxPositionValue);
    max('MAX_GROSS_EXPOSURE', gross, l.maxGrossExposure);
    max('MAX_CAPITAL', gross, l.capital);
    max('MAX_CONCENTRATION_PCT', i.equityBase.gt(0) ? pos.div(i.equityBase).mul(100) : D(100), l.maxConcentrationPct);
    const lossOk = (code: string, v: Decimal, lim: any) => checks.push({ code, ok: v.lt(D(lim)), actual: v.toFixed(2), limit: D(lim).toFixed(2) });
    lossOk('MAX_DAILY_LOSS', i.loss.day, l.maxDailyLoss);
    lossOk('MAX_WEEKLY_LOSS', i.loss.week, l.maxWeeklyLoss);
    lossOk('MAX_MONTHLY_LOSS', i.loss.month, l.maxMonthlyLoss);
    lossOk('MAX_DRAWDOWN_PCT', i.loss.drawdownPct, l.maxDrawdownPct);
    if (!l.allowMargin) {
      const avail = i.cashNativeSettled.minus(i.reserved.buysNative);
      checks.push({ code: 'SETTLED_CASH', ok: i.costNative.lte(avail), actual: i.costNative.toFixed(2), limit: avail.toFixed(2) });
    }
  } else if (!l.allowShort) {
    const avail = i.positionQty.minus(i.reserved.sellQty);
    checks.push({ code: 'NO_SHORT', ok: i.qty.lte(avail), actual: i.qty.toString(), limit: avail.toString() });
  }
  const failed = checks.filter((c) => !c.ok).map((c) => c.code);
  return { ok: !failed.length, checks, failed };
}
