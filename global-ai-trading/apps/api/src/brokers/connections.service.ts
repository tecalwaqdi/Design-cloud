import { Injectable } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Books } from '../accounting/books.service.js';
import { Reconciler } from '../accounting/reconcile.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { sha256 } from '../domain/crypto.js';
import { D } from '../domain/decimal.js';
import { Halts } from '../halt/halt.service.js';
import { BrokerAuthError } from './adapter.js';
import { ADAPTER_ENVS, Brokers } from './registry.service.js';

/** Conservative starting limits, scaled to the capital the owner entered. */
export const defaultLimits = (capital: string, currency: string) => {
  const c = D(capital), pct = (p: number) => c.mul(p).div(100).toFixed(2);
  return { currency, capital, maxOrderValue: pct(10), maxPositionValue: pct(20), maxGrossExposure: pct(80), maxConcentrationPct: '25', maxOpenOrders: 10, maxOrdersPerDay: 100, maxDailyLoss: pct(3), maxWeeklyLoss: pct(6), maxMonthlyLoss: pct(10), maxDrawdownPct: '15', maxSpreadBps: 50, maxSlippageBps: 50, allowInstruments: [], blockInstruments: [] };
};

@Injectable()
export class Connections {
  constructor(private db: Db, private audit: Audit, private vault: Vault, private brokers: Brokers, private rec: Reconciler, private books: Books, private halts: Halts) {}

  /** A complete virtual account: no key, no network, no outside company. */
  async createSim(i: { name: string; currency: string; cash: Record<string, string>; capital: string; tradingHours: 'ALWAYS' | 'EXCHANGE'; fees: { pct?: number; perOrder?: number; min?: number } }, actor: string, traceId: string) {
    const id = randomUUID();
    const a = await this.db.$transaction(async (tx) => {
      await tx.simAccount.create({ data: { id, currency: i.currency, cash: i.cash } });
      const c = await tx.brokerConnection.create({ data: { brokerId: 'SIM', name: i.name, env: 'SIMULATION', method: 'LOCAL', status: 'OK', config: { simAccountId: id }, lastTestAt: new Date() } });
      return tx.account.create({ data: {
        connectionId: c.id, env: 'SIMULATION', externalId: id, identityHash: sha256(`SIM:${id}`), name: i.name, baseCurrency: i.currency, readOnly: false, tradingHours: i.tradingHours, feeModel: i.fees, lastReconciledAt: new Date(), lastReconcileOk: true,
        cash: { create: Object.entries(i.cash).map(([currency, v]) => ({ currency, total: v, settled: v })) }, limits: { create: { ...defaultLimits(i.capital, i.currency), approvedBy: actor } } } });
    });
    for (const [currency, v] of Object.entries(i.cash)) await this.db.ledgerEntry.create({ data: { accountId: a.id, kind: 'DEPOSIT', currency, amount: v, note: 'رأس مال افتراضي', dedupeKey: `sim-open:${a.id}:${currency}` } });
    await this.books.snapshot(a.id);
    await this.audit.log({ traceId, actor, action: 'account.create_sim', target: a.id, accountId: a.id, env: 'SIMULATION', data: i });
    return a;
  }

  async create(i: { brokerId: string; name: string; env: TradingEnv; method: 'REST' | 'TWS' | 'MCP' | 'BROWSER' | 'MANUAL'; config?: any; readSecretId?: string; tradeSecretId?: string }, actor: string, traceId: string) {
    const b = await this.db.brokerProfile.findUnique({ where: { id: i.brokerId } });
    if (!b || !b.enabled) throw notFound('broker');
    if (i.env === 'SIMULATION') throw new AppError('ENV_NOT_SUPPORTED', 422);
    const key = i.method === 'MCP' ? 'MCP' : ['BROWSER', 'MANUAL'].includes(i.method) ? 'PENDING' : b.adapterKey;
    if (!(ADAPTER_ENVS[key] ?? []).includes(i.env)) throw new AppError('ENV_NOT_SUPPORTED', 422, { broker: b.id, env: i.env });
    for (const [id, kind] of [[i.readSecretId, 'BROKER_READ'], [i.tradeSecretId, 'BROKER_TRADE']] as const) {
      if (!id) continue;
      const s = await this.db.secret.findUnique({ where: { id } });
      if (!s || s.kind !== kind || s.env !== i.env || s.disabledAt) throw new AppError('SECRET_NOT_SUITABLE', 422, { expected: { kind, env: i.env } });
    }
    const c = await this.db.brokerConnection.create({ data: { brokerId: i.brokerId, name: i.name, env: i.env, method: i.method, config: i.config ?? {}, readSecretId: i.readSecretId, tradeSecretId: i.tradeSecretId } });
    await this.audit.log({ traceId, actor, action: 'connection.create', target: c.id, env: c.env, data: { brokerId: c.brokerId, method: c.method } });
    return c;
  }

  async test(id: string, actor: string, traceId: string) {
    const c = await this.db.brokerConnection.findUnique({ where: { id }, include: { accounts: { take: 1 } } });
    if (!c) throw notFound('connection');
    let r: { ok: boolean; detail: string; latencyMs: number }, caps = null, auth = false;
    try {
      const a = await this.brokers.adapter(c, 'read', c.env, c.accounts[0]);
      r = await a.test();
      caps = await a.capabilities();
    } catch (e: any) { auth = e instanceof BrokerAuthError; r = { ok: false, detail: String(e?.detail ?? e?.message ?? e).slice(0, 300), latencyMs: 0 }; }
    await this.db.brokerConnection.update({ where: { id }, data: { status: r.ok ? 'OK' : auth ? 'AUTH_EXPIRED' : c.method === 'MANUAL' || c.method === 'BROWSER' ? 'NEW' : 'DEGRADED', statusReason: r.ok ? null : r.detail, capabilities: caps as any, lastTestAt: new Date() } });
    for (const s of [c.readSecretId, c.tradeSecretId]) if (s) await this.db.secret.update({ where: { id: s }, data: { lastTestAt: new Date(), lastTestResult: r.ok ? 'OK' : 'FAILED' } });
    await this.audit.log({ traceId, actor, action: 'connection.test', target: id, env: c.env, data: r });
    return { ...r, capabilities: caps };
  }

  /** Brings in the accounts behind a connection. They start read only, whatever the key allows. */
  async importAccounts(id: string, actor: string, traceId: string) {
    const c = await this.db.brokerConnection.findUnique({ where: { id } });
    if (!c) throw notFound('connection');
    const found = await (await this.brokers.adapter(c, 'read', c.env)).accounts();
    const out = [];
    for (const f of found) {
      if (f.env !== c.env) throw new AppError('ENV_MISMATCH', 409, { account: f.env, connection: c.env });
      const identityHash = sha256(`${c.brokerId}:${f.externalId}`);
      const mine = await this.db.account.findFirst({ where: { connectionId: id, externalId: f.externalId } });
      if (mine) { out.push(mine); continue; }
      // The same outside account through a second link is kept, but never counted or traded twice.
      const twin = await this.db.account.findFirst({ where: { identityHash, archivedAt: null, duplicateOfId: null } });
      const a = await this.db.account.create({ data: { connectionId: id, env: c.env, externalId: f.externalId, identityHash, duplicateOfId: twin?.id, name: f.name, baseCurrency: f.currency, readOnly: true } });
      await this.audit.log({ traceId, actor, action: 'account.import', target: a.id, accountId: a.id, env: a.env, data: { duplicateOf: twin?.id ?? null } });
      if (!twin) {
        try { await this.rec.adopt(a.id, actor, traceId, true); await this.books.snapshot(a.id); } catch { /* the reconciliation state shows the failure */ }
      }
      out.push(await this.db.account.findUniqueOrThrow({ where: { id: a.id } }));
    }
    // An instrument held at the broker is linked to its broker id for later orders.
    if (c.brokerId === 'ALPACA') await this.db.dataSource.update({ where: { id: 'ALPACA_IEX' }, data: { connectionId: id, enabled: true } });
    return out;
  }

  /** Turning trading on for a paper account. A live account has its own path with a readiness list. */
  async enableTrading(accountId: string, capital: string, actor: string, traceId: string) {
    const a = await this.db.account.findUnique({ where: { id: accountId }, include: { connection: { include: { broker: true } }, limits: true } });
    if (!a) throw notFound('account');
    if (a.env === 'LIVE') throw new AppError('USE_LIVE_READINESS', 409);
    if (a.duplicateOfId) throw new AppError('DUPLICATE_ACCOUNT_LINK', 409);
    if (a.connection.broker.adapterKey === 'PENDING' || ['MCP', 'MANUAL', 'BROWSER'].includes(a.connection.method)) throw new AppError('BROKER_CANNOT_TRADE', 409);
    if (a.connection.method === 'REST' && !a.connection.tradeSecretId) throw new AppError('NO_TRADE_KEY', 409);
    if (!a.lastReconcileOk) throw new AppError('RECONCILE_FIRST', 409);
    if (!a.limits) await this.db.riskLimits.create({ data: { accountId, ...defaultLimits(capital, a.baseCurrency), approvedBy: actor } });
    const r = await this.db.account.update({ where: { id: accountId }, data: { readOnly: false } });
    await this.audit.log({ traceId, actor, action: 'account.trading_enabled', target: accountId, accountId, env: a.env });
    return r;
  }
  async setReadOnly(accountId: string, actor: string, traceId: string) {
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      const r = await tx.account.update({ where: { id: accountId }, data: { readOnly: true, liveEnabledAt: null, liveEnabledBy: null } });
      await this.audit.log({ traceId, actor, action: 'account.read_only', target: accountId, accountId, env: r.env }, tx);
      return r;
    });
  }
  async renew(id: string, i: { readSecretId?: string; tradeSecretId?: string }, actor: string, traceId: string) {
    const c = await this.db.brokerConnection.findUniqueOrThrow({ where: { id } });
    for (const s of [i.readSecretId, i.tradeSecretId]) if (s) { const x = await this.db.secret.findUnique({ where: { id: s } }); if (!x || x.env !== c.env || x.disabledAt) throw new AppError('SECRET_NOT_SUITABLE', 422); }
    await this.db.brokerConnection.update({ where: { id }, data: { readSecretId: i.readSecretId ?? c.readSecretId, tradeSecretId: i.tradeSecretId ?? c.tradeSecretId } });
    await this.audit.log({ traceId, actor, action: 'connection.renew', target: id, env: c.env });
    return this.test(id, actor, traceId);
  }
  async setStatus(id: string, to: 'DISABLED' | 'DELETED' | 'NEW', actor: string, traceId: string) {
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      if (to === 'DELETED') {
        const alive = await tx.order.count({ where: { account: { connectionId: id }, status: { in: ['SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } } });
        if (alive) throw new AppError('OPEN_ORDERS_AT_BROKER', 409, { count: alive });
        await tx.account.updateMany({ where: { connectionId: id }, data: { archivedAt: new Date(), readOnly: true, liveEnabledAt: null } });
        await tx.mandate.updateMany({ where: { accountId: { in: (await tx.account.findMany({ where: { connectionId: id } })).map((a) => a.id) }, status: { not: 'REVOKED' } }, data: { status: 'REVOKED', statusReason: 'CONNECTION_DELETED', revokedAt: new Date(), revokedBy: actor } });
      }
      const r = await tx.brokerConnection.update({ where: { id }, data: { status: to, statusReason: null } });
      await this.audit.log({ traceId, actor, action: `connection.${to.toLowerCase()}`, target: id, env: r.env }, tx);
      return r;
    });
  }

  // ── Real money (18) ──
  async liveReadiness(accountId: string) {
    const a = await this.db.account.findUnique({ where: { id: accountId }, include: { connection: { include: { broker: true } }, limits: true } });
    if (!a) throw notFound('account');
    const owner = await this.db.user.findFirst({ where: { isOwner: true } });
    const day = new Date(Date.now() - 86400_000), week = new Date(Date.now() - 7 * 86400_000);
    const facts = a.connection.broker.facts as any[];
    const [paper, halted, chan, src, backup, unknown] = await Promise.all([
      this.db.order.count({ where: { env: 'PAPER', status: 'FILLED', account: { connection: { brokerId: a.connection.brokerId } } } }),
      this.db.halt.findFirst({ where: { scope: { in: ['ALL', 'ACCOUNT'] }, releasedAt: { not: null }, activatedAt: { gt: week } } }),
      this.db.notificationChannel.count({ where: { enabled: true, lastTestResult: 'OK' } }),
      this.db.dataSource.count({ where: { id: { notIn: ['SIM', 'CSV'] }, enabled: true, lastOkAt: { gt: day } } }),
      this.db.backup.count({ where: { restoreTestedAt: { gt: week } } }), this.db.order.count({ where: { accountId, status: 'UNKNOWN' } })]);
    const item = (key: string, ok: boolean, label: string, why: string) => ({ key, ok, label, why: ok ? null : why });
    const items = [
      item('ENV', a.env === 'LIVE', 'حساب حقيقي منفصل عن التجريبي', 'هذا الحساب ليس في بيئة الحقيقي.'),
      item('DEPLOY', process.env.DEPLOY_ENV === 'production', 'بيئة إنتاج', 'النظام يعمل الآن في بيئة تطوير أو اختبار، والتداول الحقيقي ممنوع فيها.'),
      item('ELIGIBILITY', facts.some((f) => f.key === 'account_eligibility' && f.status === 'CONFIRMED_FOR_ACCOUNT' && f.accountId === accountId), 'أهلية الحساب مؤكدة من الوسيط', 'أكّد أهلية حسابك وصلاحيات الأتمتة لدى الوسيط ثم سجّل التأكيد في دليل الوسطاء.'),
      item('CONNECTION', a.connection.status === 'OK' && !!(a.connection.capabilities as any)?.trade, 'الاتصال وصلاحية التنفيذ', 'اختبر الاتصال وتأكد من صلاحية التداول.'),
      item('PRICES', src > 0, 'أسعار لحظية حديثة', 'لا يوجد مصدر أسعار حي نجح خلال آخر 24 ساعة.'),
      item('RECONCILE', !!a.lastReconcileOk && !!a.lastReconciledAt && a.lastReconciledAt > new Date(Date.now() - 3600_000) && !unknown, 'مطابقة ناجحة خلال آخر ساعة', 'نفّذ مطابقة ناجحة دون أوامر مجهولة.'),
      item('LIMITS', !!a.limits, 'حدود المخاطر معتمدة', 'اعتمد حدود المخاطر لهذا الحساب.'),
      item('PAPER_TESTS', paper >= 10, 'اختبارات تجريبية لدى الوسيط نفسه', `نُفّذ ${paper} من 10 أوامر تجريبية مطلوبة لدى هذا الوسيط.`),
      item('HALT_DRILL', !!halted, 'تجربة الإيقاف والاستئناف خلال أسبوع', 'جرّب الإيقاف الطارئ ثم الاستئناف.'),
      item('ALERTS', chan > 0, 'قناة تنبيه خارجية مختبرة', 'أضف قناة Telegram أو بريد أو Push واختبرها.'),
      item('BACKUP', backup > 0, 'اختبار استعادة نسخة احتياطية', 'نفّذ اختبار استعادة خلال آخر أسبوع.'),
      item('TOTP', !!owner?.totpEnabled, 'المصادقة الثنائية للمالك', 'فعّل المصادقة الثنائية.'),
      item('NOT_HALTED', !(await this.halts.state({ accountId, brokerId: a.connection.brokerId })).full, 'لا يوجد إيقاف نشط', 'يوجد إيقاف نشط.'),
    ];
    return { accountId, env: a.env, enabled: !!a.liveEnabledAt, ready: items.every((x) => x.ok), items };
  }
  /** Enabling creates no order and replays nothing: signals and orders of other environments are not even read here. */
  async enableLive(accountId: string, confirm: string, actor: string, traceId: string) {
    const r = await this.liveReadiness(accountId);
    if (!r.ready) throw new AppError('NOT_READY', 409, r.items.filter((x) => !x.ok).map((x) => x.key));
    const a = await this.db.account.findUniqueOrThrow({ where: { id: accountId } });
    if (confirm !== a.name) throw new AppError('CONFIRMATION_MISMATCH', 422);
    const row = await this.db.account.update({ where: { id: accountId }, data: { readOnly: false, liveEnabledAt: new Date(), liveEnabledBy: actor } });
    await this.audit.log({ traceId, actor, action: 'account.live_enabled', target: accountId, accountId, env: 'LIVE', data: { readiness: r.items } });
    return row;
  }
}
