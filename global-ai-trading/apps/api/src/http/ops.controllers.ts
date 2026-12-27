import { Body, Controller, Delete, Get, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
import { z } from 'zod';
import { BrowserService } from '../browser/browser.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { accountScope, Permission } from '../domain/permissions.js';
import { Authz } from '../identity/authz.service.js';
import { assertPublicUrl } from '../markets/safe-url.js';
import { Sender } from '../notify/sender.service.js';
import { TEMPLATES } from '../notify/templates.js';
import { Backups } from '../ops/backups.service.js';
import { Jobs } from '../ops/jobs.service.js';
import { SystemService } from '../ops/system.service.js';
import { nextRun, Reports } from '../reports/reports.service.js';
import { Features } from '../settings/features.service.js';
import { Onboarding } from '../settings/onboarding.service.js';
import { SETTINGS } from '../settings/registry.js';
import { Settings } from '../settings/settings.service.js';
import { Authed, C, Ctx, Doc, DocQ, Perm, Public, StepUp, Z } from './decorators.js';

const id = z.string().min(1).max(60), nm = z.string().trim().min(1).max(80), idl = z.array(id).max(200), env = z.enum(['SIMULATION', 'PAPER', 'LIVE']);
const SetB = z.object({ value: z.unknown(), version: z.number().int().min(0).optional() }), RbB = z.object({ version: z.number().int().min(0) });
const FlagB = z.object({ envs: z.array(env), roles: z.array(z.string().max(60)).max(50), userIds: idl, enabled: z.boolean() });
const JobB = z.object({ enabled: z.boolean().optional(), everySec: z.number().int().min(5).max(604800).optional() });
const chan = { name: nm, secretId: id.nullish(), minPriority: z.number().int().min(1).max(4), enabled: z.boolean() }, loc = z.enum(['ar', 'en']).default('ar');
const ChanB = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('TELEGRAM'), ...chan, config: z.object({ chatId: z.string().regex(/^(-?\d{3,20}|@\w{3,40})$/), locale: loc }) }),
  z.object({ kind: z.literal('EMAIL'), ...chan, config: z.object({ host: z.string().min(3).max(200), port: z.number().int().min(1).max(65535), secure: z.boolean(), from: z.string().email(), to: z.array(z.string().email()).min(1).max(20), locale: loc }) }),
  z.object({ kind: z.literal('PUSH'), ...chan, config: z.object({ userIds: idl.optional(), locale: loc }) })]);
const TplB = z.object({ titleAr: z.string().trim().min(1).max(200), bodyAr: z.string().max(1000), titleEn: z.string().trim().min(1).max(200), bodyEn: z.string().max(1000), priority: z.number().int().min(1).max(4) });
const PushB = z.object({ endpoint: z.string().url().max(1000), keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }) });
const period = z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']), filters = z.object({ accountIds: idl.optional(), env: env.optional(), brokerId: id.optional(), mic: id.optional(), currency: z.string().length(3).optional(), instrumentId: id.optional(), strategyId: id.optional() }).default({});
const RepB = z.object({ period: z.union([period, z.literal('CUSTOM')]), from: z.coerce.date().optional(), to: z.coerce.date().optional(), filters, title: z.string().trim().max(120).optional() });
const SchedB = z.object({ name: nm, period, format: z.enum(['XLSX', 'CSV', 'PDF']), filters, channelIds: idl, enabled: z.boolean() });
const PolB = z.object({ accountId: id, allowedDomains: z.array(z.string().max(120)).min(1).max(20), allowedActions: z.array(z.enum(['READ', 'DRAFT'])).min(1), maxMinutes: z.number().int().min(1).max(60), startUrl: z.string().url().max(500), fingerprint: z.object({ mustContain: z.array(z.string().max(200)).max(20).optional(), accountSelector: z.string().max(200).optional(), accountText: z.string().max(100).optional(), readSelectors: z.record(z.string().max(40), z.string().max(200)).optional(), draftSelectors: z.record(z.string().max(40), z.string().max(200)).optional() }).default({}), sensitiveSelectors: z.array(z.string().max(200)).max(50) });
const ActB = z.object({ action: z.enum(['READ', 'DRAFT', 'SUBMIT']), draft: z.record(z.string().max(40), z.string().max(100)).optional() });
const InB = z.object({ type: z.enum(['click', 'type', 'key', 'scroll']), x: z.number().min(0).max(4000).optional(), y: z.number().min(0).max(4000).optional(), text: z.string().max(500).optional(), key: z.enum(['Enter', 'Tab', 'Backspace', 'Escape', 'ArrowDown', 'ArrowUp']).optional(), dy: z.number().min(-2000).max(2000).optional() });
const ObB = z.object({ start: z.enum(['LOCAL', 'PAPER', 'READ']).optional(), accountId: id.nullish(), instrumentId: id.nullish(), checkedAt: z.string().max(40).nullish(), limitsConfirmed: z.boolean().optional(), reportSeen: z.boolean().optional() });

@ApiTags('settings') @Controller('api')
export class SettingsController {
  constructor(private s: Settings, private f: Features, private ob: Onboarding, private authz: Authz) {}
  private rule(key: string): Permission { return this.s.def(key).perm; }
  @Perm('settings:view') @Get('settings') async all() { return (await this.s.all()).map((x) => ({ ...x, schema: z.toJSONSchema(SETTINGS[x.key as keyof typeof SETTINGS].schema, { unrepresentable: 'any', io: 'input' }) })); }
  @Perm('settings:view') @Doc(SetB) @Post('settings/:key/preview') preview(@Param('key') k: string, @Body(new Z(SetB)) b: z.infer<typeof SetB>) { return this.s.preview(k, b.value); }
  @Perm('settings:view') @StepUp() @Doc(SetB) @Put('settings/:key') set(@Param('key') k: string, @Body(new Z(SetB)) b: z.infer<typeof SetB>, @C() c: Ctx) { this.authz.require(c.principal, this.rule(k)); return this.s.set(k, b.value, c.principal.id, c.traceId, b.version); }
  @Perm('settings:view') @Get('settings/:key/history') history(@Param('key') k: string) { this.s.def(k); return this.s.history(k); }
  @Perm('settings:view') @StepUp() @Doc(RbB) @Post('settings/:key/rollback') rollback(@Param('key') k: string, @Body(new Z(RbB)) b: z.infer<typeof RbB>, @C() c: Ctx) { this.authz.require(c.principal, this.rule(k)); return this.s.rollback(k, b.version, c.principal.id, c.traceId); }
  @Perm('settings:view') @Get('features') features() { return this.f.list(); }
  @Perm('settings:manage') @Doc(FlagB) @Put('features/:key') flag(@Param('key') k: string, @Body(new Z(FlagB)) b: z.infer<typeof FlagB>, @C() c: Ctx) { return this.f.update(k, b, c.principal.id, c.traceId); }
  @Authed() @Get('onboarding') ob1(@C() c: Ctx) { return this.ob.state(c.principal.id); }
  @Authed() @Doc(ObB) @Put('onboarding') ob2(@Body(new Z(ObB)) b: z.infer<typeof ObB>, @C() c: Ctx) { if (b.accountId) this.authz.require(c.principal, 'accounts:view', { accountId: b.accountId }); return this.ob.save(c.principal.id, b); }
}

@ApiTags('notifications') @Controller('api')
export class NotificationsController {
  constructor(private db: Db, private sender: Sender, private audit: Audit) {}
  private where(c: Ctx): Prisma.NotificationWhereInput { const s = accountScope(c.principal, 'accounts:view'); return s === '*' ? {} : { accountId: { in: s } }; }
  @Authed() @DocQ('unread') @Get('notifications') async list(@C() c: Ctx, @Query('unread') u?: string) { const w = this.where(c); return { unread: await this.db.notification.count({ where: { ...w, readAt: null } }), items: await this.db.notification.findMany({ where: { ...w, readAt: u ? null : undefined }, include: { deliveries: { select: { channelId: true, status: true, attempts: true, error: true } } }, orderBy: { at: 'desc' }, take: 100 }) }; }
  @Authed() @Post('notifications/read') async read(@C() c: Ctx) { const r = await this.db.notification.updateMany({ where: { ...this.where(c), readAt: null }, data: { readAt: new Date() } }); return { read: r.count }; }
  @Authed() @Doc(PushB) @Post('push/subscribe') async sub(@Body(new Z(PushB)) b: z.infer<typeof PushB>, @C() c: Ctx) { await assertPublicUrl(b.endpoint, {}); await this.db.pushSubscription.upsert({ where: { endpoint: b.endpoint }, create: { ...b, userId: c.principal.id }, update: { keys: b.keys, userId: c.principal.id } }); return { ok: true }; }
  @Perm('notifications:manage') @Get('notification-channels') channels() { return this.db.notificationChannel.findMany({ orderBy: { name: 'asc' } }); }
  private async check(b: z.infer<typeof ChanB>) { if (b.kind === 'TELEGRAM' && !b.secretId) throw new AppError('SECRET_REQUIRED', 422); if (b.secretId) { const s = await this.db.secret.findUnique({ where: { id: b.secretId } }); if (!s || s.kind !== 'NOTIFY' || s.disabledAt) throw new AppError('SECRET_NOT_SUITABLE', 422, { expected: { kind: 'NOTIFY' } }); } }
  @Perm('notifications:manage') @StepUp() @Doc(ChanB) @Post('notification-channels') async add(@Body(new Z(ChanB)) b: z.infer<typeof ChanB>, @C() c: Ctx) { await this.check(b); const r = await this.db.notificationChannel.create({ data: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'channel.create', target: r.id, data: b }); return r; }
  @Perm('notifications:manage') @StepUp() @Doc(ChanB) @Put('notification-channels/:id') async set(@Param('id') i: string, @Body(new Z(ChanB)) b: z.infer<typeof ChanB>, @C() c: Ctx) { await this.check(b); const r = await this.db.notificationChannel.update({ where: { id: i }, data: { ...b, lastTestResult: null } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'channel.update', target: i, data: b }); return r; }
  @Perm('notifications:manage') @Delete('notification-channels/:id') async del(@Param('id') i: string, @C() c: Ctx) { await this.db.notificationChannel.delete({ where: { id: i } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'channel.delete', target: i }); return { ok: true }; }
  @Perm('notifications:manage') @Post('notification-channels/:id/test') test(@Param('id') i: string, @C() c: Ctx) { return this.sender.test(i, c.principal.id, c.traceId); }
  @Perm('notifications:manage') @Get('notification-templates') async tpl() { const own = new Map((await this.db.notificationTemplate.findMany()).map((t) => [t.event, t])); return Object.entries(TEMPLATES).map(([event, t]) => ({ event, titleAr: t.ar[0], bodyAr: t.ar[1], titleEn: t.en[0], bodyEn: t.en[1], priority: t.p, ...(own.get(event) ?? {}), custom: own.has(event) })); }
  @Perm('notifications:manage') @Doc(TplB) @Put('notification-templates/:event') async tplSet(@Param('event') event: string, @Body(new Z(TplB)) b: z.infer<typeof TplB>, @C() c: Ctx) { if (!(event in TEMPLATES)) throw notFound('template'); const r = await this.db.notificationTemplate.upsert({ where: { event }, create: { event, ...b }, update: b }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'template.update', target: event, data: b }); return r; }
  @Perm('notifications:manage') @Delete('notification-templates/:event') async tplDel(@Param('event') event: string) { await this.db.notificationTemplate.deleteMany({ where: { event } }); return { ok: true }; }
}

const MaintB = z.object({ task: z.enum(['ANALYZE', 'VACUUM', 'ARCHIVE']) });
@ApiTags('system') @Controller('api')
export class SystemController {
  constructor(private sys: SystemService, private jobs: Jobs, private backups: Backups, private db: Db) {}
  /** For the reverse proxy and the watchdog. It says only whether this process answers. */
  @Public() @Get('health') async health() { await this.db.$queryRaw`SELECT 1`; return { ok: true }; }
  @Perm('system:view') @Get('system') overview() { return this.sys.overview(); }
  @Perm('system:view') @Get('system/database') database() { return this.sys.database(); }
  @Perm('system:manage') @StepUp() @Doc(MaintB) @Post('system/database/maintenance') maintain(@Body(new Z(MaintB)) b: z.infer<typeof MaintB>, @C() c: Ctx) { return this.sys.maintain(b.task, c.principal.id, c.traceId); }
  @Perm('backups:manage') @Get('system/archives') archives() { return this.sys.archives(); }
  @Perm('backups:manage') @Get('system/archives/:name') async archive(@Param('name') n: string, @C() c: Ctx, @Res() res: Response) { const b = await this.sys.readArchive(n, c.principal.id, c.traceId); res.setHeader('content-type', 'application/x-ndjson').setHeader('content-disposition', `attachment; filename="${n.replace('.gz.enc', '')}"`).send(b); }
  @Perm('system:manage') @StepUp() @Post('system/services/:name/restart') restart(@Param('name') n: string, @C() c: Ctx) { return this.sys.restart(n, c.principal.id, c.traceId); }
  @Perm('system:view') @Get('jobs') async list() { return { jobs: await this.jobs.list(), runs: await this.jobs.runs() }; }
  @Perm('system:manage') @Doc(JobB) @Put('jobs/:key') update(@Param('key') k: string, @Body(new Z(JobB)) b: z.infer<typeof JobB>, @C() c: Ctx) { return this.jobs.update(k, b, c.principal.id, c.traceId); }
  @Perm('system:manage') @Post('jobs/:key/run') run(@Param('key') k: string, @C() c: Ctx) { return this.jobs.requestRun(k, c.principal.id, c.traceId); }
  @Perm('backups:manage') @Get('backups') backupsList() { return this.backups.list(); }
  @Perm('backups:manage') @Post('backups') backup(@C() c: Ctx) { return this.backups.create('MANUAL', c.principal.id, c.traceId); }
  @Perm('backups:manage') @Post('backups/:id/verify') async verify(@Param('id') i: string) { const r = await this.backups.verify(i); return { ...r, sizeBytes: Number(r.sizeBytes) }; }
  @Perm('backups:manage') @Post('backups/:id/restore-test') rt(@Param('id') i: string, @C() c: Ctx) { return this.backups.restoreTest(i, c.principal.id, c.traceId); }
}

@ApiTags('reports') @Controller('api')
export class ReportsController {
  constructor(private r: Reports, private db: Db, private audit: Audit, private settings: Settings) {}
  /** A saved report holds data of several accounts, so it is shown only to its author and to people who see all accounts. */
  private async one(i: string, c: Ctx, p: Permission) { const r = await this.db.report.findUnique({ where: { id: i } }); if (!r || (r.createdBy !== c.principal.id && accountScope(c.principal, p) !== '*')) throw notFound('report'); return r; }
  @Perm('reports:view') @Get('reports') list(@C() c: Ctx) { return this.db.report.findMany({ where: accountScope(c.principal, 'reports:view') === '*' ? {} : { createdBy: c.principal.id }, select: { id: true, title: true, period: true, from: true, to: true, createdAt: true, createdBy: true }, orderBy: { createdAt: 'desc' }, take: 100 }); }
  @Perm('reports:view') @Doc(RepB) @Post('reports') create(@Body(new Z(RepB)) b: z.infer<typeof RepB>, @C() c: Ctx) { return this.r.create(b, accountScope(c.principal, 'reports:view'), c.principal.id, c.traceId); }
  @Perm('reports:view') @Get('reports/:id') get(@Param('id') i: string, @C() c: Ctx) { return this.one(i, c, 'reports:view'); }
  @Perm('reports:export') @DocQ('format', 'locale') @Get('reports/:id/file') async file(@Param('id') i: string, @C() c: Ctx, @Res() res: Response, @Query('format') f = 'PDF', @Query('locale') l = 'ar') {
    await this.one(i, c, 'reports:export');
    if (!['XLSX', 'CSV', 'PDF'].includes(f)) throw new AppError('VALIDATION', 422, 'format');
    const x = await this.r.render(i, f as any, l === 'en' ? 'en' : 'ar');
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'report.export', target: i, data: { format: f } });
    res.setHeader('content-type', x.type).setHeader('content-disposition', `attachment; filename="${x.name}"`).send(x.body);
  }
  @Perm('reports:manage') @Get('report-schedules') scheds() { return this.db.reportSchedule.findMany({ orderBy: { name: 'asc' } }); }
  @Perm('reports:manage') @Doc(SchedB) @Post('report-schedules') async add(@Body(new Z(SchedB)) b: z.infer<typeof SchedB>, @C() c: Ctx) { this.all(c); return this.db.reportSchedule.create({ data: { ...b, nextRunAt: nextRun(b.period, (await this.settings.get('general.profile')).timezone) } }); }
  @Perm('reports:manage') @Doc(SchedB) @Put('report-schedules/:id') async set(@Param('id') i: string, @Body(new Z(SchedB)) b: z.infer<typeof SchedB>, @C() c: Ctx) { this.all(c); return this.db.reportSchedule.update({ where: { id: i }, data: { ...b, nextRunAt: nextRun(b.period, (await this.settings.get('general.profile')).timezone) } }); }
  @Perm('reports:manage') @Delete('report-schedules/:id') async del(@Param('id') i: string) { await this.db.reportSchedule.delete({ where: { id: i } }); return { ok: true }; }
  private all(c: Ctx) { if (accountScope(c.principal, 'reports:manage') !== '*') throw new AppError('FORBIDDEN', 403, { reason: 'ALL_ACCOUNTS_REQUIRED' }); }
}

@ApiTags('browser') @Controller('api/browser')
export class BrowserController {
  constructor(private b: BrowserService, private authz: Authz, private features: Features) {}
  private async mine(i: string, c: Ctx, p: Permission) { await this.features.require('browser', c.principal); const s = await this.b.get(i); this.authz.require(c.principal, p, { accountId: s.accountId }); return s; }
  @Perm('browser:view') @Get() async all(@C() c: Ctx) { await this.features.require('browser', c.principal); const s = accountScope(c.principal, 'browser:view'); return { policies: await this.b.policies(s), sessions: await this.b.sessions(s) }; }
  @Perm('security:manage') @StepUp() @Doc(PolB) @Put('policies') policy(@Body(new Z(PolB)) b: z.infer<typeof PolB>, @C() c: Ctx) { this.authz.require(c.principal, 'browser:control', { accountId: b.accountId }); return this.b.setPolicy(b, c.principal.id, c.traceId); }
  @Perm('browser:control') @Post('accounts/:accountId/start') async start(@Param('accountId') a: string, @C() c: Ctx) { await this.features.require('browser', c.principal); this.authz.require(c.principal, 'browser:control', { accountId: a }); return this.b.start(a, c.principal.id, c.traceId); }
  @Perm('browser:control') @Doc(ActB) @Post('sessions/:id/act') async act(@Param('id') i: string, @Body(new Z(ActB)) b: z.infer<typeof ActB>, @C() c: Ctx) { await this.mine(i, c, 'browser:control'); return this.b.act(i, b, c.principal.id, c.traceId); }
  /** Taking over means signing in at the broker, which only the owner may do. */
  private owner(c: Ctx) { if (!c.principal.isOwner) throw new AppError('OWNER_ONLY', 403); }
  @Perm('browser:control') @Post('sessions/:id/takeover') async take(@Param('id') i: string, @C() c: Ctx) { this.owner(c); await this.mine(i, c, 'browser:control'); return this.b.takeover(i, true, c.principal.id, c.traceId); }
  @Perm('browser:control') @Post('sessions/:id/handback') async back(@Param('id') i: string, @C() c: Ctx) { this.owner(c); await this.mine(i, c, 'browser:control'); return this.b.takeover(i, false, c.principal.id, c.traceId); }
  @Perm('browser:control') @Doc(InB) @Post('sessions/:id/input') async input(@Param('id') i: string, @Body(new Z(InB)) b: z.infer<typeof InB>, @C() c: Ctx) { this.owner(c); await this.mine(i, c, 'browser:control'); return this.b.input(i, b); }
  @Perm('browser:view') @Get('sessions/:id/screenshot') async shot(@Param('id') i: string, @C() c: Ctx, @Res() r: Response) { const s = await this.mine(i, c, 'browser:view'); r.setHeader('content-type', 'image/png').setHeader('cache-control', 'no-store').send(await this.b.screenshot(i, c.principal.isOwner && s.status === 'OWNER_CONTROL')); }
  @Perm('browser:control') @Delete('sessions/:id') async stop(@Param('id') i: string, @C() c: Ctx) { await this.mine(i, c, 'browser:control'); return this.b.stop(i, 'STOPPED_BY_USER', c.principal.id, c.traceId); }
}
