import { Injectable } from '@nestjs/common';
import { Order, Prisma, TradingEnv } from '@prisma/client';
import { Books } from '../accounting/books.service.js';
import { BrokerAuthError, BrokerExecution, BrokerOrder, BrokerRejected } from '../brokers/adapter.js';
import { Brokers } from '../brokers/registry.service.js';
import { Audit } from '../core/audit.service.js';
import { Db, Tx } from '../core/prisma.service.js';
import { periodStart } from '../domain/calendar.js';
import { D, ZERO } from '../domain/decimal.js';
import { AT_BROKER, TERMINAL } from '../domain/order-state.js';
import { Authz } from '../identity/authz.service.js';
import { Notifier } from '../notify/notifier.service.js';
import { Settings } from '../settings/settings.service.js';
import { Orders, Problem } from './orders.service.js';

@Injectable()
export class Executor {
  constructor(private db: Db, private orders: Orders, private brokers: Brokers, private books: Books, private audit: Audit, private notify: Notifier, private authz: Authz, private settings: Settings) {}

  /** Checks that the standing mandate still covers this exact order. */
  private async mandateProblems(tx: Tx, o: Order, amountBase: string): Promise<Problem[]> {
    if (o.origin === 'MANUAL') return [];
    const m = o.mandateId ? await tx.mandate.findUnique({ where: { id: o.mandateId }, include: { strategyVersion: true } }) : null;
    if (!m) return [{ code: 'NO_MANDATE' }];
    const p: Problem[] = [];
    const add = (bad: boolean, code: string, detail?: unknown) => { if (bad) p.push({ code, detail }); };
    add(m.status !== 'ACTIVE', `MANDATE_${m.status}`, m.statusReason);
    add(m.accountId !== o.accountId || m.env !== o.env, 'MANDATE_ACCOUNT_MISMATCH');
    add(!m.instrumentIds.includes(o.instrumentId), 'MANDATE_INSTRUMENT_MISMATCH');
    add(m.strategyVersion.status !== 'APPROVED' || m.strategyVersion.contentHash !== m.contentHash, 'STRATEGY_VERSION_NOT_APPROVED');
    add(!m.allowedSides.includes(o.side), 'MANDATE_SIDE_FORBIDDEN');
    if (!o.protective && o.side === 'BUY') {
      add(D(amountBase).gt(D(m.maxOrderValue)), 'MANDATE_ORDER_VALUE', { actual: amountBase, limit: m.maxOrderValue.toString() });
      const tz = (await tx.riskLimits.findUnique({ where: { accountId: o.accountId } }))?.resetTimezone ?? 'UTC';
      const today = await tx.order.count({ where: { mandateId: m.id, protective: false, id: { not: o.id }, status: { notIn: ['BLOCKED', 'DRAFT'] }, createdAt: { gte: periodStart(new Date(), tz, 'DAY') } } });
      add(today + 1 > m.maxOrdersPerDay, 'MANDATE_DAILY_ORDERS', { actual: today + 1, limit: m.maxOrdersPerDay });
      const v = await this.books.valuation(o.accountId, tx);
      const held = v.positions.filter((x) => m.instrumentIds.includes(x.instrumentId)).reduce((a, x) => a.plus(D(x.valueBase)), ZERO);
      const reserved = (await tx.riskReservation.findMany({ where: { accountId: o.accountId, side: 'BUY', instrumentId: { in: m.instrumentIds }, orderId: { not: o.id } } })).reduce((a, r) => a.plus(D(r.amount)), ZERO);
      const used = held.plus(reserved).plus(D(amountBase));
      add(used.gt(D(m.budget)), 'MANDATE_BUDGET', { actual: used.toFixed(2), limit: m.budget.toString() });
    }
    return p;
  }

  /** Sends one queued order. Every condition is checked again in the instant before sending. */
  async dispatch(orderId: string, workerEnv: TradingEnv): Promise<'SENT' | 'BLOCKED' | 'SKIPPED' | 'UNKNOWN'> {
    const o = await this.db.order.findUnique({ where: { id: orderId } });
    if (!o) return 'SKIPPED';
    if (o.env !== workerEnv) {
      await this.audit.log({ traceId: o.traceId, actor: `svc:executor-${workerEnv}`, action: 'order.env_violation', target: o.id, accountId: o.accountId, env: o.env, data: { workerEnv } });
      return 'SKIPPED';
    }
    const { account: a, instrument: i } = await this.orders.load(o.accountId, o.instrumentId);
    const [caps, { q, err }] = await Promise.all([this.orders.caps(a), this.orders.quoteFor(i, a)]);
    const input = { accountId: o.accountId, instrumentId: o.instrumentId, side: o.side, type: o.type, tif: o.tif, qty: o.qty.toString(), limitPrice: o.limitPrice?.toString(), stopPrice: o.stopPrice?.toString(), origin: o.origin as any, protective: o.protective, mandateId: o.mandateId ?? undefined, requestId: o.id };
    const ttl = (await this.settings.get('execution.policy')).queuedTtlSec;

    const outcome = await this.db.$transaction(async (tx) => {
      await this.db.gateShared(tx);
      await this.db.lockAccount(tx, o.accountId);
      const cur = await tx.order.findUniqueOrThrow({ where: { id: o.id } });
      if (cur.status !== 'QUEUED') return { state: 'SKIPPED' as const, problems: [] as Problem[] };
      const fresh = await tx.account.findUniqueOrThrow({ where: { id: a.id }, include: { connection: true } });
      const who = cur.origin === 'MANUAL' ? await this.authz.principal(cur.approvedBy ?? cur.createdBy) : await this.authz.service(cur.createdBy);
      const problems: Problem[] = [];
      if (!who) problems.push({ code: 'FORBIDDEN', detail: 'approver no longer exists' });
      const age = (Date.now() - (cur.approvedAt ?? cur.createdAt).getTime()) / 1000;
      if (age > ttl) problems.push({ code: 'QUEUE_TIMEOUT', detail: { ageSec: Math.round(age) } });
      let amount = '0';
      if (who) {
        const r = await this.orders.evaluate(tx, fresh, i, input, caps, q, err, who, o.id);
        problems.push(...r.problems);
        if (r.risk) amount = r.risk.amountBase.toFixed(8);
        try { this.authz.require(who, cur.origin === 'MANUAL' && cur.approvedBy && cur.approvedBy !== cur.createdBy ? 'orders:approve' : 'orders:execute', { accountId: o.accountId, mic: i.mic, strategyId: r.strategyId }); }
        catch (e: any) { problems.push({ code: 'FORBIDDEN', detail: e.detail }); }
        const lim = await tx.riskLimits.findUnique({ where: { accountId: a.id } });
        if (q && o.refPrice && lim && o.type === 'MARKET') {
          const slip = (o.side === 'BUY' ? q.price.minus(D(o.refPrice)) : D(o.refPrice).minus(q.price)).div(D(o.refPrice)).mul(10_000);
          // Adverse movement since approval. An exit is still allowed so that risk can always be reduced.
          if (o.side === 'BUY' && slip.gt(lim.maxSlippageBps)) problems.push({ code: 'MAX_SLIPPAGE_BPS', detail: { actual: slip.toFixed(1), limit: lim.maxSlippageBps } });
        }
      }
      problems.push(...(await this.mandateProblems(tx, cur, amount)));
      const state = problems.length ? ('BLOCKED' as const) : ('SENDING' as const);
      await this.orders.transition(o.id, state, problems.map((p) => p.code).join(', ') || undefined, tx, state === 'SENDING' ? { sentAt: new Date() } : { riskResult: { problems } as any });
      await this.audit.log({ traceId: o.traceId, actor: `svc:executor-${workerEnv}`, action: `order.${state.toLowerCase()}`, target: o.id, accountId: o.accountId, env: o.env, data: { problems, mandateId: o.mandateId, quote: q && { price: q.price.toString(), source: q.source, status: q.status, at: q.at } } }, tx);
      return { state, problems };
    });
    this.orders.changed({ ...o, status: outcome.state === 'SKIPPED' ? o.status : outcome.state });
    if (outcome.state !== 'SENDING') {
      if (outcome.state === 'BLOCKED' && o.mandateId) await this.mandateUsed(o, `مُنع: ${outcome.problems.map((p) => p.code).join(', ')}`);
      return outcome.state;
    }

    try {
      const { adapter } = await this.brokers.forAccount(o.accountId, o.env === 'SIMULATION' ? 'read' : 'trade');
      const ext = await this.db.brokerInstrument.findUnique({ where: { brokerId_instrumentId: { brokerId: a.connection.brokerId, instrumentId: i.id } } });
      const res = await adapter.place(a.externalId, { clientOrderId: o.clientOrderId, symbol: i.symbol, externalInstrumentId: ext?.externalId ?? i.id, mic: i.mic, currency: i.currency, instrumentType: i.type, side: o.side, type: o.type, tif: o.tif, qty: D(o.qty).toString(), limitPrice: o.limitPrice ? D(o.limitPrice).toString() : undefined, stopPrice: o.stopPrice ? D(o.stopPrice).toString() : undefined });
      await this.audit.log({ traceId: o.traceId, actor: `svc:executor-${workerEnv}`, action: 'broker.response', target: o.id, accountId: o.accountId, env: o.env, data: res });
      await this.db.order.update({ where: { id: o.id }, data: { brokerOrderId: res.brokerOrderId } });
      await this.applyBroker(o.id, res);
      await this.syncAccount(o.accountId).catch(() => undefined);
      return 'SENT';
    } catch (e: any) {
      const msg = String(e?.message ?? e).slice(0, 300);
      if (e instanceof BrokerRejected || e instanceof BrokerAuthError) {
        await this.finish(o.id, 'REJECTED', msg);
        if (e instanceof BrokerAuthError) await this.authExpired(a.connectionId, msg);
        await this.audit.log({ traceId: o.traceId, actor: `svc:executor-${workerEnv}`, action: 'order.rejected', target: o.id, accountId: o.accountId, env: o.env, data: { reason: msg } });
        return 'SENT';
      }
      await this.markUnknown(o.id, msg);
      return 'UNKNOWN';
    }
  }

  /** Any failure that is not a definite refusal lands here: freeze, tell the owner, never resend. */
  async markUnknown(orderId: string, msg: string) {
    const o = await this.db.order.findUniqueOrThrow({ where: { id: orderId } });
    if (!(await this.orders.transition(orderId, 'UNKNOWN', msg))) return;
    await this.db.account.update({ where: { id: o.accountId }, data: { frozen: true, frozenReason: 'UNKNOWN_ORDER' } });
    await this.audit.log({ traceId: o.traceId, actor: 'svc:executor', action: 'order.unknown', target: o.id, accountId: o.accountId, env: o.env, data: { reason: msg } });
    this.orders.changed({ ...o, status: 'UNKNOWN' });
    await this.notify.emit('order.unknown', await this.orders.vars(o), { accountId: o.accountId, link: `/orders?id=${o.id}` });
  }
  async authExpired(connectionId: string, reason: string) {
    const c = await this.db.brokerConnection.update({ where: { id: connectionId }, data: { status: 'AUTH_EXPIRED', statusReason: reason }, include: { accounts: true } });
    await this.db.mandate.updateMany({ where: { accountId: { in: c.accounts.map((a) => a.id) }, status: 'ACTIVE' }, data: { status: 'SUSPENDED', statusReason: 'BROKER_AUTH_EXPIRED' } });
    await this.notify.emit('broker.auth_expired', { name: c.name }, { link: '/brokers' });
  }
  private async mandateUsed(o: Order, result: string) { await this.notify.emit('mandate.used', await this.orders.vars(o, { result }), { accountId: o.accountId, link: `/orders?id=${o.id}` }); }

  private async finish(id: string, to: 'FILLED' | 'REJECTED' | 'CANCELED' | 'EXPIRED', reason?: string) {
    if (!(await this.orders.transition(id, to, reason))) return;
    const o = await this.db.order.findUniqueOrThrow({ where: { id } });
    this.orders.changed(o);
    if (o.replacement) await this.replace(o);
    if (o.mandateId && !o.protective) await this.mandateUsed(o, to === 'FILLED' ? 'نُفّذ' : `${to}${reason ? `: ${reason}` : ''}`);
    if (to === 'FILLED') await this.notify.emit('order.filled', await this.orders.vars(o), { accountId: o.accountId, link: `/orders?id=${id}` });
    if (to === 'REJECTED') await this.notify.emit('order.rejected', await this.orders.vars(o), { accountId: o.accountId, link: `/orders?id=${id}` });
  }

  /** A failure here must not disturb the books. The sweep tries again until the change is too old. */
  private async replace(o: Order) { try { await this.orders.replace(o.id, await this.authz.principal((o.replacement as any).by)); } catch (e: any) { console.error('replacement order', o.id, e?.message); } }

  /** Books executions, each exactly once, then aligns the status with what the broker reports. */
  async applyExecutions(accountId: string, list: BrokerExecution[]) {
    let applied = 0;
    for (const e of list) {
      const o = await this.db.order.findFirst({ where: { accountId, ...(e.clientOrderId ? { clientOrderId: e.clientOrderId } : { brokerOrderId: e.brokerOrderId }) }, include: { instrument: { include: { exchange: true } }, account: true } });
      if (!o) continue;
      const ok = await this.db.$transaction(async (tx) => {
        await this.db.lockAccount(tx, accountId);
        const cur = await tx.order.findUniqueOrThrow({ where: { id: o.id }, include: { instrument: { include: { exchange: true } }, account: true } });
        const fresh = await this.books.applyExecution(tx, cur, e);
        if (fresh) await this.audit.log({ traceId: o.traceId, actor: 'svc:books', action: 'execution.booked', target: o.id, accountId, env: o.env, data: { execId: e.execId, qty: e.qty, price: e.price, commission: e.commission } }, tx);
        return fresh;
      });
      if (ok) applied++;
    }
    return applied;
  }
  async applyBroker(orderId: string, b: BrokerOrder) {
    const o = await this.db.order.findUniqueOrThrow({ where: { id: orderId } });
    if (!o.brokerOrderId) await this.db.order.update({ where: { id: orderId }, data: { brokerOrderId: b.brokerOrderId } });
    // "Filled" is only shown once the matching executions are booked.
    if (b.status === 'FILLED') {
      if (D(o.filledQty).gte(D(b.filledQty))) await this.finish(orderId, 'FILLED');
      else await this.orders.transition(orderId, D(o.filledQty).gt(0) ? 'PARTIALLY_FILLED' : 'ACCEPTED', 'waiting for execution reports');
    } else if (b.status === 'REJECTED' || b.status === 'CANCELED' || b.status === 'EXPIRED') {
      if (D(o.filledQty).gte(D(b.filledQty))) await this.finish(orderId, b.status, b.reason);
    } else if (!(o.status === 'CANCEL_REQUESTED')) await this.orders.transition(orderId, b.status);
    this.orders.changed(await this.db.order.findUniqueOrThrow({ where: { id: orderId } }));
  }

  /** Follows every order that may be alive at the broker, including the unknown ones. */
  async syncAccount(accountId: string): Promise<{ checked: number; unknown: number }> {
    const open = await this.db.order.findMany({ where: { accountId, status: { in: AT_BROKER } }, orderBy: { sentAt: 'asc' } });
    if (!open.length) return { checked: 0, unknown: 0 };
    const { adapter, account, connection } = await this.brokers.forAccount(accountId, 'read');
    try {
      const execs = await adapter.executions(account.externalId, new Date((open[0].sentAt ?? open[0].createdAt).getTime() - 60_000));
      await this.applyExecutions(accountId, execs);
      for (const o of open) {
        if (o.status === 'SENDING' && Date.now() - (o.sentAt?.getTime() ?? 0) < 30_000) continue; // still inside the sending call
        const b = await adapter.orderByClientId(account.externalId, o.clientOrderId);
        if (b) {
          await this.applyBroker(o.id, b);
          // The broker's own number was missing until now, so its executions could not be matched before.
          if (!o.brokerOrderId && (await this.applyExecutions(accountId, execs.filter((e) => e.brokerOrderId === b.brokerOrderId)))) await this.applyBroker(o.id, b);
        }
        else {
          if (o.status !== 'UNKNOWN') await this.markUnknown(o.id, 'the broker does not list this order');
          await this.db.orderEvent.create({ data: { orderId: o.id, status: 'UNKNOWN', detail: 'BROKER_STATES_NO_SUCH_ORDER' } });
        }
      }
      const unknown = await this.db.order.count({ where: { accountId, status: 'UNKNOWN' } });
      if (!unknown) await this.db.account.updateMany({ where: { id: accountId, frozenReason: 'UNKNOWN_ORDER' }, data: { frozen: false, frozenReason: null } });
      return { checked: open.length, unknown };
    } catch (e) {
      if (e instanceof BrokerAuthError && connection.status !== 'AUTH_EXPIRED') await this.authExpired(connection.id, e.message);
      throw e;
    }
  }

  /** The owner closes an unknown order, and only after the broker itself states that it does not exist. */
  async resolveUnknown(orderId: string, actor: string, traceId: string) {
    const o = await this.db.order.findUniqueOrThrow({ where: { id: orderId } });
    await this.syncAccount(o.accountId);
    const cur = await this.db.order.findUniqueOrThrow({ where: { id: orderId } });
    if (cur.status !== 'UNKNOWN') return cur;
    await this.finish(orderId, 'REJECTED', 'لم يصل إلى الوسيط (أكده الوسيط والمالك)');
    await this.audit.log({ traceId, actor, action: 'order.resolved_not_at_broker', target: orderId, accountId: o.accountId, env: o.env });
    if (!(await this.db.order.count({ where: { accountId: o.accountId, status: 'UNKNOWN' } }))) await this.db.account.updateMany({ where: { id: o.accountId, frozenReason: 'UNKNOWN_ORDER' }, data: { frozen: false, frozenReason: null } });
    return this.db.order.findUniqueOrThrow({ where: { id: orderId } });
  }

  /** Recovery after a crash or a Redis loss. Queued orders are queued again; an order caught mid-send becomes unknown. */
  async sweep(env: TradingEnv, push: (id: string) => Promise<unknown>) {
    const pol = await this.settings.get('execution.policy');
    for (const o of await this.db.order.findMany({ where: { env, status: 'QUEUED', updatedAt: { lt: new Date(Date.now() - 5000) } }, take: 100 })) await push(o.id);
    for (const o of await this.db.order.findMany({ where: { env, status: 'SENDING', sentAt: { lt: new Date(Date.now() - 60_000) } } })) await this.markUnknown(o.id, 'the worker stopped while sending');
    // A change whose old order is already over, but whose new order was not made because the process stopped.
    for (const o of await this.db.order.findMany({ where: { env, status: { in: TERMINAL }, replacement: { not: Prisma.DbNull }, updatedAt: { lt: new Date(Date.now() - 5000) } }, take: 100 })) await this.replace(o);
    for (const o of await this.db.order.findMany({ where: { env, status: 'PENDING_APPROVAL', createdAt: { lt: new Date(Date.now() - pol.approvalTtlSec * 1000) } } })) await this.orders.transition(o.id, 'EXPIRED', 'approval deadline passed');
  }
}
