import { Injectable } from '@nestjs/common';
import { Mandate, StrategyVersion, TradingEnv } from '@prisma/client';
import { Books, unitOf } from '../accounting/books.service.js';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { localTime, session } from '../domain/calendar.js';
import { D, Decimal } from '../domain/decimal.js';
import { autoAction, effectiveMode } from '../domain/modes.js';
import { OPEN } from '../domain/order-state.js';
import { TIMEFRAMES } from '../domain/sim-price.js';
import { Halts } from '../halt/halt.service.js';
import { Authz } from '../identity/authz.service.js';
import { MarketData, toCal } from '../markets/market-data.service.js';
import { Orders } from '../orders/orders.service.js';
import { randomUUID } from 'node:crypto';
import { Quant } from './quant.client.js';

const floorTo = (v: Decimal, step: any) => v.div(D(step)).floor().mul(D(step));

/** Turns approved rules into signals, and signals into orders through the same entrance that manual orders use. */
@Injectable()
export class StrategyRunner {
  constructor(private db: Db, private quant: Quant, private md: MarketData, private orders: Orders, private authz: Authz, private halts: Halts, private books: Books) {}

  async runAll(env?: TradingEnv) {
    let signals = 0;
    for (const m of await this.db.mandate.findMany({ where: { status: 'ACTIVE', env }, include: { strategyVersion: true } }))
      for (const id of m.instrumentIds) {
        try { if (await this.runOne(m, id)) signals++; }
        catch (e: any) { if (!(e instanceof AppError)) console.error('strategy run failed', m.id, e?.message); }
      }
    return signals;
  }

  async runOne(m: Mandate & { strategyVersion: StrategyVersion }, instrumentId: string) {
    const v = m.strategyVersion, rules = v.rules as any;
    if (v.status !== 'APPROVED' || v.contentHash !== m.contentHash) return null;
    const { account: a, instrument: i } = await this.orders.load(m.accountId, instrumentId);
    const h = await this.halts.state({ accountId: a.id, brokerId: m.brokerId, mic: i.mic, strategyId: v.strategyId });
    const mode = effectiveMode(await this.db.operatingMode.findMany(), a.id, i.mic, v.strategyId);
    const act = autoAction(mode);
    if (h.full || act === 'NONE') return null;
    const s = session(toCal(i.exchange));
    if (!(a.env === 'SIMULATION' && a.tradingHours === 'ALWAYS') && s.state !== 'OPEN') return null;
    const lt = localTime(new Date(), i.exchange.timezone), sch = rules.schedule ?? {};
    if ((sch.days?.length && !sch.days.includes(lt.weekday)) || (sch.fromTime && lt.time < sch.fromTime) || (sch.toTime && lt.time >= sch.toTime)) return null;

    const pos = await this.db.position.findUnique({ where: { accountId_instrumentId: { accountId: a.id, instrumentId } } });
    const inPosition = D(pos?.qty).gt(0);
    const pending = await this.db.order.findMany({ where: { accountId: a.id, instrumentId, status: { in: OPEN } } });
    if (pending.some((o) => !o.protective)) return null; // one decision at a time per instrument

    let side: 'BUY' | 'SELL' | null = null, barAt: Date, reason: unknown;
    const q = await this.md.quote(i.id, a.env);
    const gain = inPosition ? q.price.mul(unitOf(i)).minus(D(pos!.avgCost)).div(D(pos!.avgCost)).mul(100) : D(0);
    const p = rules.protection ?? {};
    const tfMs = TIMEFRAMES[rules.timeframe];
    // Software protection runs here and does not depend on the analysis service.
    if (inPosition && p.takeProfitPct && gain.gte(p.takeProfitPct)) [side, barAt, reason] = ['SELL', new Date(Math.floor(Date.now() / tfMs) * tfMs), { rule: 'TAKE_PROFIT', gainPct: gain.toFixed(2) }];
    else if (inPosition && p.stopLossPct && gain.lte(-p.stopLossPct)) [side, barAt, reason] = ['SELL', new Date(Math.floor(Date.now() / tfMs) * tfMs), { rule: 'STOP_LOSS', gainPct: gain.toFixed(2) }];
    else if (inPosition && p.maxHoldingBars && Date.now() - pos!.openedAt.getTime() >= p.maxHoldingBars * tfMs) [side, barAt, reason] = ['SELL', new Date(Math.floor(Date.now() / tfMs) * tfMs), { rule: 'MAX_HOLDING' }];
    else {
      const { warmup } = await this.quant.validate(rules);
      const data = await this.md.bars(i.id, rules.timeframe, Math.max(warmup + 20, 60), a.env);
      const r = await this.quant.evaluate({ rules, bars: data.bars.map((b) => ({ ...b, at: b.at.toISOString() })), inPosition });
      barAt = new Date(r.barAt);
      // A signal is only valid right after its bar closed. Older ones are dropped, never replayed.
      const fresh = Date.now() - (barAt.getTime() + tfMs) <= Math.max(tfMs, 60_000);
      if (!r.signal || !fresh) {
        if (inPosition && act === 'SEND') await this.protect(m, a, i, pos!, rules, pending);
        return null;
      }
      side = r.signal; reason = { explain: r.explain, source: data.source };
    }
    if (!m.allowedSides.includes(side)) return null;

    const dedupeKey = `${m.id}:${instrumentId}:${side}:${barAt.toISOString()}`;
    if (await this.db.signal.findUnique({ where: { dedupeKey } })) return null;
    let qty: Decimal;
    if (side === 'SELL') {
      const guard = pending.filter((o) => o.protective);
      if (guard.length && act === 'SEND') {
        // The protective order holds the shares. It is cancelled first and the sale follows once the broker confirms.
        for (const o of guard) await this.orders.cancel(o.id, 'svc:strategy-runner', randomUUID(), { allowProtective: true }).catch(() => undefined);
        const alive = await this.db.order.count({ where: { id: { in: guard.map((g) => g.id) }, status: { in: OPEN } } });
        if (alive) return null;
      }
      qty = D(pos!.qty);
    } else {
      const val = await this.books.valuation(a.id), unit = unitOf(i);
      const px = (q.ask ?? q.price).mul(unit), z = rules.sizing;
      const fx = D(val.equity).gt(0) && z.type === 'pct_equity' ? D(val.cash.find((c) => c.currency === i.currency)?.fx.rate ?? 1) : D(1);
      const raw = z.type === 'fixed_qty' ? D(z.value) : z.type === 'fixed_cash' ? D(z.value).div(px) : D(val.equity).mul(z.value).div(100).div(fx).div(px);
      qty = floorTo(raw, i.lotSize);
    }
    let sig;
    try { sig = await this.db.signal.create({ data: { mandateId: m.id, strategyVersionId: v.id, accountId: a.id, instrumentId, side, barAt, reason: reason as any, outcome: 'RECORDED_ONLY', dedupeKey } }); }
    catch (e: any) { if (e?.code === 'P2002') return null; throw e; }
    if (act === 'RECORD') return sig;
    if (!qty.gt(0)) return this.db.signal.update({ where: { id: sig.id }, data: { outcome: 'BLOCKED', detail: 'QTY_ZERO' } });
    const spec = rules.order ?? { type: 'MARKET' };
    const limit = spec.type === 'LIMIT' ? floorTo(q.price.mul(D(1).plus(D(spec.limitOffsetBps).div(10_000).mul(side === 'BUY' ? 1 : -1))), i.tickSize) : null;
    const o = await this.orders.submit({ accountId: a.id, instrumentId, side, type: spec.type, tif: 'DAY', qty: qty.toString(), limitPrice: limit?.toString(), origin: 'AUTO', mandateId: m.id, signalId: sig.id, requestId: dedupeKey, needsApproval: act === 'APPROVAL' }, await this.authz.service('svc:strategy-runner'), randomUUID());
    return this.db.signal.update({ where: { id: sig.id }, data: { orderId: o.id, outcome: o.status === 'BLOCKED' ? 'BLOCKED' : o.status === 'PENDING_APPROVAL' ? 'PENDING_APPROVAL' : 'ORDERED', detail: o.statusReason } });
  }

  /** Keeps one stop order at the broker for the whole position when the broker supports it. */
  private async protect(m: Mandate, a: any, i: any, pos: any, rules: any, pending: any[]) {
    const pct = rules.protection?.stopLossPct;
    if (!pct || !m.allowedSides.includes('SELL') || pending.length) return;
    const caps = await this.orders.caps(a);
    if (!caps.brokerHeldProtection || !caps.orderTypes.includes('STOP')) return;
    const stop = floorTo(D(pos.avgCost).div(unitOf(i)).mul(D(1).minus(D(pct).div(100))), i.tickSize);
    // At most one attempt per minute, so a refused stop does not flood the broker.
    const slot = Math.floor(Date.now() / 60_000);
    await this.orders.submit({ accountId: a.id, instrumentId: i.id, side: 'SELL', type: 'STOP', tif: 'GTC', qty: D(pos.qty).toString(), stopPrice: stop.toString(), origin: 'PROTECTION', protective: true, mandateId: m.id, requestId: `protect:${m.id}:${i.id}:${slot}` }, await this.authz.service('svc:protection'), randomUUID());
  }
}
