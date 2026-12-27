import { Injectable } from '@nestjs/common';
import { Account, Instrument, OrderSide } from '@prisma/client';
import { Books, unitOf } from '../accounting/books.service.js';
import { AppError } from '../core/errors.js';
import { Db, Tx } from '../core/prisma.service.js';
import { simFee, FeeModel } from '../brokers/adapters/sim.adapter.js';
import { periodStart } from '../domain/calendar.js';
import { D, Decimal, ZERO } from '../domain/decimal.js';
import { OPEN } from '../domain/order-state.js';
import { evaluateRisk } from '../domain/risk.js';
import { Fx } from '../markets/fx.service.js';
import type { QuoteInfo } from '../markets/market-data.service.js';

@Injectable()
export class Risk {
  constructor(private db: Db, private fx: Fx, private books: Books) {}

  /** Reads everything inside the caller's transaction, which holds the account lock, so concurrent orders see each other. */
  async check(tx: Tx, a: Account, i: Instrument, o: { side: OrderSide; qty: Decimal; price: Decimal; quote: QuoteInfo; reduceOnly: boolean; excludeOrderId?: string }) {
    const limits = await tx.riskLimits.findUnique({ where: { accountId: a.id } });
    if (!limits) throw new AppError('NO_RISK_LIMITS', 409);
    const now = new Date();
    const fx = (await this.fx.forTrading(i.currency, a.baseCurrency, a.env)).rate;
    const v = await this.books.valuation(a.id, tx);
    const equity = D(v.equity);
    const native = o.qty.mul(o.price).mul(unitOf(i)), fee = simFee(native, a.feeModel as FeeModel);
    const res = await tx.riskReservation.findMany({ where: { accountId: a.id, orderId: o.excludeOrderId ? { not: o.excludeOrderId } : undefined } });
    const buys = res.filter((r) => r.side === 'BUY');
    const insCur = new Map((await tx.instrument.findMany({ where: { id: { in: buys.map((b) => b.instrumentId) } }, select: { id: true, currency: true } })).map((x) => [x.id, x.currency]));
    const sum = (l: { amount: any }[]) => l.reduce((x, r) => x.plus(D(r.amount)), ZERO);
    const pos = v.positions.find((p) => p.instrumentId === i.id);
    const cash = await tx.cashBalance.findUnique({ where: { accountId_currency: { accountId: a.id, currency: i.currency } } });
    const notSelf = o.excludeOrderId ? { id: { not: o.excludeOrderId } } : {};
    const result = evaluateRisk({
      side: o.side, instrumentId: i.id, qty: o.qty, valueBase: native.mul(fx), costNative: native.plus(fee), spreadBps: o.quote.spreadBps, positionQty: D(pos?.qty), positionValueBase: D(pos?.valueBase), grossExposureBase: D(v.exposureBase), equityBase: equity, cashNativeSettled: D(cash?.settled),
      reserved: { buysBase: sum(buys), buysNative: sum(buys.filter((b) => insCur.get(b.instrumentId) === i.currency)).div(fx), instrumentBuysBase: sum(buys.filter((b) => b.instrumentId === i.id)), sellQty: res.filter((r) => r.side === 'SELL' && r.instrumentId === i.id).reduce((x, r) => x.plus(D(r.qty)), ZERO) },
      openOrders: await tx.order.count({ where: { accountId: a.id, status: { in: OPEN }, protective: false, ...notSelf } }),
      ordersToday: await tx.order.count({ where: { accountId: a.id, createdAt: { gte: periodStart(now, limits.resetTimezone, 'DAY') }, status: { notIn: ['BLOCKED', 'DRAFT'] }, protective: false, ...notSelf } }),
      loss: await this.books.losses(a.id, limits.resetTimezone, equity, now, tx), reduceOnly: o.reduceOnly, now,
    }, limits);
    return { result, amountBase: native.plus(fee).mul(fx), native, fee, fx, currency: a.baseCurrency };
  }
}
