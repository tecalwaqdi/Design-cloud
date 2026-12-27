import { Injectable } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError, notFound } from '../core/errors.js';
import { Db, Tx } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { AT_BROKER, NOT_SENT } from '../domain/order-state.js';
import { Notifier } from '../notify/notifier.service.js';

export type HaltScope = 'ALL' | 'BROKER' | 'ACCOUNT' | 'MARKET' | 'STRATEGY' | 'AGENT';
export interface HaltTarget { accountId?: string; brokerId?: string; mic?: string; strategyId?: string; agentId?: string }
export interface HaltState { full: boolean; reduceOnly: boolean; reasons: { id: string; scope: string; kind: string; reason: string }[] }

@Injectable()
export class Halts {
  constructor(private db: Db, private audit: Audit, private notify: Notifier, private bus: RedisBus) {}

  /** Reads the database and the emergency file, which can be created with no working web panel, API or database. */
  async state(t: HaltTarget, tx: Tx = this.db): Promise<HaltState> {
    const ids: Record<string, string | undefined> = { BROKER: t.brokerId, ACCOUNT: t.accountId, MARKET: t.mic, STRATEGY: t.strategyId, AGENT: t.agentId };
    const rows = (await tx.halt.findMany({ where: { releasedAt: null } })).filter((h) => h.scope === 'ALL' || (ids[h.scope] !== undefined && h.targetId === ids[h.scope]));
    const reasons = rows.map((h) => ({ id: h.id, scope: h.scope, kind: h.kind, reason: h.reason }));
    if (existsSync(config().HALT_FILE)) reasons.push({ id: 'FILE', scope: 'ALL', kind: 'FULL', reason: 'ملف الإيقاف على السيرفر' });
    return { full: reasons.some((r) => r.kind === 'FULL'), reduceOnly: reasons.some((r) => r.kind === 'REDUCE_ONLY'), reasons };
  }

  async activate(i: { scope: HaltScope; targetId?: string; kind?: 'FULL' | 'REDUCE_ONLY'; reason: string; cause: string }, actor: string, traceId: string) {
    const targetId = i.scope === 'ALL' ? '*' : i.targetId;
    if (!targetId) throw new AppError('TARGET_REQUIRED', 422);
    const kind = i.kind ?? 'FULL';
    const row = await this.db.urgent(() => this.db.$transaction(async (tx) => {
      // Waits for any order that is leaving right now, then closes the gate for everything behind it.
      await this.db.gateExclusive(tx);
      const halt = await tx.halt.create({ data: { scope: i.scope, targetId, kind, reason: i.reason, cause: i.cause, activatedBy: actor } });
      const where = i.scope === 'ALL' ? {} : i.scope === 'ACCOUNT' ? { accountId: targetId } : i.scope === 'BROKER' ? { account: { connection: { brokerId: targetId } } } : i.scope === 'MARKET' ? { instrument: { mic: targetId } } : i.scope === 'STRATEGY' ? { mandate: { strategyVersion: { strategyId: targetId } } } : { id: '__none__' };
      const queued = await tx.order.findMany({ where: { ...where, status: { in: NOT_SENT }, ...(kind === 'REDUCE_ONLY' ? { side: 'BUY' as const } : {}) }, select: { id: true } });
      const ids = queued.map((q) => q.id);
      await tx.order.updateMany({ where: { id: { in: ids } }, data: { status: 'BLOCKED', statusReason: 'HALTED' } });
      await tx.orderEvent.createMany({ data: ids.map((orderId) => ({ orderId, status: 'BLOCKED' as const, detail: `HALT ${halt.id}` })) });
      await tx.riskReservation.deleteMany({ where: { orderId: { in: ids } } });
      const atBroker = await tx.order.findMany({ where: { ...where, status: { in: AT_BROKER } }, select: { id: true, status: true, protective: true } });
      const result = { blockedBeforeSending: ids.length, stillAtBroker: atBroker.filter((o) => o.status !== 'UNKNOWN' && !o.protective).length, protectionStillActive: atBroker.filter((o) => o.protective && o.status !== 'UNKNOWN').length, unknown: atBroker.filter((o) => o.status === 'UNKNOWN').length, positionsClosed: 0 };
      const saved = await tx.halt.update({ where: { id: halt.id }, data: { result } });
      await this.audit.log({ traceId, actor, action: 'halt.activate', target: halt.id, accountId: i.scope === 'ACCOUNT' ? targetId : null, data: { ...i, result } }, tx);
      return saved;
    }));
    this.bus.publish({ type: 'halt', data: { id: row.id } });
    await this.notify.emit('halt.activated', { scope: i.scope === 'ALL' ? 'الكل' : `${i.scope}`, reason: i.reason }, { link: '/halt' });
    return row;
  }

  /** Release needs the owner. Accounts must have passed a reconciliation that is newer than the halt. */
  async release(id: string, actor: string, traceId: string) {
    const h = await this.db.halt.findUnique({ where: { id } });
    if (!h) throw notFound('halt');
    if (h.releasedAt) return h;
    if (existsSync(config().HALT_FILE)) throw new AppError('HALT_FILE_PRESENT', 409);
    const where = h.scope === 'ACCOUNT' ? { id: h.targetId } : h.scope === 'BROKER' ? { connection: { brokerId: h.targetId } } : {};
    const accounts = await this.db.account.findMany({ where: { ...where, archivedAt: null, readOnly: false } });
    const pending = accounts.filter((a) => !a.lastReconcileOk || !a.lastReconciledAt || a.lastReconciledAt < h.activatedAt);
    if (pending.length) throw new AppError('RECONCILE_FIRST', 409, pending.map((a) => ({ id: a.id, name: a.name })));
    const r = await this.db.halt.update({ where: { id }, data: { releasedAt: new Date(), releasedBy: actor } });
    await this.audit.log({ traceId, actor, action: 'halt.release', target: id, data: { scope: h.scope, targetId: h.targetId } });
    this.bus.publish({ type: 'halt', data: { id } });
    return r;
  }
}
