import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { BrokerAuthError } from '../brokers/adapter.js';
import { Brokers } from '../brokers/registry.service.js';
import { D, Decimal } from '../domain/decimal.js';
import { Fx } from '../markets/fx.service.js';
import { Notifier } from '../notify/notifier.service.js';
import { Executor } from '../orders/executor.service.js';

export interface Diff { kind: 'CASH' | 'POSITION' | 'ORDER' | 'UNMAPPED'; key: string; ours: string; broker: string }

@Injectable()
export class Reconciler {
  constructor(private db: Db, private brokers: Brokers, private audit: Audit, private notify: Notifier, private exec: Executor, private fx: Fx) {}

  private async compare(accountId: string): Promise<{ diffs: Diff[]; broker: { cash: Map<string, { total: string; settled: string }>; pos: Map<string, { qty: string; avgCost?: string }> } }> {
    const { adapter, account, connection } = await this.brokers.forAccount(accountId, 'read');
    const [bal, pos, open] = [await adapter.balances(account.externalId), await adapter.positions(account.externalId), await adapter.openOrders(account.externalId)];
    const diffs: Diff[] = [];
    const ours = await this.db.account.findUniqueOrThrow({ where: { id: accountId }, include: { cash: true, positions: { include: { instrument: true } } } });
    const cash = new Map(bal.map((b) => [b.currency, b]));
    for (const cur of new Set([...cash.keys(), ...ours.cash.map((c) => c.currency)])) {
      const a = D(ours.cash.find((c) => c.currency === cur)?.total), b = D(cash.get(cur)?.total);
      if (a.minus(b).abs().gt(0.01)) diffs.push({ kind: 'CASH', key: cur, ours: a.toFixed(2), broker: b.toFixed(2) });
    }
    const map = new Map<string, { qty: string; avgCost?: string }>();
    for (const p of pos) {
      const id = (await this.db.brokerInstrument.findFirst({ where: { brokerId: connection.brokerId, externalId: p.externalInstrumentId } }))?.instrumentId
        ?? (await this.db.instrument.findUnique({ where: { id: p.externalInstrumentId } }))?.id
        ?? (p.mic ? (await this.db.instrument.findFirst({ where: { mic: p.mic, symbol: p.symbol } }))?.id : undefined);
      if (!id) { diffs.push({ kind: 'UNMAPPED', key: `${p.symbol}${p.mic ? `@${p.mic}` : ''}`, ours: '0', broker: p.qty }); continue; }
      map.set(id, { qty: p.qty, avgCost: p.avgCost });
    }
    for (const id of new Set([...map.keys(), ...ours.positions.filter((p) => !D(p.qty).isZero()).map((p) => p.instrumentId)])) {
      const mine = ours.positions.find((p) => p.instrumentId === id), a = D(mine?.qty), b = D(map.get(id)?.qty);
      if (!a.eq(b)) diffs.push({ kind: 'POSITION', key: mine?.instrument.symbol ?? id, ours: a.toString(), broker: b.toString() });
    }
    const known = new Set((await this.db.order.findMany({ where: { accountId, clientOrderId: { in: open.map((o) => o.clientOrderId) } }, select: { clientOrderId: true } })).map((o) => o.clientOrderId));
    for (const o of open) if (!known.has(o.clientOrderId)) diffs.push({ kind: 'ORDER', key: o.clientOrderId || o.brokerOrderId, ours: '—', broker: o.status });
    return { diffs, broker: { cash, pos: map } };
  }

  /** Compares our books with the broker. A difference freezes the account until the owner decides. */
  async run(accountId: string, trigger: string, traceId: string, actor = 'svc:reconciler') {
    const a = await this.db.account.findUniqueOrThrow({ where: { id: accountId }, include: { connection: true } });
    let r;
    try {
      await this.exec.syncAccount(accountId);
      r = await this.compare(accountId);
      // A fill can land between the two reads, so a difference is confirmed once more before it counts.
      if (r.diffs.length) { await new Promise((ok) => setTimeout(ok, a.env === 'SIMULATION' ? 50 : 1500)); await this.exec.syncAccount(accountId); r = await this.compare(accountId); }
    } catch (e: any) {
      if (e instanceof BrokerAuthError) { if (a.connection.status !== 'AUTH_EXPIRED') await this.exec.authExpired(a.connectionId, e.message); }
      else {
        if (a.connection.status === 'OK') await this.notify.emit('broker.down', { name: a.connection.name, reason: e?.message }, { link: '/brokers' });
        if (['OK', 'NEW'].includes(a.connection.status)) await this.db.brokerConnection.update({ where: { id: a.connectionId }, data: { status: 'DEGRADED', statusReason: String(e?.message ?? e).slice(0, 200) } });
      }
      await this.db.account.update({ where: { id: accountId }, data: { lastReconcileOk: false } });
      throw new AppError('BROKER_UNREACHABLE', 502, String(e?.message ?? e).slice(0, 200));
    }
    const unknown = await this.db.order.count({ where: { accountId, status: 'UNKNOWN' } });
    const ok = !r.diffs.length && !unknown;
    const row = await this.db.reconciliation.create({ data: { accountId, ok, diffs: r.diffs as any, trigger } });
    await this.db.account.update({ where: { id: accountId }, data: { lastReconciledAt: new Date(), lastReconcileOk: ok, ...(r.diffs.length ? { frozen: true, frozenReason: 'RECONCILE_DIFF' } : {}) } });
    if (ok) {
      await this.db.account.updateMany({ where: { id: accountId, frozenReason: { in: ['RECONCILE_DIFF'] } }, data: { frozen: false, frozenReason: null } });
      if (['DEGRADED', 'AUTH_EXPIRED', 'NEW'].includes(a.connection.status)) await this.db.brokerConnection.update({ where: { id: a.connectionId }, data: { status: 'OK', statusReason: null } });
      // Only a suspension caused by expired sign-in ends by itself. A revoked mandate never returns.
      await this.db.mandate.updateMany({ where: { accountId, status: 'SUSPENDED', statusReason: 'BROKER_AUTH_EXPIRED' }, data: { status: 'ACTIVE', statusReason: null } });
    } else if (r.diffs.length && !(a.frozen && a.frozenReason === 'RECONCILE_DIFF')) await this.notify.emit('reconcile.diff', { count: r.diffs.length, account: a.name }, { accountId, link: '/accounts' });
    await this.db.brokerConnection.update({ where: { id: a.connectionId }, data: { lastSyncAt: new Date() } });
    if (!ok || trigger !== 'schedule') await this.audit.log({ traceId, actor, action: 'account.reconciled', target: accountId, accountId, env: a.env, data: { ok, diffs: r.diffs, unknown } });
    return row;
  }

  /** The owner accepts the broker's record as correct. Every correction is written to the ledger. */
  async adopt(accountId: string, actor: string, traceId: string, first = false) {
    const { broker } = await this.compare(accountId);
    await this.db.$transaction(async (tx) => {
      await this.db.lockAccount(tx, accountId);
      const a = await tx.account.findUniqueOrThrow({ where: { id: accountId }, include: { cash: true, positions: true } });
      const stamp = Date.now();
      for (const cur of new Set([...broker.cash.keys(), ...a.cash.map((c) => c.currency)])) {
        const total = D(broker.cash.get(cur)?.total), old = D(a.cash.find((c) => c.currency === cur)?.total);
        const settled = Decimal.min(total, D(broker.cash.get(cur)?.settled));
        await tx.cashBalance.upsert({ where: { accountId_currency: { accountId, currency: cur } }, create: { accountId, currency: cur, total: total.toFixed(8), settled: settled.toFixed(8) }, update: { total: total.toFixed(8), settled: settled.toFixed(8) } });
        if (!total.eq(old)) await tx.ledgerEntry.create({ data: { accountId, kind: first ? 'DEPOSIT' : 'ADJUST', currency: cur, amount: total.minus(old).toFixed(8), note: 'opening or adopted broker balance', dedupeKey: `adopt:${accountId}:${cur}:${stamp}` } });
      }
      for (const id of new Set([...broker.pos.keys(), ...a.positions.map((p) => p.instrumentId)])) {
        const b = broker.pos.get(id), mine = a.positions.find((p) => p.instrumentId === id);
        if (D(b?.qty).eq(D(mine?.qty))) continue;
        const data = { qty: D(b?.qty).toString(), avgCost: b?.avgCost ? D(b.avgCost).toFixed(8) : D(mine?.avgCost).toFixed(8) };
        const i = await tx.instrument.findUniqueOrThrow({ where: { id } });
        const avgFx = (await this.fx.rate(i.currency, a.baseCurrency)).rate.toFixed(10);
        await tx.position.upsert({ where: { accountId_instrumentId: { accountId, instrumentId: id } }, create: { accountId, instrumentId: id, ...data, avgFx }, update: data });
        if (first && b) await tx.ledgerEntry.create({ data: { accountId, kind: 'DEPOSIT', currency: i.currency, amount: D(b.qty).mul(D(data.avgCost)).toFixed(8), instrumentId: id, note: 'opening position at cost', dedupeKey: `openpos:${accountId}:${id}:${stamp}` } });
      }
      await tx.reconciliation.updateMany({ where: { accountId, ok: false, resolvedAt: null }, data: { resolvedAt: new Date(), resolvedBy: actor } });
      await this.audit.log({ traceId, actor, action: 'account.broker_record_adopted', target: accountId, accountId, env: a.env }, tx);
    });
    return this.run(accountId, first ? 'import' : 'adopt', traceId, actor);
  }
}
