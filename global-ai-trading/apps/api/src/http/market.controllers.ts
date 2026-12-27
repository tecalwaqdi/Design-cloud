import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Agents, AGENT_KINDS, AGENT_TOOLS, DEFAULT_TOOLS } from '../ai/agents.service.js';
import { AiGateway } from '../ai/gateway.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { isDerived, terms } from '../domain/products.js';
import { Authz } from '../identity/authz.service.js';
import { Catalog } from '../markets/catalog.service.js';
import { MarketData } from '../markets/market-data.service.js';
import { assertPublicUrl } from '../markets/safe-url.js';
import { Features } from '../settings/features.service.js';
import { Settings } from '../settings/settings.service.js';
import { Strategies } from '../strategies/strategies.service.js';
import { Authed, C, Ctx, Doc, DocQ, Perm, StepUp, Z, zDec } from './decorators.js';

const id = z.string().min(1).max(60), nm = z.string().trim().min(1).max(80), idl = z.array(id).max(200), envs = ['SIMULATION', 'PAPER', 'LIVE'] as const;
const asEnv = (v?: string) => (envs.includes(v as any) ? (v as (typeof envs)[number]) : 'SIMULATION');
const WatchB = z.object({ name: nm, instrumentIds: idl });
const AlertB = z.object({ instrumentId: id, op: z.enum(['ABOVE', 'BELOW']), price: zDec });
const AddB = z.object({ connectionId: id, externalId: z.string().max(60), q: z.string().max(60) });
const CsvB = z.object({ instrumentId: id, timeframe: z.enum(['1m', '5m', '15m', '1h', '1d']), csv: z.string().min(10).max(8_000_000), license: z.string().trim().min(3).max(200) });
const FxB = z.object({ base: z.string().regex(/^[A-Z]{3}$/), quote: z.string().regex(/^[A-Z]{3}$/), rate: zDec, source: z.string().trim().min(2).max(120) });
const CaB = z.object({ instrumentId: id, kind: z.enum(['SPLIT', 'DIVIDEND']), ratio: zDec.optional(), amount: zDec.optional(), withholdingPct: zDec.optional(), exDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), source: z.string().trim().min(2).max(200) });
const NewsB = z.object({ source: nm, title: z.string().trim().min(3).max(300), body: z.string().max(20000), url: z.string().url().max(500).nullish(), symbols: z.array(z.string().max(20)).max(30), publishedAt: z.coerce.date() });
const SrcB = z.object({ enabled: z.boolean(), priority: z.number().int().min(1).max(99), pollSeconds: z.number().int().min(5).max(3600), maxAgeSeconds: z.number().int().min(5).max(86400), subscription: z.string().max(60).nullish(), fallbackId: z.string().max(40).nullish() });
const CalB = z.object({ holidays: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), name: z.string().max(80), close: z.string().regex(/^\d\d:\d\d$/).optional() })).max(200), calendarSource: z.string().url().max(500), enabled: z.boolean() });
const rules = z.record(z.string(), z.unknown());
const StratB = z.object({ name: nm, description: z.string().max(1000).optional(), rules });
const VerB = z.object({ rules }), CopyB = z.object({ name: nm }), ArchB = z.object({ archived: z.boolean() });
const BtB = z.object({ versionId: id, instrumentId: id, bars: z.number().int().min(100).max(20000).optional(), source: z.enum(['SIM', 'CSV', 'ALPACA']).optional(), benchmarkId: id.optional(), reportCurrency: z.string().regex(/^[A-Z]{3}$/).optional(),
  params: z.object({ initialCash: z.number().positive(), feePct: z.number().min(0).max(10), feePerOrder: z.number().min(0), feeMin: z.number().min(0), slippageBps: z.number().min(0).max(1000), halfSpreadBps: z.number().min(0).max(1000), maxParticipationPct: z.number().positive().max(100), trainPct: z.number().min(10).max(80), validatePct: z.number().min(5).max(80), lot: z.number().positive(),
    membership: z.array(z.tuple([z.string().datetime(), z.string().datetime().nullable()])).max(100), grid: z.record(z.string().regex(/^[a-zA-Z0-9.]+$/), z.array(z.number()).min(1).max(20)) }).partial().optional() });
const ProvB = z.object({ kind: z.enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'COMPATIBLE']), name: nm, baseUrl: z.string().url().max(300).nullish(), model: z.string().trim().min(1).max(100), secretId: id.nullish(), instructions: z.string().max(4000).default(''), maxInputChars: z.number().int().min(500).max(400000), maxOutputTokens: z.number().int().min(64).max(64000), timeoutMs: z.number().int().min(1000).max(600000), maxAttempts: z.number().int().min(1).max(5), dailyBudgetUsd: zDec, monthlyBudgetUsd: zDec, inputUsdPerM: zDec, outputUsdPerM: zDec, priority: z.number().int().min(1).max(99), allowedData: z.array(z.enum(['PUBLIC_MARKET', 'NEWS', 'PORTFOLIO'])), allowFallbackFrom: z.boolean(), enabled: z.boolean() });
const AgentB = z.object({ kind: z.enum(AGENT_KINDS), name: nm, instructions: z.string().max(4000).default(''), providerId: id.nullish(), accountIds: idl, instrumentIds: idl, tools: z.array(z.string().refine((t) => t in AGENT_TOOLS)).max(10), dailyBudgetUsd: zDec, everyMinutes: z.number().int().min(0).max(10080), status: z.enum(['ACTIVE', 'PAUSED', 'ISOLATED']) });

@ApiTags('markets') @Controller('api')
export class MarketsController {
  constructor(private cat: Catalog, private md: MarketData, private db: Db, private audit: Audit, private settings: Settings) {}
  @Perm('markets:view') @Get('exchanges') async exchanges() { return this.cat.exchanges((await this.settings.get('general.profile')).timezone); }
  @Perm('markets:manage') @Doc(CalB) @Put('exchanges/:mic') async calendar(@Param('mic') mic: string, @Body(new Z(CalB)) b: z.infer<typeof CalB>, @C() c: Ctx) { const r = await this.db.exchange.update({ where: { mic }, data: { ...b, calendarVerifiedAt: new Date() } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'exchange.calendar', target: mic, data: b }); return r; }
  @Perm('markets:view') @DocQ('q', 'mic', 'type', 'ids', 'take') @Get('instruments') search(@Query() q: Record<string, string>) { return this.cat.search({ q: q.q?.slice(0, 60), mic: q.mic, type: q.type, ids: q.ids?.split(',').slice(0, 200), take: Number(q.take) || 50 }); }
  @Perm('markets:view') @DocQ('ids', 'env') @Get('quotes') quotes(@Query('ids') ids = '', @Query('env') env?: string) { return this.cat.quotes(ids.split(',').filter(Boolean), asEnv(env)); }
  @Perm('markets:view') @DocQ('tf', 'count', 'env') @Get('instruments/:id/bars') async bars(@Param('id') i: string, @Query('tf') tf = '1h', @Query('count') n?: string, @Query('env') env?: string) {
    if (!['1m', '5m', '15m', '1h', '1d'].includes(tf)) throw new AppError('VALIDATION', 422, 'tf');
    const b = await this.md.bars(i, tf, Math.min(Math.max(Number(n) || 200, 10), 1000), asEnv(env));
    return { source: b.source, status: b.status, adjusted: b.adjusted, bars: b.bars };
  }
  /** Pricing, settlement and risk of a product that is not a plain share. */
  @Perm('markets:view') @DocQ('qty', 'price') @Get('instruments/:id/terms') async terms(@Param('id') i: string, @Query('qty') qty = '1', @Query('price') price = '1') {
    const x = await this.db.instrument.findUnique({ where: { id: i } });
    if (!x || !isDerived(x.type)) throw notFound('terms');
    if (!zDec.safeParse(qty).success || !zDec.safeParse(price).success) throw new AppError('VALIDATION', 422);
    return { spec: x.spec, tradable: x.tradable, blockReason: x.blockReason, ...terms(x, qty, price, new Date().toISOString().slice(0, 10)) };
  }
  @Perm('brokers:view') @DocQ('q') @Get('connections/:id/instruments') brokerSearch(@Param('id') i: string, @Query('q') q = '') { return this.cat.brokerSearch(i, q.slice(0, 60)); }
  @Perm('markets:manage') @Doc(AddB) @Post('instruments/from-broker') add(@Body(new Z(AddB)) b: z.infer<typeof AddB>, @C() c: Ctx) { return this.cat.addFromBroker(b.connectionId, b.externalId, b.q, c.principal.id, c.traceId); }
  @Perm('markets:manage') @Doc(CsvB) @Post('bars/import') csv(@Body(new Z(CsvB)) b: z.infer<typeof CsvB>, @C() c: Ctx) { return this.cat.importCsv(b, c.principal.id, c.traceId); }
  @Perm('markets:view') @Get('data-sources') sources() { return this.db.dataSource.findMany({ orderBy: { priority: 'asc' } }); }
  @Perm('markets:manage') @Doc(SrcB) @Put('data-sources/:id') async source(@Param('id') i: string, @Body(new Z(SrcB)) b: z.infer<typeof SrcB>, @C() c: Ctx) { if (b.fallbackId === i) throw new AppError('VALIDATION', 422, 'fallbackId'); const r = await this.db.dataSource.update({ where: { id: i }, data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'data_source.update', target: i, data: b }); return r; }
  @Perm('markets:view') @Get('fx') fx() { return this.db.fxRate.findMany({ orderBy: [{ base: 'asc' }, { quote: 'asc' }] }); }
  @Perm('markets:manage') @Doc(FxB) @Post('fx') setFx(@Body(new Z(FxB)) b: z.infer<typeof FxB>, @C() c: Ctx) { return this.cat.setFx(b, c.principal.id, c.traceId); }
  @Perm('markets:view') @Get('corporate-actions') async cas() { const l = await this.db.corporateAction.findMany({ orderBy: { exDate: 'desc' }, take: 200 }); const ins = new Map((await this.db.instrument.findMany({ where: { id: { in: l.map((x) => x.instrumentId) } }, select: { id: true, symbol: true, mic: true, currency: true } })).map((x) => [x.id, x])); return l.map((x) => ({ ...x, instrument: ins.get(x.instrumentId) })); }
  @Perm('markets:manage') @Doc(CaB) @Post('corporate-actions') ca(@Body(new Z(CaB)) b: z.infer<typeof CaB>, @C() c: Ctx) { return this.cat.addCorporateAction(b, c.principal.id, c.traceId); }
  @Perm('markets:view') @DocQ('symbol') @Get('news') news(@Query('symbol') s?: string) { return this.db.newsItem.findMany({ where: s ? { symbols: { has: s } } : {}, orderBy: { publishedAt: 'desc' }, take: 100 }); }
  @Perm('news:manage') @Doc(NewsB) @Post('news') addNews(@Body(new Z(NewsB)) b: z.infer<typeof NewsB>) { return this.cat.addNews(b); }

  @Authed() @Get('watchlists') watch(@C() c: Ctx) { return this.db.watchlist.findMany({ where: { userId: c.principal.id }, orderBy: { name: 'asc' } }); }
  @Authed() @Doc(WatchB) @Post('watchlists') watchAdd(@Body(new Z(WatchB)) b: z.infer<typeof WatchB>, @C() c: Ctx) { return this.db.watchlist.create({ data: { ...b, userId: c.principal.id } }); }
  @Authed() @Doc(WatchB) @Put('watchlists/:id') async watchSet(@Param('id') i: string, @Body(new Z(WatchB)) b: z.infer<typeof WatchB>, @C() c: Ctx) { const r = await this.db.watchlist.updateMany({ where: { id: i, userId: c.principal.id }, data: b }); if (!r.count) throw notFound('watchlist'); return { ok: true }; }
  @Authed() @Delete('watchlists/:id') async watchDel(@Param('id') i: string, @C() c: Ctx) { await this.db.watchlist.deleteMany({ where: { id: i, userId: c.principal.id } }); return { ok: true }; }
  @Authed() @Get('price-alerts') alerts(@C() c: Ctx) { return this.db.priceAlert.findMany({ where: { userId: c.principal.id }, orderBy: { createdAt: 'desc' }, take: 200 }); }
  @Authed() @Doc(AlertB) @Post('price-alerts') alertAdd(@Body(new Z(AlertB)) b: z.infer<typeof AlertB>, @C() c: Ctx) { return this.db.priceAlert.create({ data: { ...b, userId: c.principal.id } }); }
  @Authed() @Delete('price-alerts/:id') async alertDel(@Param('id') i: string, @C() c: Ctx) { await this.db.priceAlert.deleteMany({ where: { id: i, userId: c.principal.id } }); return { ok: true }; }
}

@ApiTags('strategies') @Controller('api')
export class StrategiesController {
  constructor(private st: Strategies, private db: Db, private authz: Authz, private audit: Audit) {}
  private async scope(c: Ctx, p: any, versionId: string) { const v = await this.db.strategyVersion.findUnique({ where: { id: versionId } }); if (!v) throw notFound('version'); this.authz.require(c.principal, p, { strategyId: v.strategyId }); return v; }
  @Perm('strategies:view') @Get('strategies') async list(@C() c: Ctx) {
    const l = await this.db.strategy.findMany({ include: { versions: { orderBy: { version: 'desc' }, include: { _count: { select: { mandates: { where: { status: 'ACTIVE' } } } } } } }, orderBy: { createdAt: 'asc' } });
    return l.filter((s) => { try { this.authz.require(c.principal, 'strategies:view', { strategyId: s.id }); return true; } catch { return false; } });
  }
  @Perm('strategies:edit') @Doc(StratB) @Post('strategies') create(@Body(new Z(StratB)) b: z.infer<typeof StratB>, @C() c: Ctx) { return this.st.create(b, c.principal.id, c.traceId); }
  @Perm('strategies:edit') @Doc(VerB) @Post('strategies/:id/versions') version(@Param('id') i: string, @Body(new Z(VerB)) b: z.infer<typeof VerB>, @C() c: Ctx) { this.authz.require(c.principal, 'strategies:edit', { strategyId: i }); return this.st.addVersion(i, b.rules, c.principal.id, c.traceId); }
  @Perm('strategies:edit') @Doc(CopyB) @Post('strategies/:id/copy') copy(@Param('id') i: string, @Body(new Z(CopyB)) b: z.infer<typeof CopyB>, @C() c: Ctx) { this.authz.require(c.principal, 'strategies:view', { strategyId: i }); return this.st.copy(i, b.name, c.principal.id, c.traceId); }
  @Perm('strategies:edit') @Doc(ArchB) @Patch('strategies/:id/archive') async archive(@Param('id') i: string, @Body(new Z(ArchB)) b: z.infer<typeof ArchB>, @C() c: Ctx) {
    this.authz.require(c.principal, 'strategies:edit', { strategyId: i });
    if (b.archived && (await this.db.mandate.count({ where: { status: { not: 'REVOKED' }, strategyVersion: { strategyId: i } } }))) throw new AppError('STRATEGY_HAS_MANDATE', 409);
    const r = await this.db.strategy.update({ where: { id: i }, data: { archivedAt: b.archived ? new Date() : null } });
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'strategy.archive', target: i, data: b }); return r;
  }
  @Perm('strategies:edit') @Post('strategy-versions/:id/rollback') async rollback(@Param('id') i: string, @C() c: Ctx) { await this.scope(c, 'strategies:edit', i); return this.st.rollback(i, c.principal.id, c.traceId); }
  @Perm('strategies:approve') @StepUp() @Post('strategy-versions/:id/approve') async approve(@Param('id') i: string, @C() c: Ctx) { await this.scope(c, 'strategies:approve', i); return this.st.approve(i, c.principal.id, c.traceId); }
  @Perm('strategies:approve') @Post('strategy-versions/:id/retire') async retire(@Param('id') i: string, @C() c: Ctx) { await this.scope(c, 'strategies:approve', i); return this.st.retire(i, c.principal.id, c.traceId); }
  @Perm('backtests:run') @Doc(BtB) @Post('backtests') async bt(@Body(new Z(BtB)) b: z.infer<typeof BtB>, @C() c: Ctx) { await this.scope(c, 'backtests:run', b.versionId); return this.st.backtest(b, c.principal.id, c.traceId); }
  @Perm('strategies:view') @DocQ('versionId') @Get('backtests') async bts(@Query('versionId') v?: string) { return this.db.backtest.findMany({ where: { strategyVersionId: v || undefined }, orderBy: { createdAt: 'desc' }, take: 50 }); }
  @Perm('strategies:view') @DocQ('accountId') @Get('signals') signals(@Query('accountId') a: string | undefined, @C() c: Ctx) { if (a) this.authz.require(c.principal, 'strategies:view', { accountId: a }); else if (!c.principal.isOwner) return []; return this.db.signal.findMany({ where: { accountId: a }, orderBy: { createdAt: 'desc' }, take: 100 }); }
}

@ApiTags('ai') @Controller('api')
export class AiController {
  constructor(private ai: AiGateway, private agents: Agents, private db: Db, private audit: Audit, private authz: Authz, private features: Features) {}
  @Perm('ai:view') @Get('ai/providers') providers() { return this.db.aiProvider.findMany({ orderBy: { priority: 'asc' } }); }
  private async check(b: z.infer<typeof ProvB>) {
    if (b.baseUrl) await assertPublicUrl(b.baseUrl, { allowLocal: true }); else if (b.kind === 'COMPATIBLE') throw new AppError('BASE_URL_REQUIRED', 422);
    if (b.secretId) { const s = await this.db.secret.findUnique({ where: { id: b.secretId } }); if (!s || s.kind !== 'AI' || s.disabledAt) throw new AppError('SECRET_NOT_SUITABLE', 422, { expected: { kind: 'AI' } }); }
  }
  @Perm('ai:manage') @StepUp() @Doc(ProvB) @Post('ai/providers') async add(@Body(new Z(ProvB)) b: z.infer<typeof ProvB>, @C() c: Ctx) { await this.check(b); const r = await this.db.aiProvider.create({ data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'ai.provider_added', target: r.id, data: b }); return r; }
  @Perm('ai:manage') @StepUp() @Doc(ProvB) @Put('ai/providers/:id') async set(@Param('id') i: string, @Body(new Z(ProvB)) b: z.infer<typeof ProvB>, @C() c: Ctx) { await this.check(b); const r = await this.db.aiProvider.update({ where: { id: i }, data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'ai.provider_updated', target: i, data: b }); return r; }
  @Perm('ai:manage') @Delete('ai/providers/:id') async del(@Param('id') i: string, @C() c: Ctx) { await this.db.agent.updateMany({ where: { providerId: i }, data: { providerId: null } }); await this.db.aiProvider.delete({ where: { id: i } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'ai.provider_removed', target: i }); return { ok: true }; }
  @Perm('ai:manage') @Post('ai/providers/:id/test') test(@Param('id') i: string, @C() c: Ctx) { return this.ai.test(i, c.principal.id, c.traceId); }
  @Perm('ai:view') @DocQ('days') @Get('ai/usage') usage(@Query('days') d?: string) { return this.ai.usage(new Date(Date.now() - Math.min(Number(d) || 30, 366) * 86400_000)); }

  @Perm('ai:view') @Get('agents') async list(@C() c: Ctx) { await this.features.require('agents', c.principal); const l = await this.db.agent.findMany({ include: { runs: { orderBy: { startedAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'asc' } }); return { tools: AGENT_TOOLS, defaults: DEFAULT_TOOLS, agents: l.filter((a) => { try { this.authz.require(c.principal, 'ai:view', { agentId: a.id }); return true; } catch { return false; } }) }; }
  @Perm('ai:view') @Get('agents/:id/runs') runs(@Param('id') i: string, @C() c: Ctx) { this.authz.require(c.principal, 'ai:view', { agentId: i }); return this.db.agentRun.findMany({ where: { agentId: i }, orderBy: { startedAt: 'desc' }, take: 30 }); }
  /** An agent never sees an account that its author cannot see. */
  private rights(c: Ctx, b: z.infer<typeof AgentB>) { for (const a of b.accountIds) this.authz.require(c.principal, 'accounts:view', { accountId: a }); }
  @Perm('ai:manage') @Doc(AgentB) @Post('agents') async create(@Body(new Z(AgentB)) b: z.infer<typeof AgentB>, @C() c: Ctx) { await this.features.require('agents', c.principal); this.rights(c, b); const r = await this.db.agent.create({ data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'agent.create', target: r.id, data: b }); return r; }
  @Perm('ai:manage') @Doc(AgentB) @Put('agents/:id') async update(@Param('id') i: string, @Body(new Z(AgentB)) b: z.infer<typeof AgentB>, @C() c: Ctx) { this.rights(c, b); const r = await this.db.agent.update({ where: { id: i }, data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'agent.update', target: i, data: b }); return r; }
  @Perm('ai:manage') @Delete('agents/:id') async remove(@Param('id') i: string, @C() c: Ctx) { await this.db.agent.delete({ where: { id: i } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'agent.delete', target: i }); return { ok: true }; }
  @Perm('agents:run') @Post('agents/:id/run') async run(@Param('id') i: string, @C() c: Ctx) {
    await this.features.require('agents', c.principal); this.authz.require(c.principal, 'agents:run', { agentId: i });
    const a = await this.db.agent.findUnique({ where: { id: i } }); if (!a) throw notFound('agent');
    for (const x of a.accountIds) this.authz.require(c.principal, 'accounts:view', { accountId: x });
    return this.agents.run(i, c.principal.id, c.traceId);
  }
}
