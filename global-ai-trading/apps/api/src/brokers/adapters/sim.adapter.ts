import { Db } from '../../core/prisma.service.js';
import { D, Decimal } from '../../domain/decimal.js';
import { simPrice } from '../../domain/sim-price.js';
import { randomUUID } from 'node:crypto';
import { BrokerAdapter, BrokerOrder, BrokerRejected, BrokerUncertain, Capabilities, PlaceRequest } from '../adapter.js';

/** Fault injection for drills and tests: one-shot counters except latency and fee model. */
export interface SimFaults { rejectNext?: number; timeoutAfterSend?: number; timeoutBeforeSend?: number; down?: boolean; partialPct?: number; duplicateReports?: boolean; holdFills?: boolean; authExpired?: boolean }
export interface FeeModel { perOrder?: number; pct?: number; min?: number }

export function simFee(notional: Decimal, f: FeeModel) {
  return Decimal.max(D(f.min ?? 0), notional.mul(D(f.pct ?? 0)).div(100).plus(D(f.perOrder ?? 0))).toDecimalPlaces(4);
}
/**
 * Local exchange simulator. It keeps its own books in its own tables, exactly like an outside broker,
 * so reconciliation compares two independent records. It has no network code at all.
 */
export class SimAdapter implements BrokerAdapter {
  readonly key = 'SIM';
  constructor(private db: Db, private accountId?: string, private fees: FeeModel = {}) {}

  async capabilities(): Promise<Capabilities> {
    return { read: true, trade: true, cancel: true, nativeReplace: false, streaming: false, orderTypes: ['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT'], tifs: ['DAY', 'GTC', 'IOC', 'FOK'], instrumentTypes: ['STOCK', 'ETF'], mics: '*', brokerHeldProtection: true, fractional: false, notes: ['بيانات تعليمية وأموال افتراضية فقط'] };
  }
  private async faults(ext: string): Promise<SimFaults> {
    const f = ((await this.db.simAccount.findUnique({ where: { id: ext } }))?.faults ?? {}) as SimFaults;
    if (f.down) throw new BrokerUncertain('simulated broker outage');
    return f;
  }
  private async consume(ext: string, k: 'rejectNext' | 'timeoutAfterSend' | 'timeoutBeforeSend') {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "SimAccount" WHERE id = ${ext} FOR UPDATE`;
      const f = ((await tx.simAccount.findUnique({ where: { id: ext } }))?.faults ?? {}) as SimFaults;
      if (!f[k]) return false;
      await tx.simAccount.update({ where: { id: ext }, data: { faults: { ...f, [k]: f[k]! - 1 } } });
      return true;
    });
  }
  async test() {
    const t = Date.now();
    if (this.accountId) await this.faults(this.accountId);
    return { ok: true, detail: 'المحاكي المحلي يعمل دون اتصال خارجي', latencyMs: Date.now() - t };
  }
  async accounts() {
    const rows = await this.db.simAccount.findMany(this.accountId ? { where: { id: this.accountId } } : undefined);
    return rows.map((a) => ({ externalId: a.id, name: `SIM ${a.id.slice(-6)}`, currency: a.currency, env: 'SIMULATION' as const, tradingBlocked: false }));
  }
  async balances(ext: string) {
    await this.faults(ext);
    const a = await this.db.simAccount.findUniqueOrThrow({ where: { id: ext } });
    return Object.entries(a.cash as Record<string, string>).map(([currency, total]) => ({ currency, total, settled: total }));
  }
  async positions(ext: string) {
    await this.faults(ext);
    const rows = await this.db.simPosition.findMany({ where: { simAccountId: ext, qty: { not: 0 } } });
    const ins = new Map((await this.db.instrument.findMany({ where: { id: { in: rows.map((r) => r.instrumentId) } } })).map((i) => [i.id, i]));
    return rows.map((r) => ({ symbol: ins.get(r.instrumentId)!.symbol, mic: ins.get(r.instrumentId)!.mic, externalInstrumentId: r.instrumentId, currency: ins.get(r.instrumentId)!.currency, qty: r.qty.toString() }));
  }
  private map(o: { id: string; clientOrderId: string; status: string; filledQty: any; reason: string | null }): BrokerOrder {
    const status = o.status === 'OPEN' ? (D(o.filledQty).gt(0) ? 'PARTIALLY_FILLED' : 'ACCEPTED') : (o.status as BrokerOrder['status']);
    return { brokerOrderId: o.id, clientOrderId: o.clientOrderId, status, filledQty: o.filledQty.toString(), reason: o.reason ?? undefined };
  }
  async openOrders(ext: string) {
    await this.faults(ext);
    return (await this.db.simOrder.findMany({ where: { simAccountId: ext, status: 'OPEN' } })).map((o) => this.map(o));
  }
  async orderByClientId(ext: string, clientOrderId: string) {
    await this.faults(ext);
    await this.match(ext);
    const o = await this.db.simOrder.findUnique({ where: { simAccountId_clientOrderId: { simAccountId: ext, clientOrderId } } });
    return o ? this.map(o) : null;
  }
  async executions(ext: string, since: Date) {
    const f = await this.faults(ext);
    await this.match(ext);
    const rows = (await this.db.simFill.findMany({ where: { at: { gte: since }, simOrder: { simAccountId: ext } }, include: { simOrder: true }, orderBy: { at: 'asc' } }))
      .map((x) => ({ execId: x.id, brokerOrderId: x.simOrderId, clientOrderId: x.simOrder.clientOrderId, qty: x.qty.toString(), price: x.price.toString(), commission: x.commission.toString(), at: x.at }));
    return f.duplicateReports ? [...rows, ...rows] : rows;
  }
  async place(ext: string, r: PlaceRequest): Promise<BrokerOrder> {
    await this.faults(ext);
    if (await this.consume(ext, 'timeoutBeforeSend')) throw new BrokerUncertain('simulated: connection lost before the broker received the order');
    if (await this.consume(ext, 'rejectNext')) throw new BrokerRejected('simulated broker rejection');
    const dup = await this.db.simOrder.findUnique({ where: { simAccountId_clientOrderId: { simAccountId: ext, clientOrderId: r.clientOrderId } } });
    if (dup) throw new BrokerUncertain('client order id already used');
    const o = await this.db.simOrder.create({ data: { simAccountId: ext, clientOrderId: r.clientOrderId, instrumentId: r.externalInstrumentId, side: r.side, type: r.type, tif: r.tif, qty: r.qty, limitPrice: r.limitPrice, stopPrice: r.stopPrice } });
    await this.match(ext);
    if (await this.consume(ext, 'timeoutAfterSend')) throw new BrokerUncertain('simulated: connection lost after the broker received the order');
    return this.map(await this.db.simOrder.findUniqueOrThrow({ where: { id: o.id } }));
  }
  async cancel(ext: string, id: string) {
    await this.faults(ext);
    const r = await this.db.simOrder.updateMany({ where: { id, simAccountId: ext, status: 'OPEN' }, data: { status: 'CANCELED' } });
    if (!r.count) throw new BrokerRejected('order is no longer open', 'NOT_CANCELABLE');
  }
  async search() { return []; }

  /** Matches open orders against the current educational price. Serialised per account. */
  async match(ext: string, now = Date.now()) {
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "SimAccount" WHERE id = ${ext} FOR UPDATE`;
      const acc = await tx.simAccount.findUniqueOrThrow({ where: { id: ext } });
      const f = acc.faults as SimFaults;
      if (f.holdFills) return;
      const cash = { ...(acc.cash as Record<string, string>) };
      const open = await tx.simOrder.findMany({ where: { simAccountId: ext, status: 'OPEN' }, orderBy: { createdAt: 'asc' } });
      if (!open.length) return;
      const ins = new Map((await tx.instrument.findMany({ where: { id: { in: open.map((o) => o.instrumentId) } } })).map((i) => [i.id, i]));
      for (const o of open) {
        const i = ins.get(o.instrumentId)!;
        const mid = D(simPrice(`${i.mic}:${i.symbol}`, i.simBase ?? 100, now).toFixed(8));
        const half = mid.mul(D(2)).div(10_000); // 4 bps spread
        const tick = D(i.tickSize);
        const px = (o.side === 'BUY' ? mid.plus(half) : mid.minus(half)).div(tick).toDecimalPlaces(0, o.side === 'BUY' ? Decimal.ROUND_UP : Decimal.ROUND_DOWN).mul(tick);
        const buy = o.side === 'BUY';
        const stopHit = !o.stopPrice || (buy ? px.gte(D(o.stopPrice)) : px.lte(D(o.stopPrice)));
        const limitOk = !o.limitPrice || (buy ? px.lte(D(o.limitPrice)) : px.gte(D(o.limitPrice)));
        if (!stopHit || !limitOk) {
          if (o.tif === 'IOC' || o.tif === 'FOK') await tx.simOrder.update({ where: { id: o.id }, data: { status: 'CANCELED', reason: 'not marketable' } });
          else if (o.tif === 'DAY' && now - o.createdAt.getTime() > 86400_000) await tx.simOrder.update({ where: { id: o.id }, data: { status: 'EXPIRED' } });
          continue;
        }
        const left = D(o.qty).minus(D(o.filledQty));
        // A partial fill configuration splits each remaining quantity once per matching round.
        let q = left;
        if (f.partialPct && D(o.filledQty).isZero() && o.tif !== 'FOK') q = Decimal.max(D(i.minQty), left.mul(f.partialPct).div(100).div(D(i.lotSize)).floor().mul(D(i.lotSize)));
        const unit = D(i.multiplier).mul(D(i.priceUnit));
        const notional = q.mul(px).mul(unit);
        const fee = simFee(notional, D(o.filledQty).isZero() ? this.fees : { ...this.fees, perOrder: 0, min: 0 });
        const have = D(cash[i.currency] ?? 0);
        const pos = await tx.simPosition.findUnique({ where: { simAccountId_instrumentId: { simAccountId: ext, instrumentId: i.id } } });
        if (buy ? have.lt(notional.plus(fee)) : D(pos?.qty).lt(q)) {
          await tx.simOrder.update({ where: { id: o.id }, data: { status: 'REJECTED', reason: buy ? 'insufficient simulated cash' : 'insufficient simulated shares' } });
          continue;
        }
        cash[i.currency] = (buy ? have.minus(notional).minus(fee) : have.plus(notional).minus(fee)).toString();
        const filled = D(o.filledQty).plus(q);
        const done = filled.gte(D(o.qty));
        await tx.simFill.create({ data: { id: randomUUID(), simOrderId: o.id, qty: q.toString(), price: px.toString(), commission: fee.toString() } });
        await tx.simOrder.update({ where: { id: o.id }, data: { filledQty: filled.toString(), status: done ? 'FILLED' : o.tif === 'IOC' ? 'CANCELED' : 'OPEN' } });
        const dq = (buy ? q : q.neg()).toString();
        await tx.simPosition.upsert({ where: { simAccountId_instrumentId: { simAccountId: ext, instrumentId: i.id } }, create: { simAccountId: ext, instrumentId: i.id, qty: dq }, update: { qty: { increment: dq } } });
      }
      await tx.simAccount.update({ where: { id: ext }, data: { cash } });
    });
  }
}
