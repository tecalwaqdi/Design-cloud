import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db, Tx } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { NOT_SENT } from '../domain/order-state.js';
import { Principal } from '../domain/permissions.js';
import { D } from '../domain/decimal.js';

export interface MandateInput { accountId: string; mic: string; instrumentIds: string[]; strategyVersionId: string; budget: string; maxOrderValue: string; maxOrdersPerDay: number; allowedSides: ('BUY' | 'SELL')[] }

/** Standing authority for automatic orders (section 14). It never exists by default and never widens by itself. */
@Injectable()
export class Mandates {
  constructor(private db: Db, private audit: Audit, private bus: RedisBus) {}

  async grant(i: MandateInput, owner: Principal, traceId: string) {
    if (!owner.isOwner) throw new AppError('OWNER_ONLY', 403);
    const [a, v, ins, limits] = await Promise.all([
      this.db.account.findUnique({ where: { id: i.accountId }, include: { connection: { include: { broker: true } } } }),
      this.db.strategyVersion.findUnique({ where: { id: i.strategyVersionId }, include: { strategy: true } }),
      this.db.instrument.findMany({ where: { id: { in: i.instrumentIds } } }), this.db.riskLimits.findUnique({ where: { accountId: i.accountId } })]);
    if (!a || !v) throw notFound(a ? 'version' : 'account');
    if (v.status !== 'APPROVED') throw new AppError('STRATEGY_VERSION_NOT_APPROVED', 409);
    if (v.strategy.educational && a.env !== 'SIMULATION') throw new AppError('EDUCATIONAL_ONLY', 409);
    if (a.readOnly) throw new AppError('ACCOUNT_READ_ONLY', 409);
    if (a.connection.broker.adapterKey === 'PENDING') throw new AppError('BROKER_CANNOT_TRADE', 409);
    if (a.env === 'LIVE' && !a.liveEnabledAt) throw new AppError('LIVE_NOT_ENABLED', 409);
    if (!limits) throw new AppError('NO_RISK_LIMITS', 409);
    if (!ins.length || ins.length !== new Set(i.instrumentIds).size || ins.some((x) => x.mic !== i.mic || !x.tradable)) throw new AppError('MANDATE_INSTRUMENTS_INVALID', 422);
    if (D(i.budget).gt(D(limits.capital)) || D(i.maxOrderValue).gt(D(limits.maxOrderValue)) || D(i.maxOrderValue).gt(D(i.budget)) || !D(i.maxOrderValue).gt(0)) throw new AppError('MANDATE_EXCEEDS_LIMITS', 422, { capital: limits.capital, maxOrderValue: limits.maxOrderValue });
    // A trading key that can also withdraw is refused at creation; this repeats the rule for the automatic path.
    if (a.connection.tradeSecretId) { const s = await this.db.secret.findUnique({ where: { id: a.connection.tradeSecretId } }); if (s?.canTransfer) throw new AppError('SECRET_ALLOWS_TRANSFER', 409); }
    return this.db.$transaction(async (tx) => {
      const m = await tx.mandate.create({ data: { ownerId: owner.id, ownerName: owner.name, accountId: a.id, brokerId: a.connection.brokerId, env: a.env, mic: i.mic, instrumentIds: i.instrumentIds, strategyVersionId: v.id, contentHash: v.contentHash, budget: i.budget, maxOrderValue: i.maxOrderValue, maxOrdersPerDay: i.maxOrdersPerDay, currency: a.baseCurrency, allowedSides: i.allowedSides } });
      await this.audit.log({ traceId, actor: owner.id, action: 'mandate.grant', target: m.id, accountId: a.id, env: a.env, data: { ...i, broker: a.connection.brokerId, version: v.version, contentHash: v.contentHash } }, tx);
      return m;
    });
  }

  /** Withdraws the authority. When this returns, nothing under the mandate that was still waiting can be sent. */
  async revoke(where: { id?: string; ownerId?: string; accountId?: string }, actor: string, reason: string, traceId: string, outer?: Tx) {
    const go = async (tx: Tx) => {
      await this.db.gateExclusive(tx);
      const list = await tx.mandate.findMany({ where: { ...where, status: { not: 'REVOKED' } } });
      const ids = list.map((m) => m.id);
      await tx.mandate.updateMany({ where: { id: { in: ids } }, data: { status: 'REVOKED', statusReason: reason, revokedAt: new Date(), revokedBy: actor } });
      const waiting = await tx.order.findMany({ where: { mandateId: { in: ids }, status: { in: NOT_SENT } }, select: { id: true } });
      const w = waiting.map((o) => o.id);
      await tx.order.updateMany({ where: { id: { in: w } }, data: { status: 'BLOCKED', statusReason: 'MANDATE_REVOKED' } });
      await tx.orderEvent.createMany({ data: w.map((orderId) => ({ orderId, status: 'BLOCKED' as const, detail: 'MANDATE_REVOKED' })) });
      await tx.riskReservation.deleteMany({ where: { orderId: { in: w } } });
      const atBroker = await tx.order.count({ where: { mandateId: { in: ids }, status: { in: ['SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } } });
      for (const m of list) await this.audit.log({ traceId, actor, action: 'mandate.revoke', target: m.id, accountId: m.accountId, env: m.env, data: { reason, blockedBeforeSending: w.length, stillAtBroker: atBroker } }, tx);
      return { revoked: ids.length, blockedBeforeSending: w.length, stillAtBroker: atBroker };
    };
    const r = outer ? await go(outer) : await this.db.$transaction(go);
    this.bus.publish({ type: 'mandate' });
    return r;
  }
}
