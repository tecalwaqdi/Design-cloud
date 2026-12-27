import { Body, Controller, Delete, Get, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Account, Prisma } from '@prisma/client';
import type { Response } from 'express';
import { z } from 'zod';
import { Books } from '../accounting/books.service.js';
import { Reconciler } from '../accounting/reconcile.service.js';
import { Connections } from '../brokers/connections.service.js';
import { Directory } from '../brokers/directory.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { D, ZERO } from '../domain/decimal.js';
import { MODES } from '../domain/modes.js';
import { accountScope, Permission } from '../domain/permissions.js';
import { CancelPending } from '../halt/cancel-pending.service.js';
import { Halts } from '../halt/halt.service.js';
import { Authz } from '../identity/authz.service.js';
import { Fx } from '../markets/fx.service.js';
import { MarketData } from '../markets/market-data.service.js';
import { Executor } from '../orders/executor.service.js';
import { Orders } from '../orders/orders.service.js';
import { ModesService, RiskLimitsService } from '../risk/limits.service.js';
import { Features } from '../settings/features.service.js';
import { Settings } from '../settings/settings.service.js';
import { Mandates } from '../strategies/mandates.service.js';
import { C, Ctx, Doc, DocQ, Perm, StepUp, Z, zDec } from './decorators.js';

const id = z.string().min(1).max(60), cur = z.string().regex(/^[A-Z]{3}$/), nm = z.string().trim().min(1).max(80), env = z.enum(['SIMULATION', 'PAPER', 'LIVE']);
const SimB = z.object({ name: nm, currency: cur, cash: z.record(cur, zDec).refine((c) => Object.keys(c).length > 0), capital: zDec, tradingHours: z.enum(['ALWAYS', 'EXCHANGE']), fees: z.object({ pct: z.number().min(0).max(5).optional(), perOrder: z.number().min(0).max(1000).optional(), min: z.number().min(0).max(1000).optional() }) });
const ConnB = z.object({ brokerId: id, name: nm, env, method: z.enum(['REST', 'TWS', 'MCP', 'BROWSER', 'MANUAL']), config: z.record(z.string().max(40), z.unknown()).optional(), readSecretId: id.optional(), tradeSecretId: id.optional() });
const RenewB = z.object({ readSecretId: id.optional(), tradeSecretId: id.optional() });
const FactB = z.object({ key: z.string().regex(/^[a-z_]{2,40}$/), value: z.string().trim().min(1).max(1000), status: z.enum(['DOCUMENTED', 'CONFIRMED_FOR_ACCOUNT', 'UNVERIFIED', 'UNAVAILABLE']), sourceUrl: z.string().max(500), checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), accountId: id.optional() });
const BrokerB = z.object({ id: z.string().regex(/^[A-Z][A-Z0-9_]{1,30}$/), name: nm, nameAr: nm });
const EnB = z.object({ enabled: z.boolean() });
const TradeB = z.object({ capital: zDec }), LiveB = z.object({ confirm: z.string().max(80) });
export const OrderB = z.object({ accountId: id, instrumentId: id, side: z.enum(['BUY', 'SELL']), type: z.enum(['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT']), tif: z.enum(['DAY', 'GTC', 'IOC', 'FOK']), qty: zDec, limitPrice: zDec.nullish(), stopPrice: zDec.nullish(), protective: z.boolean().optional(), requestId: z.string().min(8).max(80), asDraft: z.boolean().optional() });
const CancelB = z.object({ allowProtective: z.boolean().default(false) });
const ChangeB = z.object({ qty: zDec, limitPrice: zDec.nullish(), stopPrice: zDec.nullish(), allowProtective: z.boolean().default(false) });
const HaltB = z.object({ scope: z.enum(['ALL', 'BROKER', 'ACCOUNT', 'MARKET', 'STRATEGY', 'AGENT']), targetId: id.optional(), kind: z.enum(['FULL', 'REDUCE_ONLY']).optional(), reason: z.string().trim().max(300).default('') });
const CancelAllB = z.object({ accountIds: z.array(id).max(200).optional(), includeProtective: z.boolean().default(false) });
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable();
const LimitsB = z.object({ resetTimezone: z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat('en', { timeZone: t }); return true; } catch { return false; } }), capital: zDec, maxOrderValue: zDec, maxPositionValue: zDec, maxGrossExposure: zDec, maxConcentrationPct: zDec, maxOpenOrders: z.number().int().min(0).max(1000), maxOrdersPerDay: z.number().int().min(0).max(10000), maxDailyLoss: zDec, maxWeeklyLoss: zDec, maxMonthlyLoss: zDec, maxDrawdownPct: zDec, maxSpreadBps: z.number().int().min(1).max(5000), maxSlippageBps: z.number().int().min(1).max(5000), allowInstruments: z.array(id).max(500), blockInstruments: z.array(id).max(500), tradeFrom: hm, tradeTo: hm, allowShort: z.boolean(), allowMargin: z.boolean() });
const ModeB = z.object({ accountId: id, mic: id, strategyId: id, mode: z.enum(MODES) });
const MandateB = z.object({ accountId: id, mic: id, instrumentIds: z.array(id).min(1).max(100), strategyVersionId: id, budget: zDec, maxOrderValue: zDec, maxOrdersPerDay: z.number().int().min(1).max(500), allowedSides: z.array(z.enum(['BUY', 'SELL'])).min(1).max(2) });
const PortB = z.object({ name: nm, accountIds: z.array(id).max(100) });
const few = z.number().int().min(0).max(20).optional();
const FaultB = z.object({ faults: z.object({ rejectNext: few, timeoutAfterSend: few, timeoutBeforeSend: few, down: z.boolean().optional(), partialPct: z.number().min(0).max(100).optional(), duplicateReports: z.boolean().optional(), holdFills: z.boolean().optional(), authExpired: z.boolean().optional() }).strict() });

@ApiTags('brokers') @Controller('api')
export class BrokersController {
  constructor(private dir: Directory, private conn: Connections, private db: Db, private authz: Authz, private books: Books, private rec: Reconciler, private exec: Executor, private audit: Audit, private features: Features, private fx: Fx, private settings: Settings) {}
  private async account(c: Ctx, accountId: string, p: Permission): Promise<Account> { this.authz.require(c.principal, p, { accountId }); const a = await this.db.account.findUnique({ where: { id: accountId } }); if (!a) throw notFound('account'); return a; }
  private scoped(c: Ctx, p: Permission) { const s = accountScope(c.principal, p); return s === '*' ? {} : { id: { in: s } }; }

  @Perm('brokers:view') @Get('brokers') brokers() { return this.dir.list(); }
  @Perm('brokers:manage') @Doc(BrokerB) @Post('brokers') addBroker(@Body(new Z(BrokerB)) b: z.infer<typeof BrokerB>, @C() c: Ctx) { return this.dir.add(b, c.principal.id, c.traceId); }
  @Perm('brokers:manage') @Doc(FactB) @Put('brokers/:id/facts') fact(@Param('id') i: string, @Body(new Z(FactB)) b: z.infer<typeof FactB>, @C() c: Ctx) {
    // The confirmation feeds the live readiness list, so only the owner may give it.
    if (b.status === 'CONFIRMED_FOR_ACCOUNT' && !c.principal.isOwner) throw new AppError('OWNER_ONLY', 403);
    return this.dir.setFact(i, b, c.principal.id, c.traceId);
  }
  @Perm('brokers:manage') @Doc(EnB) @Put('brokers/:id/enabled') en(@Param('id') i: string, @Body(new Z(EnB)) b: z.infer<typeof EnB>, @C() c: Ctx) { return this.dir.setEnabled(i, b.enabled, c.principal.id, c.traceId); }

  @Perm('brokers:view') @Get('connections') connections() { return this.db.brokerConnection.findMany({ where: { status: { not: 'DELETED' } }, include: { broker: { select: { name: true, nameAr: true, adapterKey: true } }, accounts: { select: { id: true, name: true, archivedAt: true } } }, orderBy: { createdAt: 'asc' } }); }
  @Perm('brokers:manage') @StepUp() @Doc(ConnB) @Post('connections') create(@Body(new Z(ConnB)) b: z.infer<typeof ConnB>, @C() c: Ctx) { return this.conn.create(b, c.principal.id, c.traceId); }
  @Perm('brokers:manage') @Post('connections/:id/test') test(@Param('id') i: string, @C() c: Ctx) { return this.conn.test(i, c.principal.id, c.traceId); }
  @Perm('brokers:manage') @Post('connections/:id/import') import(@Param('id') i: string, @C() c: Ctx) { return this.conn.importAccounts(i, c.principal.id, c.traceId); }
  @Perm('brokers:manage') @StepUp() @Doc(RenewB) @Post('connections/:id/renew') renew(@Param('id') i: string, @Body(new Z(RenewB)) b: z.infer<typeof RenewB>, @C() c: Ctx) { return this.conn.renew(i, b, c.principal.id, c.traceId); }
  @Perm('brokers:manage') @Doc(EnB) @Put('connections/:id/enabled') enabled(@Param('id') i: string, @Body(new Z(EnB)) b: z.infer<typeof EnB>, @C() c: Ctx) { return this.conn.setStatus(i, b.enabled ? 'NEW' : 'DISABLED', c.principal.id, c.traceId); }
  @Perm('brokers:manage') @StepUp() @Delete('connections/:id') del(@Param('id') i: string, @C() c: Ctx) { return this.conn.setStatus(i, 'DELETED', c.principal.id, c.traceId); }

  @Perm('accounts:view') @Get('accounts') async accounts(@C() c: Ctx) {
    return this.db.account.findMany({ where: { archivedAt: null, ...this.scoped(c, 'accounts:view') }, include: { connection: { select: { id: true, brokerId: true, status: true, statusReason: true, method: true, broker: { select: { name: true, nameAr: true, adapterKey: true } } } }, limits: { select: { version: true } } }, orderBy: { createdAt: 'asc' } });
  }
  @Perm('accounts:manage') @Doc(SimB) @Post('accounts/simulation') sim(@Body(new Z(SimB)) b: z.infer<typeof SimB>, @C() c: Ctx) { return this.conn.createSim(b, c.principal.id, c.traceId); }
  @Perm('accounts:view') @Get('accounts/:id/valuation') async valuation(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:view'); return this.books.valuation(i); }
  @Perm('accounts:view') @DocQ('days') @Get('accounts/:id/equity') async equity(@Param('id') i: string, @C() c: Ctx, @Query('days') days?: string) {
    await this.account(c, i, 'accounts:view');
    const n = Math.min(Math.max(Number(days) || 7, 1), 3650), step = n <= 2 ? 300 : n <= 14 ? 3600 : 86400;
    return this.db.$queryRaw`SELECT DISTINCT ON (b) to_timestamp(floor(extract(epoch FROM at) / ${step}::int) * ${step}::int) AS b, at, equity::text, cash::text, currency FROM "EquitySnapshot" WHERE "accountId" = ${i} AND at > now() - make_interval(days => ${n}::int) ORDER BY b, at DESC`;
  }
  @Perm('accounts:view') @DocQ('take') @Get('accounts/:id/ledger') async ledger(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:view'); return this.db.ledgerEntry.findMany({ where: { accountId: i }, orderBy: { at: 'desc' }, take: 300 }); }
  @Perm('accounts:view') @Get('accounts/:id/reconciliations') async recs(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:view'); return this.db.reconciliation.findMany({ where: { accountId: i }, orderBy: { at: 'desc' }, take: 30 }); }
  @Perm('accounts:view') @Get('accounts/:id/readiness') async readiness(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:view'); return this.conn.liveReadiness(i); }
  @Perm('accounts:manage') @Post('accounts/:id/reconcile') async reconcile(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:manage'); await this.exec.syncAccount(i).catch(() => undefined); return this.rec.run(i, 'MANUAL', c.traceId, c.principal.id); }
  @Perm('halt:release') @StepUp() @Post('accounts/:id/adopt') async adopt(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'accounts:manage'); return this.rec.adopt(i, c.principal.id, c.traceId); }
  @Perm('risk:manage') @StepUp() @Doc(TradeB) @Post('accounts/:id/enable-trading') async enable(@Param('id') i: string, @Body(new Z(TradeB)) b: z.infer<typeof TradeB>, @C() c: Ctx) { await this.account(c, i, 'accounts:manage'); return this.conn.enableTrading(i, b.capital, c.principal.id, c.traceId); }
  @Perm('live:enable') @StepUp() @Doc(LiveB) @Post('accounts/:id/enable-live') async live(@Param('id') i: string, @Body(new Z(LiveB)) b: z.infer<typeof LiveB>, @C() c: Ctx) { await this.account(c, i, 'live:enable'); return this.conn.enableLive(i, b.confirm, c.principal.id, c.traceId); }
  @Perm('halt:activate') @Post('accounts/:id/read-only') async readOnly(@Param('id') i: string, @C() c: Ctx) { await this.account(c, i, 'halt:activate'); return this.conn.setReadOnly(i, c.principal.id, c.traceId); }
  /** Failure drills, for the local simulator only. */
  @Perm('accounts:manage') @Doc(FaultB) @Put('accounts/:id/faults') async faults(@Param('id') i: string, @Body(new Z(FaultB)) b: z.infer<typeof FaultB>, @C() c: Ctx) {
    const a = await this.account(c, i, 'accounts:manage');
    if (a.env !== 'SIMULATION') throw new AppError('SIMULATION_ONLY', 409);
    await this.features.require('faults', c.principal, 'SIMULATION');
    await this.db.simAccount.update({ where: { id: a.externalId }, data: { faults: b.faults as Prisma.InputJsonValue } });
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'sim.faults', target: i, accountId: i, env: a.env, data: b.faults });
    return { ok: true };
  }

  @Perm('accounts:view') @Get('portfolios') async portfolios(@C() c: Ctx) {
    const s = accountScope(c.principal, 'accounts:view'), cur0: string = (await this.settings.get('general.profile')).reportingCurrency;
    const list = await this.db.portfolio.findMany({ orderBy: { createdAt: 'asc' } });
    return Promise.all(list.map(async (p) => {
      const ids = p.accountIds.filter((x) => s === '*' || s.includes(x));
      // One outside account linked twice counts once, and virtual money is never added to real money.
      const acc = await this.db.account.findMany({ where: { id: { in: ids }, archivedAt: null, duplicateOfId: null } });
      const totals: Record<string, string> = {};
      for (const a of acc) { const v = await this.books.valuation(a.id); totals[a.env] = D(totals[a.env] ?? 0).plus(D(v.equity).mul((await this.fx.rate(v.currency, cur0)).rate)).toFixed(2); }
      return { ...p, accountIds: ids, currency: cur0, totals };
    }));
  }
  @Perm('accounts:manage') @Doc(PortB) @Post('portfolios') portAdd(@Body(new Z(PortB)) b: z.infer<typeof PortB>, @C() c: Ctx) { b.accountIds.forEach((a) => this.authz.require(c.principal, 'accounts:manage', { accountId: a })); return this.db.portfolio.create({ data: b }); }
  @Perm('accounts:manage') @Doc(PortB) @Put('portfolios/:id') portSet(@Param('id') i: string, @Body(new Z(PortB)) b: z.infer<typeof PortB>, @C() c: Ctx) { b.accountIds.forEach((a) => this.authz.require(c.principal, 'accounts:manage', { accountId: a })); return this.db.portfolio.update({ where: { id: i }, data: b }); }
  @Perm('accounts:manage') @Delete('portfolios/:id') async portDel(@Param('id') i: string) { await this.db.portfolio.delete({ where: { id: i } }); return { ok: true }; }

  @Perm('dashboard:view') @Get('dashboard') async dashboard(@C() c: Ctx) {
    const prof = await this.settings.get('general.profile'), to: string = prof.reportingCurrency;
    const accounts = await this.db.account.findMany({ where: { archivedAt: null, duplicateOfId: null, ...this.scoped(c, 'accounts:view') }, include: { connection: { select: { brokerId: true, status: true } } }, orderBy: { createdAt: 'asc' } });
    const envs: Record<string, any> = {}, rows = [];
    let rate: any = null;
    for (const a of accounts) {
      const v = await this.books.valuation(a.id), fx = await this.fx.rate(a.baseCurrency, to);
      rate ??= { from: a.baseCurrency, rate: fx.rate.toFixed(6), source: fx.source, status: fx.status, at: fx.at };
      const e = (envs[a.env] ??= { equity: ZERO, cash: ZERO, net: ZERO, fees: ZERO, accounts: 0, positions: 0 });
      e.equity = e.equity.plus(D(v.equity).mul(fx.rate)); e.cash = e.cash.plus(D(v.cashBase).mul(fx.rate)); e.net = e.net.plus(D(v.netResultBase).mul(fx.rate)); e.fees = e.fees.plus(D(v.commissionsBase).mul(fx.rate)); e.accounts++; e.positions += v.positions.length;
      rows.push({ ...v, id: a.id, env: a.env, brokerId: a.connection.brokerId, connection: a.connection.status, readOnly: a.readOnly, frozen: a.frozen, frozenReason: a.frozenReason, lastReconcileOk: a.lastReconcileOk });
    }
    const orderScope = accountScope(c.principal, 'orders:view');
    const oWhere = orderScope === '*' ? {} : { accountId: { in: orderScope } };
    const [open, recent, mandates] = await Promise.all([
      this.db.order.groupBy({ by: ['status'], where: { ...oWhere, status: { in: ['PENDING_APPROVAL', 'QUEUED', 'SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } }, _count: true }),
      this.db.order.findMany({ where: oWhere, include: { instrument: { select: { symbol: true, mic: true, currency: true } }, account: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 8 }),
      this.db.mandate.count({ where: { status: 'ACTIVE' } })]);
    return { currency: to, fx: rate, envs: Object.fromEntries(Object.entries(envs).map(([k, e]) => [k, { ...e, equity: e.equity.toFixed(2), cash: e.cash.toFixed(2), net: e.net.toFixed(2), fees: e.fees.toFixed(2) }])), accounts: rows, openOrders: Object.fromEntries(open.map((o) => [o.status, o._count])), recent, activeMandates: mandates, at: new Date() };
  }
}

@ApiTags('orders') @Controller('api')
export class OrdersController {
  constructor(private orders: Orders, private exec: Executor, private db: Db, private authz: Authz, private audit: Audit) {}
  private async mine(c: Ctx, i: string, p: Permission) { const o = await this.db.order.findUnique({ where: { id: i }, include: { instrument: true, mandate: { include: { strategyVersion: true } } } }); if (!o) throw notFound('order'); this.authz.require(c.principal, p, { accountId: o.accountId, mic: o.instrument.mic, strategyId: o.mandate?.strategyVersion.strategyId }); return o; }
  private where(c: Ctx, p: Permission, q: Record<string, string>): Prisma.OrderWhereInput {
    const s = accountScope(c.principal, p), d = (v?: string) => (v && !isNaN(+new Date(v)) ? new Date(v) : undefined);
    return { AND: [s === '*' ? {} : { accountId: { in: s } }, q.accountId ? { accountId: q.accountId } : {}], env: ['SIMULATION', 'PAPER', 'LIVE'].includes(q.env) ? (q.env as any) : undefined, status: q.status ? { in: q.status.split(',') as any } : undefined, origin: q.origin || undefined, instrumentId: q.instrumentId || undefined, createdAt: { gte: d(q.from), lte: d(q.to) }, instrument: q.q ? { OR: [{ symbol: { contains: q.q, mode: 'insensitive' } }, { name: { contains: q.q, mode: 'insensitive' } }] } : undefined };
  }
  @Perm('orders:view') @DocQ('accountId', 'env', 'status', 'origin', 'instrumentId', 'from', 'to', 'q', 'cursor', 'take') @Get('orders') list(@Query() q: Record<string, string>, @C() c: Ctx) {
    return this.db.order.findMany({ where: this.where(c, 'orders:view', q), include: { instrument: { select: { symbol: true, mic: true, currency: true, name: true } }, account: { select: { name: true, connection: { select: { brokerId: true } } } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: Math.min(Number(q.take) || 100, 500), ...(q.cursor ? { cursor: { id: q.cursor }, skip: 1 } : {}) });
  }
  @Perm('orders:export') @Get('orders/export') async export(@Query() q: Record<string, string>, @C() c: Ctx, @Res() r: Response) {
    const l = await this.db.order.findMany({ where: this.where(c, 'orders:export', q), include: { instrument: true, account: true }, orderBy: { createdAt: 'desc' }, take: 20_000 });
    const esc = (v: unknown) => { const s = v instanceof Date ? v.toISOString() : String(v ?? ''); return `"${(/^[=+@\t\r]|^-(?!\d)/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'orders.export', data: { rows: l.length } });
    const head = ['createdAt', 'env', 'account', 'side', 'symbol', 'mic', 'type', 'qty', 'filledQty', 'avgFillPrice', 'currency', 'commission', 'status', 'statusReason', 'origin', 'clientOrderId', 'brokerOrderId'];
    r.setHeader('content-type', 'text/csv; charset=utf-8').setHeader('content-disposition', 'attachment; filename="orders.csv"').send('\uFEFF' + [head.join(','), ...l.map((o) => [o.createdAt, o.env, o.account.name, o.side, o.instrument.symbol, o.instrument.mic, o.type, o.qty, o.filledQty, o.avgFillPrice, o.instrument.currency, o.commission, o.status, o.statusReason, o.origin, o.clientOrderId, o.brokerOrderId].map(esc).join(','))].join('\r\n'));
  }
  @Perm('orders:view') @Get('orders/:id') async one(@Param('id') i: string, @C() c: Ctx) {
    await this.mine(c, i, 'orders:view');
    const o = await this.db.order.findUniqueOrThrow({ where: { id: i }, include: { instrument: { include: { exchange: true } }, account: { include: { connection: { select: { brokerId: true, status: true } } } }, events: { orderBy: { at: 'asc' } }, executions: { orderBy: { at: 'asc' } }, mandate: { include: { strategyVersion: { include: { strategy: true } } } } } });
    return { ...o, signal: o.signalId ? await this.db.signal.findUnique({ where: { id: o.signalId } }) : null };
  }
  @Perm('orders:draft') @Doc(OrderB) @Post('orders/preview') preview(@Body(new Z(OrderB)) b: z.infer<typeof OrderB>, @C() c: Ctx) { this.authz.require(c.principal, 'orders:draft', { accountId: b.accountId }); return this.orders.preview({ ...b, origin: 'MANUAL' }, c.principal); }
  @Perm('orders:draft') @Doc(OrderB) @Post('orders') submit(@Body(new Z(OrderB)) { asDraft, ...b }: z.infer<typeof OrderB>, @C() c: Ctx) { this.authz.require(c.principal, 'orders:draft', { accountId: b.accountId }); return this.orders.submit({ ...b, origin: 'MANUAL', needsApproval: asDraft }, c.principal, c.traceId); }
  @Perm('orders:approve') @Post('orders/:id/approve') async approve(@Param('id') i: string, @C() c: Ctx) { await this.mine(c, i, 'orders:approve'); return this.orders.approve(i, c.principal, c.traceId); }
  @Perm('orders:cancel') @Doc(CancelB) @Post('orders/:id/cancel') async cancel(@Param('id') i: string, @Body(new Z(CancelB)) b: z.infer<typeof CancelB>, @C() c: Ctx) { await this.mine(c, i, 'orders:cancel'); return this.orders.cancel(i, c.principal.id, c.traceId, b); }
  /** Cancel first, then a new order for the rest. Both permissions are needed. */
  @Perm('orders:cancel') @Doc(ChangeB) @Post('orders/:id/modify') async modify(@Param('id') i: string, @Body(new Z(ChangeB)) { allowProtective, ...b }: z.infer<typeof ChangeB>, @C() c: Ctx) {
    const o = await this.mine(c, i, 'orders:cancel');
    this.authz.require(c.principal, 'orders:draft', { accountId: o.accountId });
    const r = await this.orders.modify(i, b, c.principal, c.traceId, { allowProtective });
    if (r.id !== i) return r;
    await this.exec.syncAccount(o.accountId).catch(() => undefined);
    return (await this.db.order.findFirst({ where: { replacesId: i } })) ?? this.db.order.findUniqueOrThrow({ where: { id: i } });
  }
  @Perm('orders:view') @Post('orders/:id/refresh') async refresh(@Param('id') i: string, @C() c: Ctx) { const o = await this.mine(c, i, 'orders:view'); return this.exec.syncAccount(o.accountId); }
  /** Owner's decision after checking at the broker that an order of unknown state never arrived. */
  @Perm('halt:release') @StepUp() @Post('orders/:id/resolve') async resolve(@Param('id') i: string, @C() c: Ctx) { await this.mine(c, i, 'orders:cancel'); return this.exec.resolveUnknown(i, c.principal.id, c.traceId); }
}

@ApiTags('risk') @Controller('api')
export class RiskController {
  constructor(private halts: Halts, private cancelP: CancelPending, private limits: RiskLimitsService, private modesS: ModesService, private mandatesS: Mandates, private books: Books, private db: Db, private authz: Authz, private settings: Settings, private md: MarketData) {}
  /** The stop button. It needs no second sign-in and is never rate limited or blocked by maintenance. */
  @Perm('halt:activate') @Doc(HaltB) @Post('halts') async activate(@Body(new Z(HaltB)) b: z.infer<typeof HaltB>, @C() c: Ctx) {
    this.authz.require(c.principal, 'halt:activate', { accountId: b.scope === 'ACCOUNT' ? b.targetId : undefined, mic: b.scope === 'MARKET' ? b.targetId : undefined, strategyId: b.scope === 'STRATEGY' ? b.targetId : undefined, agentId: b.scope === 'AGENT' ? b.targetId : undefined });
    return this.halts.activate({ ...b, reason: b.reason || 'إيقاف يدوي', cause: 'MANUAL' }, c.principal.id, c.traceId);
  }
  @Perm('risk:view') @Get('halts') async list() { return { state: await this.halts.state({}), active: await this.db.halt.findMany({ where: { releasedAt: null }, orderBy: { activatedAt: 'desc' } }), history: await this.db.halt.findMany({ where: { releasedAt: { not: null } }, orderBy: { activatedAt: 'desc' }, take: 30 }), atBroker: await this.db.order.findMany({ where: { status: { in: ['SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } }, include: { instrument: { select: { symbol: true, mic: true } }, account: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 200 }) }; }
  /** What every screen shows at the top. */
  @Perm('dashboard:view') @Get('control') async control() { const m = await this.db.operatingMode.findUnique({ where: { accountId_mic_strategyId: { accountId: '*', mic: '*', strategyId: '*' } } }); return { halt: await this.halts.state({}), partial: await this.db.halt.count({ where: { releasedAt: null, scope: { not: 'ALL' } } }), manual: m?.mode === 'MANUAL', globalMode: m?.mode ?? null, mandates: await this.db.mandate.count({ where: { status: 'ACTIVE' } }) }; }
  @Perm('halt:activate') @Post('manual-control') manualOn(@C() c: Ctx) { return this.modesS.manualOn(c.principal.id, c.traceId); }
  @Perm('modes:manage') @StepUp() @Post('manual-control/release') manualOff(@C() c: Ctx) { return this.modesS.manualOff(c.principal.id, c.traceId); }
  @Perm('halt:release') @StepUp() @Post('halts/:id/release') release(@Param('id') i: string, @C() c: Ctx) { return this.halts.release(i, c.principal.id, c.traceId); }
  @Perm('orders:cancel') @Doc(CancelAllB) @Post('halts/cancel-pending') cancel(@Body(new Z(CancelAllB)) b: z.infer<typeof CancelAllB>, @C() c: Ctx) {
    const s = accountScope(c.principal, 'orders:cancel');
    const accountIds = s === '*' ? (b.accountIds ?? '*') : (b.accountIds ?? s).filter((x) => s.includes(x));
    return this.cancelP.run({ accountIds, includeProtective: b.includeProtective }, c.principal.id, c.traceId);
  }
  @Perm('risk:view') @Get('accounts/:id/limits') async get(@Param('id') i: string, @C() c: Ctx) {
    this.authz.require(c.principal, 'risk:view', { accountId: i });
    const l = await this.db.riskLimits.findUnique({ where: { accountId: i } });
    if (!l) return { limits: null, usage: null };
    const v = await this.books.valuation(i), loss = await this.books.losses(i, l.resetTimezone, D(v.equity));
    const res = await this.db.riskReservation.aggregate({ where: { accountId: i }, _sum: { amount: true }, _count: true });
    return { limits: l, usage: { equity: v.equity, exposure: v.exposureBase, reserved: D(res._sum.amount).toFixed(2), openOrders: res._count, day: loss.day.toFixed(2), week: loss.week.toFixed(2), month: loss.month.toFixed(2), drawdownPct: loss.drawdownPct.toFixed(2), currency: v.currency, at: new Date() } };
  }
  @Perm('risk:manage') @Doc(LimitsB) @Put('accounts/:id/limits') async set(@Param('id') i: string, @Body(new Z(LimitsB)) b: z.infer<typeof LimitsB>, @C() c: Ctx) {
    const max = (await this.settings.get('security.session')).stepUpMinutes * 60_000;
    return this.limits.update(i, b, !!c.stepUpAt && Date.now() - c.stepUpAt.getTime() <= max, c.principal.id, c.traceId);
  }
  @Perm('risk:view') @Get('modes') modes() { return this.modesS.list(); }
  @Perm('modes:manage') @StepUp() @Doc(ModeB) @Put('modes') setMode(@Body(new Z(ModeB)) b: z.infer<typeof ModeB>, @C() c: Ctx) { this.authz.require(c.principal, 'modes:manage', { accountId: b.accountId, mic: b.mic, strategyId: b.strategyId }); return this.modesS.set(b, c.principal.id, c.traceId); }
  @Perm('modes:manage') @StepUp() @Delete('modes/:id') async delMode(@Param('id') i: string, @C() c: Ctx) { const m = await this.db.operatingMode.findUnique({ where: { id: i } }); if (!m) throw notFound('mode'); this.authz.require(c.principal, 'modes:manage', { accountId: m.accountId, mic: m.mic, strategyId: m.strategyId }); return this.modesS.remove(i, c.principal.id, c.traceId); }

  @Perm('mandates:view') @Get('mandates') mandates(@C() c: Ctx) {
    const s = accountScope(c.principal, 'mandates:view');
    return this.db.mandate.findMany({ where: s === '*' ? {} : { accountId: { in: s } }, include: { strategyVersion: { select: { version: true, strategy: { select: { id: true, name: true } } } }, orders: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, side: true, qty: true, status: true, statusReason: true, createdAt: true, instrument: { select: { symbol: true } } } }, _count: { select: { orders: true } } }, orderBy: { approvedAt: 'desc' } });
  }
  @Perm('mandates:grant') @StepUp() @Doc(MandateB) @Post('mandates') grant(@Body(new Z(MandateB)) b: z.infer<typeof MandateB>, @C() c: Ctx) { return this.mandatesS.grant(b, c.principal, c.traceId); }
  @Perm('mandates:revoke') @Post('mandates/:id/revoke') async revoke(@Param('id') i: string, @C() c: Ctx) { const m = await this.db.mandate.findUnique({ where: { id: i } }); if (!m) throw notFound('mandate'); this.authz.require(c.principal, 'mandates:revoke', { accountId: m.accountId }); return this.mandatesS.revoke({ id: i }, c.principal.id, 'REVOKED_BY_OWNER', c.traceId); }
}
