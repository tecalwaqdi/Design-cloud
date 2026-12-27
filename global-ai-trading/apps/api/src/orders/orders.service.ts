import { Injectable } from '@nestjs/common';
import { Account, BrokerConnection, Exchange, Instrument, Order, OrderSide, OrderStatus, OrderType, Prisma, TimeInForce } from '@prisma/client';
import { createHash } from 'node:crypto';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db, Tx } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { BrokerUncertain, Capabilities, NO_CAPS } from '../brokers/adapter.js';
import { Brokers } from '../brokers/registry.service.js';
import { session } from '../domain/calendar.js';
import { D, Decimal, isMultipleOf } from '../domain/decimal.js';
import { effectiveMode, manualAllowed } from '../domain/modes.js';
import { canTransition, NOT_SENT } from '../domain/order-state.js';
import { decide, Principal } from '../domain/permissions.js';
import { productProblems } from '../domain/products.js';
import { Halts } from '../halt/halt.service.js';
import { MarketData, QuoteInfo, toCal } from '../markets/market-data.service.js';
import { Notifier } from '../notify/notifier.service.js';
import { Risk } from '../risk/risk.service.js';
import { OrderQueue } from './queue.service.js';

export interface OrderInput {
  accountId: string; instrumentId: string; side: OrderSide; type: OrderType; tif: TimeInForce; qty: string; limitPrice?: string | null; stopPrice?: string | null;
  origin?: 'MANUAL' | 'AUTO' | 'PROTECTION'; protective?: boolean; mandateId?: string; signalId?: string; requestId: string; needsApproval?: boolean; replacesId?: string;
}
export interface Change { qty: string; limitPrice?: string | null; stopPrice?: string | null }
interface Replacement extends Change { by: string; at: string; traceId: string }
const REPLACE_TTL_MS = 5 * 60_000;
export type AccountFull = Account & { connection: BrokerConnection };
export type InstrumentFull = Instrument & { exchange: Exchange };
export interface Problem { code: string; detail?: unknown }

@Injectable()
export class Orders {
  constructor(private db: Db, private audit: Audit, private brokers: Brokers, private md: MarketData, private halts: Halts, private risk: Risk, private queue: OrderQueue, private bus: RedisBus, private notify: Notifier) {}

  async load(accountId: string, instrumentId: string) {
    const [account, instrument] = await Promise.all([this.db.account.findUnique({ where: { id: accountId }, include: { connection: true } }), this.db.instrument.findUnique({ where: { id: instrumentId }, include: { exchange: true } })]);
    if (!account || account.archivedAt) throw notFound('account');
    if (!instrument) throw notFound('instrument');
    return { account, instrument };
  }

  async caps(a: AccountFull): Promise<Capabilities> {
    try { return await (await this.brokers.adapter(a.connection, a.connection.tradeSecretId ? 'trade' : 'read', a.env, a)).capabilities(); }
    catch { return NO_CAPS; }
  }

  /** Everything that can be decided from the account, the product, the market session and the operating mode. */
  staticProblems(a: AccountFull, i: InstrumentFull, o: OrderInput, caps: Capabilities, automated: boolean): Problem[] {
    const p: Problem[] = [];
    const add = (bad: boolean, code: string, detail?: unknown) => { if (bad) p.push({ code, detail }); };
    add(a.readOnly, 'ACCOUNT_READ_ONLY');
    add(a.frozen, 'ACCOUNT_FROZEN', a.frozenReason);
    add(!!a.duplicateOfId, 'DUPLICATE_ACCOUNT_LINK');
    add(a.connection.status !== 'OK', a.connection.status === 'AUTH_EXPIRED' ? 'BROKER_AUTH_EXPIRED' : 'CONNECTION_NOT_READY', a.connection.statusReason);
    add(a.env !== 'SIMULATION' && !a.connection.tradeSecretId && a.connection.method === 'REST', 'NO_TRADE_KEY');
    add(a.env === 'LIVE' && !a.liveEnabledAt, 'LIVE_NOT_ENABLED');
    add(!caps.trade, 'BROKER_CANNOT_TRADE', caps.notes[0]);
    if (caps.trade) {
      add(!caps.orderTypes.includes(o.type), 'ORDER_TYPE_UNSUPPORTED');
      add(!caps.tifs.includes(o.tif), 'TIF_UNSUPPORTED');
      add(!caps.instrumentTypes.includes(i.type), 'PRODUCT_NOT_SUPPORTED', i.type);
      add(caps.mics !== '*' && !caps.mics.includes(i.mic), 'MARKET_NOT_SUPPORTED', i.mic);
    }
    add(!i.tradable || !i.exchange.enabled, 'INSTRUMENT_BLOCKED', i.blockReason);
    for (const c of productProblems(i, o.side, false, new Date().toISOString().slice(0, 10))) add(true, c);
    const q = D(o.qty);
    add(!q.gt(0) || q.lt(D(i.minQty)), 'QTY_BELOW_MIN', i.minQty.toString());
    add(q.gt(0) && !isMultipleOf(q, i.lotSize), 'QTY_NOT_LOT_MULTIPLE', i.lotSize.toString());
    const needLimit = o.type === 'LIMIT' || o.type === 'STOP_LIMIT', needStop = o.type === 'STOP' || o.type === 'STOP_LIMIT';
    add(needLimit && !D(o.limitPrice).gt(0), 'LIMIT_PRICE_REQUIRED');
    add(needStop && !D(o.stopPrice).gt(0), 'STOP_PRICE_REQUIRED');
    for (const x of [needLimit && o.limitPrice, needStop && o.stopPrice]) add(!!x && !isMultipleOf(x, i.tickSize), 'PRICE_NOT_TICK_MULTIPLE', i.tickSize.toString());
    if (!(a.env === 'SIMULATION' && a.tradingHours === 'ALWAYS') && !(o.protective && o.tif === 'GTC')) {
      const s = session(toCal(i.exchange));
      add(s.state !== 'OPEN', 'MARKET_CLOSED', { state: s.state, holiday: s.holiday, nextOpen: s.nextOpen });
      add(automated && a.env !== 'SIMULATION' && !i.exchange.calendarVerifiedAt, 'CALENDAR_UNVERIFIED', i.mic);
    }
    return p;
  }

  /** Price that the risk rules should assume: the worst price the order can reasonably pay. */
  riskPrice(o: OrderInput, q: QuoteInfo): Decimal {
    const lim = o.type === 'LIMIT' || o.type === 'STOP_LIMIT' ? D(o.limitPrice) : null;
    if (o.side === 'SELL') return lim ?? q.price;
    return lim ?? (o.type === 'STOP' ? Decimal.max(D(o.stopPrice), q.ask ?? q.price) : (q.ask ?? q.price));
  }

  async evaluate(tx: Tx, a: AccountFull, i: InstrumentFull, o: OrderInput, caps: Capabilities, q: QuoteInfo | null, quoteError: Problem | null, actor: Principal, excludeOrderId?: string) {
    const automated = (o.origin ?? 'MANUAL') !== 'MANUAL';
    const problems = this.staticProblems(a, i, o, caps, automated);
    const strategyId = o.mandateId ? (await tx.mandate.findUnique({ where: { id: o.mandateId }, include: { strategyVersion: true } }))?.strategyVersion.strategyId : undefined;
    const perm = decide(actor, 'orders:draft', { accountId: a.id, mic: i.mic, strategyId });
    if (!perm.allowed) problems.push({ code: 'FORBIDDEN', detail: perm.reason });
    const h = await this.halts.state({ accountId: a.id, brokerId: a.connection.brokerId, mic: i.mic, strategyId }, tx);
    if (h.full) problems.push({ code: 'HALTED', detail: h.reasons });
    const mode = effectiveMode(await tx.operatingMode.findMany(), a.id, i.mic, strategyId);
    if (!automated && !manualAllowed(mode)) problems.push({ code: 'MODE_FORBIDS', detail: mode });
    if (automated && !o.protective && mode !== 'AUTO' && mode !== 'APPROVE_EACH') problems.push({ code: 'MODE_FORBIDS', detail: mode });
    if (quoteError) problems.push(quoteError);
    let risk = null;
    if (q) {
      for (const code of await this.md.problems(q, a.env, automated)) problems.push({ code, detail: { ageSec: q.ageSec, source: q.source } });
      if (o.stopPrice && (o.side === 'SELL' ? D(o.stopPrice).gte(q.price) : D(o.stopPrice).lte(q.price))) problems.push({ code: 'STOP_ON_WRONG_SIDE' });
      try {
        risk = await this.risk.check(tx, a, i, { side: o.side, qty: D(o.qty), price: this.riskPrice(o, q), quote: q, reduceOnly: h.reduceOnly, excludeOrderId });
        for (const c of risk.result.checks.filter((c) => !c.ok)) problems.push({ code: c.code, detail: { actual: c.actual, limit: c.limit } });
      } catch (e) { if (!(e instanceof AppError)) throw e; problems.push({ code: e.code, detail: e.detail }); }
    }
    return { problems, risk, mode, strategyId };
  }

  async quoteFor(i: Instrument, a: Account): Promise<{ q: QuoteInfo | null; err: Problem | null }> {
    try { return { q: await this.md.quote(i.id, a.env), err: null }; }
    catch (e) { if (e instanceof AppError) return { q: null, err: { code: e.code, detail: e.detail } }; throw e; }
  }

  async preview(o: OrderInput, actor: Principal) {
    const { account: a, instrument: i } = await this.load(o.accountId, o.instrumentId);
    const [caps, { q, err }] = await Promise.all([this.caps(a), this.quoteFor(i, a)]);
    const r = await this.evaluate(this.db, a, i, o, caps, q, err, actor);
    const s = session(toCal(i.exchange));
    const cash = await this.db.cashBalance.findUnique({ where: { accountId_currency: { accountId: a.id, currency: i.currency } } });
    const signed = r.risk ? (o.side === 'BUY' ? r.risk.native.plus(r.risk.fee).neg() : r.risk.native.minus(r.risk.fee)) : null;
    return {
      ok: !r.problems.length, problems: r.problems, checks: r.risk?.result.checks ?? [], mode: r.mode, env: a.env,
      account: { id: a.id, name: a.name, broker: a.connection.brokerId, env: a.env, currency: a.baseCurrency },
      instrument: { id: i.id, symbol: i.symbol, name: i.name, mic: i.mic, exchange: i.exchange.name, currency: i.currency, lotSize: i.lotSize, tickSize: i.tickSize },
      session: s, quote: q && { ...q, price: q.price.toString(), bid: q.bid?.toString() ?? null, ask: q.ask?.toString() ?? null },
      estimate: r.risk && { notional: r.risk.native.toFixed(2), fee: r.risk.fee.toFixed(2), feeSourceKey: a.env === 'SIMULATION' ? 'SIM_MODEL' : 'BROKER_NONE', feeSource: a.env === 'SIMULATION' ? 'نموذج رسوم المحاكاة في إعدادات الحساب' : 'لا يرسل الوسيط تقديراً مسبقاً للرسوم', currency: i.currency, fxRate: r.risk.fx.toFixed(6), totalBase: r.risk.amountBase.toFixed(2), baseCurrency: a.baseCurrency, fxCost: i.currency === a.baseCurrency ? '0.00' : null, cashAfter: signed ? D(cash?.total).plus(signed).toFixed(2) : null },
      supported: { orderTypes: caps.orderTypes, tifs: caps.tifs, brokerHeldProtection: caps.brokerHeldProtection },
    };
  }

  private clientId(env: string, actor: string, requestId: string) {
    return `gat${env[0].toLowerCase()}-${createHash('sha256').update(`${actor}:${requestId}`).digest('hex').slice(0, 32)}`;
  }

  /** The single entrance for manual and automated orders. */
  async submit(o: OrderInput, actor: Principal, traceId: string): Promise<Order> {
    const { account: a, instrument: i } = await this.load(o.accountId, o.instrumentId);
    const clientOrderId = this.clientId(a.env, actor.id, o.requestId);
    const existing = await this.db.order.findUnique({ where: { clientOrderId } });
    if (existing) return existing; // the same request sent twice is one order
    const [caps, { q, err }] = await Promise.all([this.caps(a), this.quoteFor(i, a)]);
    let order: Order;
    try {
      order = await this.db.$transaction(async (tx) => {
        await this.db.gateShared(tx);
        await this.db.lockAccount(tx, a.id);
        const fresh = await tx.account.findUniqueOrThrow({ where: { id: a.id }, include: { connection: true } });
        const r = await this.evaluate(tx, fresh, i, o, caps, q, err, actor);
        const canSend = decide(actor, 'orders:execute', { accountId: a.id, mic: i.mic, strategyId: r.strategyId }).allowed;
        const status: OrderStatus = r.problems.length ? 'BLOCKED' : o.needsApproval || !canSend ? 'PENDING_APPROVAL' : 'QUEUED';
        const row = await tx.order.create({ data: {
          clientOrderId, accountId: a.id, env: a.env, instrumentId: i.id, side: o.side, type: o.type, tif: o.tif, qty: o.qty, limitPrice: o.limitPrice || null, stopPrice: o.stopPrice || null, protective: !!o.protective, origin: o.origin ?? 'MANUAL', createdBy: actor.id, mandateId: o.mandateId, signalId: o.signalId, replacesId: o.replacesId, traceId, status,
          statusReason: r.problems[0]?.code, refPrice: q?.price.toString(), refSource: q ? `${q.source}/${q.status}` : null, refAt: q?.at, riskResult: { problems: r.problems, checks: r.risk?.result.checks ?? [] } as unknown as Prisma.InputJsonValue,
          approvedBy: status === 'QUEUED' ? actor.id : null, approvedAt: status === 'QUEUED' ? new Date() : null, events: { create: { status, detail: r.problems.map((p) => p.code).join(', ') || null } } } });
        if (status !== 'BLOCKED' && r.risk) await tx.riskReservation.create({ data: { orderId: row.id, accountId: a.id, instrumentId: i.id, side: o.side, amount: r.risk.amountBase.toFixed(8), qty: o.qty } });
        await this.audit.log({ traceId, actor: actor.id, action: `order.${status.toLowerCase()}`, target: row.id, accountId: a.id, env: a.env, data: { clientOrderId, side: o.side, qty: o.qty, symbol: i.symbol, mic: i.mic, type: o.type, origin: row.origin, mandateId: o.mandateId, quote: q && { price: q.price.toString(), source: q.source, status: q.status, at: q.at }, problems: r.problems, checks: r.risk?.result.checks } }, tx);
        return row;
      });
    } catch (e: any) {
      if (e?.code === 'P2002') return this.db.order.findUniqueOrThrow({ where: { clientOrderId } });
      throw e;
    }
    this.changed(order);
    if (order.status === 'QUEUED') await this.queue.push(order.env, order.id);
    if (order.status === 'PENDING_APPROVAL') await this.notify.emit('order.approval', await this.vars(order), { accountId: order.accountId, link: `/orders?id=${order.id}` });
    return order;
  }

  async approve(id: string, actor: Principal, traceId: string) {
    const o = await this.db.order.findUnique({ where: { id } });
    if (!o) throw notFound('order');
    const row = await this.db.$transaction(async (tx) => {
      const r = await tx.order.updateMany({ where: { id, status: 'PENDING_APPROVAL' }, data: { status: 'QUEUED', approvedBy: actor.id, approvedAt: new Date() } });
      if (!r.count) throw new AppError('ORDER_NOT_PENDING', 409, { status: o.status });
      await tx.orderEvent.create({ data: { orderId: id, status: 'QUEUED', detail: 'approved' } });
      await this.audit.log({ traceId, actor: actor.id, action: 'order.approved', target: id, accountId: o.accountId, env: o.env }, tx);
      return tx.order.findUniqueOrThrow({ where: { id } });
    });
    this.changed(row);
    await this.queue.push(row.env, id);
    return row;
  }

  /** Cancels locally when nothing was sent. Otherwise asks the broker, and success is only what the broker confirms. */
  async cancel(id: string, actor: string, traceId: string, o: { allowProtective?: boolean } = {}) {
    const order = await this.db.order.findUnique({ where: { id } });
    if (!order) throw notFound('order');
    if (order.protective && !o.allowProtective) throw new AppError('PROTECTIVE_ORDER', 409);
    const local = await this.db.$transaction(async (tx) => {
      const r = await tx.order.updateMany({ where: { id, status: { in: NOT_SENT } }, data: { status: 'CANCELED', statusReason: 'canceled before sending' } });
      if (!r.count) return false;
      await tx.riskReservation.deleteMany({ where: { orderId: id } });
      await tx.orderEvent.create({ data: { orderId: id, status: 'CANCELED', detail: 'local' } });
      await this.audit.log({ traceId, actor, action: 'order.canceled', target: id, accountId: order.accountId, env: order.env }, tx);
      return true;
    });
    if (local) { const r = await this.db.order.findUniqueOrThrow({ where: { id } }); this.changed(r); return r; }
    const cur = await this.db.order.findUniqueOrThrow({ where: { id } });
    if (!['ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED'].includes(cur.status) || !cur.brokerOrderId) throw new AppError('ORDER_NOT_CANCELABLE', 409, { status: cur.status });
    await this.audit.log({ traceId, actor, action: 'order.cancel_requested', target: id, accountId: cur.accountId, env: cur.env });
    const { adapter, account } = await this.brokers.forAccount(cur.accountId, cur.env === 'SIMULATION' ? 'read' : 'trade');
    if (adapter.cancelOnlyFromSender && process.env.GAT_PROCESS !== 'worker') {
      // This broker accepts a cancel only from the connection that placed the order, and the worker holds it.
      if (!(await this.queue.pushCancel(cur.env, id, actor, traceId))) throw new AppError('CANCEL_UNCONFIRMED', 502, { message: 'لم يصل طلب الإلغاء إلى الوسيط. الأمر قد يكون نشطاً.' });
      await this.transition(id, 'CANCEL_REQUESTED', 'handed to the worker');
      return this.db.order.findUniqueOrThrow({ where: { id } });
    }
    try {
      await adapter.cancel(account.externalId, cur.brokerOrderId);
      await this.transition(id, 'CANCEL_REQUESTED', 'sent to broker');
    } catch (e: any) {
      const uncertain = e instanceof BrokerUncertain;
      await this.db.orderEvent.create({ data: { orderId: id, status: cur.status, detail: `${uncertain ? 'CANCEL_UNCONFIRMED' : 'CANCEL_REFUSED'}: ${String(e.message).slice(0, 200)}` } });
      if (uncertain) throw new AppError('CANCEL_UNCONFIRMED', 502, { message: 'لم يؤكد الوسيط الإلغاء. الأمر قد يكون نشطاً.' });
    }
    return this.db.order.findUniqueOrThrow({ where: { id } });
  }

  /**
   * Changes an open order. No broker is asked to edit an order in place: the old one is canceled first, and the new one
   * is created only after the broker confirms the cancel, for what was not filled. So two orders never work together.
   */
  async modify(id: string, c: Change, actor: Principal, traceId: string, o: { allowProtective?: boolean } = {}) {
    const old = await this.db.order.findUnique({ where: { id } });
    if (!old) throw notFound('order');
    if (old.protective && !o.allowProtective) throw new AppError('PROTECTIVE_ORDER', 409);
    if (![...NOT_SENT, 'ACCEPTED', 'PARTIALLY_FILLED'].includes(old.status)) throw new AppError('ORDER_NOT_CHANGEABLE', 409, { status: old.status });
    if (D(c.qty).lte(D(old.filledQty))) throw new AppError('QTY_NOT_ABOVE_FILLED', 422, { filled: old.filledQty.toString() });
    const { account: a, instrument: i } = await this.load(old.accountId, old.instrumentId);
    // Refuse terms that could never be sent before touching the order that works now.
    const next = this.nextInput(old, c);
    const bad = this.staticProblems(a, i, next, await this.caps(a), false);
    if (bad.length) throw new AppError(bad[0].code, 422, bad[0].detail);
    const plan: Replacement = { qty: c.qty, limitPrice: c.limitPrice ?? null, stopPrice: c.stopPrice ?? null, by: actor.id, at: new Date().toISOString(), traceId };
    await this.db.order.update({ where: { id }, data: { replacement: plan as unknown as Prisma.InputJsonValue } });
    await this.audit.log({ traceId, actor: actor.id, action: 'order.change_requested', target: id, accountId: old.accountId, env: old.env, data: { from: { qty: old.qty, limitPrice: old.limitPrice, stopPrice: old.stopPrice }, to: c } });
    try {
      const r = await this.cancel(id, actor.id, traceId, o);
      if (r.status === 'CANCELED') return (await this.replace(id, actor)) ?? r;
      if (r.status !== 'CANCEL_REQUESTED') { await this.dropReplacement(id, r.status, 'CHANGE_DROPPED: the broker did not accept the cancel'); throw new AppError('ORDER_NOT_CHANGEABLE', 409, { status: r.status }); }
      return r;
    } catch (e) {
      // Also when the broker did not confirm: a new order must not appear later by surprise.
      await this.dropReplacement(id, old.status, 'CHANGE_DROPPED: the cancel was not confirmed');
      throw e;
    }
  }
  private nextInput(old: Order, c: Change): OrderInput {
    const limit = old.type === 'LIMIT' || old.type === 'STOP_LIMIT', stop = old.type === 'STOP' || old.type === 'STOP_LIMIT';
    return { accountId: old.accountId, instrumentId: old.instrumentId, side: old.side, type: old.type, tif: old.tif, qty: D(c.qty).minus(D(old.filledQty)).toString(), limitPrice: limit ? (c.limitPrice ?? old.limitPrice?.toString()) : null, stopPrice: stop ? (c.stopPrice ?? old.stopPrice?.toString()) : null, origin: 'MANUAL', protective: old.protective, requestId: `replace:${old.id}`, replacesId: old.id };
  }
  private async dropReplacement(id: string, status: OrderStatus, detail: string) {
    const r = await this.db.order.updateMany({ where: { id, replacement: { not: Prisma.DbNull } }, data: { replacement: Prisma.DbNull } });
    if (r.count) await this.db.orderEvent.create({ data: { orderId: id, status, detail } });
  }
  /** Runs once the old order is over. The new order passes every check again, like any other. */
  async replace(id: string, actor: Principal | null) {
    const old = await this.db.order.findUniqueOrThrow({ where: { id } }), plan = old.replacement as unknown as Replacement | null;
    if (!plan) return null;
    const why = old.status !== 'CANCELED' ? 'the order ended first' : !actor ? 'the person who asked may no longer trade' : Date.now() - Date.parse(plan.at) > REPLACE_TTL_MS ? 'the cancel was confirmed too late' : D(plan.qty).lte(D(old.filledQty)) ? 'nothing was left to send' : null;
    if (why) { await this.dropReplacement(id, old.status, `CHANGE_DROPPED: ${why}`); return null; }
    // The new order has a fixed id made from the old one, so a repeated call returns the same order.
    const o = await this.submit(this.nextInput(old, plan), actor!, plan.traceId);
    await this.db.order.update({ where: { id }, data: { replacement: Prisma.DbNull } });
    return o;
  }

  async transition(id: string, to: OrderStatus, detail?: string, tx: Tx = this.db, data: Prisma.OrderUpdateInput = {}) {
    const o = await tx.order.findUniqueOrThrow({ where: { id } });
    if (o.status === to || !canTransition(o.status, to)) return false;
    const r = await tx.order.updateMany({ where: { id, status: o.status }, data: { status: to, statusReason: detail?.slice(0, 300) ?? null, ...(data as any) } });
    if (!r.count) return false;
    await tx.orderEvent.create({ data: { orderId: id, status: to, detail: detail?.slice(0, 500) } });
    if (['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED', 'BLOCKED'].includes(to)) await tx.riskReservation.deleteMany({ where: { orderId: id } });
    return true;
  }
  changed(o: Pick<Order, 'id' | 'accountId' | 'status'>) { this.bus.publish({ type: 'order', accountId: o.accountId, data: { id: o.id, status: o.status } }); }
  async vars(o: Order, extra: Record<string, unknown> = {}) {
    const [i, a] = await Promise.all([this.db.instrument.findUnique({ where: { id: o.instrumentId } }), this.db.account.findUnique({ where: { id: o.accountId } })]);
    return { side: o.side === 'BUY' ? 'شراء' : 'بيع', qty: D(o.qty).toString(), symbol: i?.symbol, account: `${a?.name} (${o.env})`, price: o.avgFillPrice ? D(o.avgFillPrice).toFixed(2) : '—', reason: o.statusReason, ...extra };
  }
}
