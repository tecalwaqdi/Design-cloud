import { Injectable } from '@nestjs/common';
import { Order, Instrument, Exchange, Account } from '@prisma/client';
import { Db, Tx } from '../core/prisma.service.js';
import { periodStart, settlementDate } from '../domain/calendar.js';
import { D, Decimal, ZERO } from '../domain/decimal.js';
import { Fx } from '../markets/fx.service.js';
import { MarketData, toCal } from '../markets/market-data.service.js';
import { BrokerExecution } from '../brokers/adapter.js';

export const unitOf = (i: Pick<Instrument, 'multiplier' | 'priceUnit'>) => D(i.multiplier).mul(D(i.priceUnit));
type FullOrder = Order & { instrument: Instrument & { exchange: Exchange }; account: Account };

@Injectable()
export class Books {
  constructor(private db: Db, private fx: Fx, private md: MarketData) {}

  /**
   * Books one execution exactly once. The caller holds the account lock. Returns false for a repeated report.
   * Asset result and currency result are kept apart: asset effect in the instrument currency, currency effect in base.
   */
  async applyExecution(tx: Tx, order: FullOrder, e: BrokerExecution): Promise<boolean> {
    const seen = await tx.execution.findUnique({ where: { accountId_brokerExecId: { accountId: order.accountId, brokerExecId: e.execId } } });
    if (seen) return false;
    const i = order.instrument, unit = unitOf(i);
    const q = D(e.qty), gross = q.mul(D(e.price)).mul(unit), fee = D(e.commission);
    const fxRate = (await this.fx.rate(i.currency, order.account.baseCurrency)).rate;
    const key = { accountId_instrumentId: { accountId: order.accountId, instrumentId: i.id } };
    const p = await tx.position.findUnique({ where: key });
    let realizedAsset = ZERO, realizedFxBase = ZERO, cashDelta: Decimal;
    if (order.side === 'BUY') {
      const oldCost = D(p?.qty).mul(D(p?.avgCost)), addCost = gross.plus(fee), qty = D(p?.qty).plus(q), cost = oldCost.plus(addCost);
      const avgCost = cost.div(qty), avgFx = cost.isZero() ? fxRate : oldCost.mul(D(p?.avgFx)).plus(addCost.mul(fxRate)).div(cost);
      const data = { qty: qty.toString(), avgCost: avgCost.toFixed(8), avgFx: avgFx.toFixed(10) };
      await tx.position.upsert({ where: key, create: { accountId: order.accountId, instrumentId: i.id, ...data, openedAt: e.at }, update: D(p?.qty).isZero() ? { ...data, openedAt: e.at } : data });
      cashDelta = addCost.neg();
    } else {
      const costOut = q.mul(D(p?.avgCost));
      realizedAsset = gross.minus(fee).minus(costOut);
      realizedFxBase = costOut.mul(fxRate.minus(D(p?.avgFx)));
      const left = D(p?.qty).minus(q);
      await tx.position.upsert({ where: key,
        create: { accountId: order.accountId, instrumentId: i.id, qty: left.toString(), avgCost: '0', avgFx: fxRate.toFixed(10), realized: realizedAsset.toFixed(8), realizedFx: realizedFxBase.toFixed(8) },
        update: { qty: left.toString(), realized: { increment: realizedAsset.toFixed(8) }, realizedFx: { increment: realizedFxBase.toFixed(8) } } });
      cashDelta = gross.minus(fee);
    }
    const ex = await tx.execution.create({ data: { accountId: order.accountId, orderId: order.id, brokerExecId: e.execId, qty: e.qty, price: e.price, commission: e.commission, currency: i.currency, fxToBase: fxRate.toFixed(10), realizedAsset: realizedAsset.toFixed(8), realizedFxBase: realizedFxBase.toFixed(8), at: e.at } });
    const settlesAt = settlementDate(toCal(i.exchange), e.at, i.exchange.settlementDays);
    const settled = order.side === 'BUY';
    await tx.ledgerEntry.create({ data: { accountId: order.accountId, kind: 'TRADE', currency: i.currency, amount: (order.side === 'BUY' ? gross.neg() : gross).toFixed(8), instrumentId: i.id, executionId: ex.id, settlesAt, settled, at: e.at, dedupeKey: `trade:${ex.id}` } });
    if (!fee.isZero()) await tx.ledgerEntry.create({ data: { accountId: order.accountId, kind: 'COMMISSION', currency: i.currency, amount: fee.neg().toFixed(8), instrumentId: i.id, executionId: ex.id, settlesAt, settled, at: e.at, dedupeKey: `fee:${ex.id}` } });
    await this.moveCash(tx, order.accountId, i.currency, cashDelta, settled);

    const all = await tx.execution.findMany({ where: { orderId: order.id } });
    const filled = all.reduce((a, x) => a.plus(D(x.qty)), ZERO);
    await tx.order.update({ where: { id: order.id }, data: { filledQty: filled.toString(), avgFillPrice: all.reduce((a, x) => a.plus(D(x.qty).mul(D(x.price))), ZERO).div(filled).toFixed(8), commission: all.reduce((a, x) => a.plus(D(x.commission)), ZERO).toString() } });
    const left = Decimal.max(0, D(order.qty).minus(filled));
    const r = await tx.riskReservation.findUnique({ where: { orderId: order.id } });
    if (r) {
      if (left.isZero()) await tx.riskReservation.delete({ where: { orderId: order.id } });
      else await tx.riskReservation.update({ where: { orderId: order.id }, data: { amount: D(r.amount).mul(left).div(D(r.qty)).toFixed(8), qty: left.toString() } });
    }
    return true;
  }

  async moveCash(tx: Tx, accountId: string, currency: string, delta: Decimal, settled: boolean) {
    const d = delta.toFixed(8);
    await tx.cashBalance.upsert({ where: { accountId_currency: { accountId, currency } }, create: { accountId, currency, total: d, settled: settled ? d : '0' }, update: { total: { increment: d }, ...(settled ? { settled: { increment: d } } : {}) } });
  }

  /** Moves matured sale proceeds into settled cash. */
  async settle(now = new Date()) {
    const due = await this.db.ledgerEntry.findMany({ where: { settled: false, settlesAt: { lte: now } }, take: 500 });
    for (const l of due)
      await this.db.$transaction(async (tx) => {
        const r = await tx.ledgerEntry.updateMany({ where: { id: l.id, settled: false }, data: { settled: true } });
        if (r.count) await tx.cashBalance.update({ where: { accountId_currency: { accountId: l.accountId, currency: l.currency } }, data: { settled: { increment: l.amount } } });
      });
    return due.length;
  }

  /** Splits change quantity and cost per share; dividends add cash less withholding. Each applies once per account. */
  async applyCorporateAction(id: string) {
    const a = await this.db.corporateAction.findUniqueOrThrow({ where: { id } });
    if (a.appliedAt || a.exDate > new Date()) return 0;
    const inst = await this.db.instrument.findUniqueOrThrow({ where: { id: a.instrumentId } });
    const holders = await this.db.position.findMany({ where: { instrumentId: a.instrumentId, qty: { gt: 0 }, account: { env: 'SIMULATION' } }, include: { account: true } });
    for (const h of holders)
      await this.db.$transaction(async (tx) => {
        await this.db.lockAccount(tx, h.accountId);
        const key = `ca:${a.id}:${h.accountId}`;
        if (await tx.ledgerEntry.findUnique({ where: { dedupeKey: key } })) return;
        const k = { accountId_instrumentId: { accountId: h.accountId, instrumentId: a.instrumentId } };
        const p = await tx.position.findUniqueOrThrow({ where: k });
        const simKey = { simAccountId_instrumentId: { simAccountId: h.account.externalId, instrumentId: a.instrumentId } };
        if (a.kind === 'SPLIT') {
          const r = D(a.ratio), q = D(p.qty).mul(r).toFixed(8);
          await tx.position.update({ where: k, data: { qty: q, avgCost: D(p.avgCost).div(r).toFixed(8) } });
          await tx.simPosition.updateMany({ where: simKey.simAccountId_instrumentId, data: { qty: q } });
          await tx.ledgerEntry.create({ data: { accountId: h.accountId, kind: 'SPLIT', currency: inst.currency, amount: '0', instrumentId: inst.id, note: `x${r}`, dedupeKey: key } });
        } else {
          const gross = D(p.qty).mul(D(a.amount)), wh = gross.mul(D(a.withholdingPct)).div(100);
          await tx.ledgerEntry.create({ data: { accountId: h.accountId, kind: 'DIVIDEND', currency: inst.currency, amount: gross.toFixed(8), instrumentId: inst.id, dedupeKey: key } });
          if (!wh.isZero()) await tx.ledgerEntry.create({ data: { accountId: h.accountId, kind: 'WITHHOLDING', currency: inst.currency, amount: wh.neg().toFixed(8), instrumentId: inst.id, dedupeKey: `${key}:wh` } });
          await this.moveCash(tx, h.accountId, inst.currency, gross.minus(wh), true);
          const sim = await tx.simAccount.findUnique({ where: { id: h.account.externalId } });
          if (sim) { const c = { ...(sim.cash as Record<string, string>) }; c[inst.currency] = D(c[inst.currency] ?? 0).plus(gross).minus(wh).toString(); await tx.simAccount.update({ where: { id: sim.id }, data: { cash: c } }); }
        }
      });
    await this.db.corporateAction.update({ where: { id }, data: { appliedAt: new Date() } });
    return holders.length;
  }

  /** Values an account in its base currency, with asset and currency effects separated. */
  async valuation(accountId: string, db: Tx = this.db) {
    const a = await db.account.findUniqueOrThrow({ where: { id: accountId }, include: { cash: true, positions: { include: { instrument: true } } } });
    const missing: string[] = [];
    let cashBase = ZERO, posBase = ZERO, unrealAsset = ZERO, unrealFx = ZERO, realAsset = ZERO, realFx = ZERO;
    const cash = [];
    for (const c of a.cash) {
      const fx = await this.fx.rate(c.currency, a.baseCurrency);
      cashBase = cashBase.plus(D(c.total).mul(fx.rate));
      cash.push({ currency: c.currency, total: D(c.total).toFixed(2), settled: D(c.settled).toFixed(2), fx: { rate: fx.rate.toFixed(6), source: fx.source, status: fx.status, at: fx.at } });
    }
    const positions = [];
    for (const p of a.positions) {
      const fx = await this.fx.rate(p.instrument.currency, a.baseCurrency), qty = D(p.qty), unit = unitOf(p.instrument);
      const realized = D(p.realized).mul(fx.rate);
      realAsset = realAsset.plus(realized); realFx = realFx.plus(D(p.realizedFx));
      if (qty.isZero()) continue;
      let price: Decimal | null = null, meta: any = null;
      if (a.env === 'SIMULATION' && p.instrument.simBase) { const q = this.md.simQuote(p.instrument); price = q.price; meta = { source: q.source, status: q.status, at: q.at }; }
      else { const q = await db.quote.findFirst({ where: { instrumentId: p.instrumentId, status: { in: ['REALTIME', 'DELAYED'] } }, orderBy: { at: 'desc' } }); if (q) { price = D(q.price); meta = { source: q.sourceId, status: q.status, at: q.at }; } }
      // Without a price the position is carried at cost and flagged, never at zero.
      if (!price) missing.push(p.instrument.symbol);
      const value = price ? qty.mul(price).mul(unit) : qty.mul(D(p.avgCost)), cost = qty.mul(D(p.avgCost));
      const ua = value.minus(cost).mul(fx.rate), uf = cost.mul(fx.rate.minus(D(p.avgFx)));
      unrealAsset = unrealAsset.plus(ua); unrealFx = unrealFx.plus(uf); posBase = posBase.plus(value.mul(fx.rate));
      positions.push({ instrumentId: p.instrumentId, symbol: p.instrument.symbol, mic: p.instrument.mic, name: p.instrument.name, nameAr: p.instrument.nameAr, currency: p.instrument.currency, qty: qty.toString(), avgCost: D(p.avgCost).toFixed(4), price: price?.toFixed(4) ?? null, quote: meta, value: value.toFixed(2), valueBase: value.mul(fx.rate).toFixed(2), unrealizedAssetBase: ua.toFixed(2), unrealizedFxBase: uf.toFixed(2), unrealizedPct: cost.isZero() ? '0' : value.minus(cost).div(cost).mul(100).toFixed(2), openedAt: p.openedAt });
    }
    const sums = await db.ledgerEntry.groupBy({ by: ['kind', 'currency'], where: { accountId }, _sum: { amount: true } });
    const byKind = async (k: string) => { let t = ZERO; for (const s of sums.filter((x) => x.kind === k)) t = t.plus(D(s._sum.amount).mul((await this.fx.rate(s.currency, a.baseCurrency)).rate)); return t; };
    const equity = cashBase.plus(posBase);
    const deposits = await byKind('DEPOSIT');
    return { accountId, name: a.name, env: a.env, currency: a.baseCurrency, equity: equity.toFixed(2), cashBase: cashBase.toFixed(2), exposureBase: posBase.toFixed(2), cash, positions, missingPrices: missing,
      realizedAssetBase: realAsset.toFixed(2), realizedFxBase: realFx.toFixed(2), unrealizedAssetBase: unrealAsset.toFixed(2), unrealizedFxBase: unrealFx.toFixed(2),
      commissionsBase: (await byKind('COMMISSION')).neg().toFixed(2), dividendsBase: (await byKind('DIVIDEND')).plus(await byKind('WITHHOLDING')).toFixed(2), netDepositsBase: deposits.toFixed(2), netResultBase: equity.minus(deposits).toFixed(2), lastReconciledAt: a.lastReconciledAt };
  }

  async snapshot(accountId: string) {
    const v = await this.valuation(accountId);
    return this.db.equitySnapshot.create({ data: { accountId, currency: v.currency, equity: v.equity, cash: v.cashBase } });
  }

  /** Loss since the start of each period, corrected for deposits, plus drawdown from the highest snapshot. */
  async losses(accountId: string, tz: string, equity: Decimal, now = new Date(), db: Tx = this.db) {
    const at = async (from: Date) => {
      const s = (await db.equitySnapshot.findFirst({ where: { accountId, at: { lte: from } }, orderBy: { at: 'desc' } })) ?? (await db.equitySnapshot.findFirst({ where: { accountId, at: { gt: from } }, orderBy: { at: 'asc' } }));
      if (!s) return ZERO;
      let dep = ZERO;
      for (const d of await db.ledgerEntry.groupBy({ by: ['currency'], where: { accountId, kind: 'DEPOSIT', at: { gt: s.at } }, _sum: { amount: true } })) dep = dep.plus(D(d._sum.amount).mul((await this.fx.rate(d.currency, s.currency)).rate));
      return Decimal.max(0, D(s.equity).plus(dep).minus(equity));
    };
    const peak = D((await db.equitySnapshot.aggregate({ where: { accountId }, _max: { equity: true } }))._max.equity);
    return { day: await at(periodStart(now, tz, 'DAY')), week: await at(periodStart(now, tz, 'WEEK')), month: await at(periodStart(now, tz, 'MONTH')), drawdownPct: peak.gt(0) ? Decimal.max(0, peak.minus(equity).div(peak).mul(100)) : ZERO };
  }
}
