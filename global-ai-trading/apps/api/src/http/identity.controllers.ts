import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { AuditFilter, AuditQuery } from '../core/audit-query.service.js';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { sha256 } from '../domain/crypto.js';
import { accountScope, OWNER_ONLY, PERMISSIONS } from '../domain/permissions.js';
import { Halts } from '../halt/halt.service.js';
import { Auth } from '../identity/auth.service.js';
import { Authz } from '../identity/authz.service.js';
import { Users } from '../identity/users.service.js';
import { Features } from '../settings/features.service.js';
import { Settings } from '../settings/settings.service.js';
import { Mandates } from '../strategies/mandates.service.js';
import { COOKIE, DEVICE_COOKIE } from './auth.guard.js';
import { Authed, C, Ctx, Doc, DocQ, Perm, Public, StepUp, Z } from './decorators.js';

const email = z.string().trim().email().max(200), password = z.string().min(1).max(300), code = z.string().trim().max(40).optional();
const SetupB = z.object({ token: z.string().max(200), email, name: z.string().trim().min(1).max(80), password });
const LoginB = z.object({ email, password, code });
const StepB = z.object({ password, code });
const PkB = z.object({ id: z.string().max(100), response: z.record(z.string(), z.unknown()) });
const PkRegB = z.object({ response: z.record(z.string(), z.unknown()), label: z.string().trim().min(1).max(60) });
const CodeB = z.object({ code: z.string().trim().max(40) });
const MeB = z.object({ name: z.string().trim().min(1).max(80).optional(), locale: z.enum(['ar', 'en']).optional(), dashboard: z.object({ cards: z.array(z.object({ id: z.string().max(40), hidden: z.boolean() })).max(40) }).optional() });
const PwB = z.object({ current: password, next: password });
const DeviceB = z.object({ label: z.string().trim().min(1).max(80) });
const InviteB = z.object({ email, roleId: z.string(), hours: z.number().int().min(1).max(168) });
const AcceptB = z.object({ token: z.string().max(200), name: z.string().trim().min(1).max(80), password });
const StatusB = z.object({ status: z.enum(['ACTIVE', 'LOCKED', 'DISABLED']) });
const ids = z.array(z.string().max(60)).max(200);
const GrantB = z.object({ roleId: z.string(), accounts: ids, markets: ids, strategies: ids, agents: ids, expiresAt: z.coerce.date().nullish() });
const RoleB = z.object({ name: z.string().trim().min(1).max(60), permissions: z.array(z.string()).max(80) });
const SecretB = z.object({ name: z.string().trim().min(1).max(80), kind: z.enum(['BROKER_READ', 'BROKER_TRADE', 'MARKET_DATA', 'AI', 'NOTIFY']), env: z.enum(['SIMULATION', 'PAPER', 'LIVE']).nullish(), values: z.record(z.string().max(40), z.string().min(1).max(4000)), canTransfer: z.boolean().optional() });
const RotateB = z.object({ values: z.record(z.string().max(40), z.string().min(1).max(4000)) });
const LockB = z.object({ reason: z.string().trim().max(200).default('قفل أمني') });

const client = (c: Ctx, req: Request) => ({ ip: c.ip, userAgent: c.userAgent, deviceToken: req.cookies?.[DEVICE_COOKIE] });
const cookie = (days: number) => ({ httpOnly: true, sameSite: 'strict' as const, secure: config().secureCookies, path: '/', maxAge: days * 86400_000 });

@ApiTags('auth') @Controller('api/auth')
export class AuthController {
  constructor(private auth: Auth, private users: Users, private db: Db, private audit: Audit) {}
  @Public() @Get('state') async state() { return { needsSetup: await this.auth.needsSetup(), setupEnabled: !!config().SETUP_TOKEN, deployEnv: config().DEPLOY_ENV }; }
  @Public() @Doc(SetupB) @Post('setup') async setup(@Body(new Z(SetupB)) b: z.infer<typeof SetupB>, @C() c: Ctx, @Req() q: Request, @Res({ passthrough: true }) r: Response) { r.cookie(COOKIE, (await this.auth.setupOwner(b, client(c, q), c.traceId)).token, cookie(30)); return { ok: true }; }
  @Public() @Doc(LoginB) @Post('login') async login(@Body(new Z(LoginB)) b: z.infer<typeof LoginB>, @C() c: Ctx, @Req() q: Request, @Res({ passthrough: true }) r: Response) { r.cookie(COOKIE, (await this.auth.login(b, client(c, q), c.traceId)).token, cookie(30)); return { ok: true }; }
  @Public() @Doc(AcceptB) @Post('invite/accept') async accept(@Body(new Z(AcceptB)) b: z.infer<typeof AcceptB>, @C() c: Ctx, @Req() q: Request, @Res({ passthrough: true }) r: Response) { r.cookie(COOKIE, (await this.users.accept(b, client(c, q), c.traceId)).token, cookie(30)); return { ok: true }; }
  @Public() @Post('passkey/options') pkOptions() { return this.auth.passkeyLoginOptions(); }
  @Public() @Doc(PkB) @Post('passkey/login') async pkLogin(@Body(new Z(PkB)) b: z.infer<typeof PkB>, @C() c: Ctx, @Req() q: Request, @Res({ passthrough: true }) r: Response) { r.cookie(COOKIE, (await this.auth.passkeyLogin(b as any, client(c, q), c.traceId)).token, cookie(30)); return { ok: true }; }
  @Authed() @Post('logout') async logout(@C() c: Ctx, @Res({ passthrough: true }) r: Response) { await this.auth.revokeSessions({ id: c.sessionId }); r.clearCookie(COOKIE, { path: '/' }); return { ok: true }; }
  @Authed() @Doc(StepB) @Post('step-up') stepUp(@Body(new Z(StepB)) b: z.infer<typeof StepB>, @C() c: Ctx, @Req() q: Request) { return this.auth.stepUp(c.sessionId, c.principal.id, b, c.traceId, client(c, q)); }
}

@ApiTags('me') @Controller('api/me')
export class MeController {
  constructor(private db: Db, private auth: Auth, private authz: Authz, private features: Features, private halts: Halts, private settings: Settings, private audit: Audit) {}
  @Authed() @Get() async me(@C() c: Ctx) {
    const u = await this.db.user.findUniqueOrThrow({ where: { id: c.principal.id }, include: { passkeys: { select: { id: true, label: true, createdAt: true } }, recoveryCodes: { where: { usedAt: null }, select: { id: true } } } });
    const perms = this.authz.effective(c.principal);
    return { id: u.id, name: u.name, email: u.email, locale: u.locale, isOwner: u.isOwner, totpEnabled: u.totpEnabled, passkeys: u.passkeys, recoveryCodesLeft: u.recoveryCodes.length, dashboard: u.dashboard, sessionId: c.sessionId.slice(0, 12),
      permissions: Object.fromEntries(perms.map((p) => [p.permission, p.allowed])), features: await this.features.forUser(c.principal), profile: await this.settings.get('general.profile'), maintenance: await this.settings.get('system.maintenance'), deployEnv: config().DEPLOY_ENV, vapidPublic: config().VAPID_PUBLIC ?? null };
  }
  @Authed() @Get('access') access(@C() c: Ctx, @Query('accountId') accountId?: string, @Query('mic') mic?: string) { return this.authz.effective(c.principal, { accountId, mic }); }
  @Authed() @Doc(MeB) @Patch() async patch(@Body(new Z(MeB)) b: z.infer<typeof MeB>, @C() c: Ctx) { await this.db.user.update({ where: { id: c.principal.id }, data: b }); return { ok: true }; }
  @Authed() @StepUp() @Doc(PwB) @Post('password') async pw(@Body(new Z(PwB)) b: z.infer<typeof PwB>, @C() c: Ctx) {
    const u = await this.db.user.findUniqueOrThrow({ where: { id: c.principal.id } });
    if (!(await this.auth.checkPassword(u, b.current))) throw new AppError('BAD_CREDENTIALS', 401);
    await this.auth.assertPassword(b.next);
    await this.db.user.update({ where: { id: u.id }, data: { passwordHash: await this.auth.hashPassword(b.next) } });
    await this.auth.revokeSessions({ userId: u.id, not: c.sessionId });
    await this.audit.log({ traceId: c.traceId, actor: u.id, action: 'password.changed' });
    return { ok: true };
  }
  @Authed() @Post('totp/begin') async totpBegin(@C() c: Ctx) { const r = await this.auth.totpBegin(c.principal.id); return { ...r, qr: await QRCode.toDataURL(r.uri, { margin: 1, width: 220 }) }; }
  @Authed() @Doc(CodeB) @Post('totp/enable') totpEnable(@Body(new Z(CodeB)) b: z.infer<typeof CodeB>, @C() c: Ctx) { return this.auth.totpEnable(c.principal.id, b.code, c.traceId); }
  @Authed() @StepUp() @Post('totp/disable') totpDisable(@C() c: Ctx) { return this.auth.totpDisable(c.principal.id, c.traceId); }
  @Authed() @StepUp() @Post('recovery-codes') async codes(@C() c: Ctx) { return { recoveryCodes: await this.auth.newRecoveryCodes(c.principal.id, c.traceId) }; }
  @Authed() @StepUp() @Post('passkeys/options') pkOptions(@C() c: Ctx) { return this.auth.passkeyRegisterOptions(c.principal.id, c.sessionId); }
  @Authed() @StepUp() @Doc(PkRegB) @Post('passkeys') pkAdd(@Body(new Z(PkRegB)) b: z.infer<typeof PkRegB>, @C() c: Ctx) { return this.auth.passkeyRegister(c.principal.id, c.sessionId, b.response, b.label, c.traceId); }
  @Authed() @StepUp() @Delete('passkeys/:id') async pkDel(@Param('id') id: string, @C() c: Ctx) { const r = await this.db.webAuthnCredential.deleteMany({ where: { id, userId: c.principal.id } }); if (!r.count) throw notFound('passkey'); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'passkey.removed', target: id }); return { ok: true }; }
  @Authed() @Get('sessions') async sessions(@C() c: Ctx) { return (await this.db.session.findMany({ where: { userId: c.principal.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: 'desc' } })).map((s) => ({ ref: sha256(s.id).slice(0, 24), current: s.id === c.sessionId, ip: s.ip, userAgent: s.userAgent, createdAt: s.createdAt, lastSeenAt: s.lastSeenAt, expiresAt: s.expiresAt, trusted: !!s.deviceId })); }
  @Authed() @Delete('sessions/:ref') async sessDel(@Param('ref') ref: string, @C() c: Ctx) {
    const l = await this.db.session.findMany({ where: { userId: c.principal.id, revokedAt: null } });
    const r = await this.auth.revokeSessions(ref === 'others' ? { userId: c.principal.id, not: c.sessionId } : { userId: c.principal.id, id: l.find((s) => sha256(s.id).startsWith(ref) && ref.length === 24)?.id ?? '-' });
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'session.revoked', data: { count: r.count } });
    return { revoked: r.count };
  }
  @Authed() @Get('devices') devices(@C() c: Ctx) { return this.db.trustedDevice.findMany({ where: { userId: c.principal.id, revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: 'desc' } }).then((l) => l.map(({ id, ...d }) => ({ ...d, ref: sha256(id).slice(0, 24) }))); }
  @Authed() @StepUp() @Doc(DeviceB) @Post('devices') async trust(@Body(new Z(DeviceB)) b: z.infer<typeof DeviceB>, @C() c: Ctx, @Res({ passthrough: true }) r: Response) { r.cookie(DEVICE_COOKIE, await this.auth.trustDevice(c.principal.id, b.label), cookie(90)); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'device.trusted', data: { label: b.label } }); return { ok: true }; }
  @Authed() @Delete('devices/:ref') async untrust(@Param('ref') ref: string, @C() c: Ctx) { const d = (await this.db.trustedDevice.findMany({ where: { userId: c.principal.id } })).find((x) => sha256(x.id).slice(0, 24) === ref); if (!d) throw notFound('device'); await this.db.trustedDevice.update({ where: { id: d.id }, data: { revokedAt: new Date() } }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'device.revoked' }); return { ok: true }; }
  @Authed() @Get('logins') logins(@C() c: Ctx) { return this.db.loginEvent.findMany({ where: { userId: c.principal.id }, orderBy: { at: 'desc' }, take: 50 }); }
}

@ApiTags('users') @Controller('api')
export class UsersController {
  constructor(private users: Users, private authz: Authz, private auth: Auth, private audit: Audit) {}
  @Perm('users:view') @Get('users') list() { return this.users.list(); }
  @Perm('users:view') @Get('users/:id/access') async access(@Param('id') id: string, @Query('accountId') accountId?: string, @Query('mic') mic?: string) { const p = await this.authz.principal(id); if (!p) throw notFound('user'); return this.authz.effective(p, { accountId, mic }); }
  @Perm('users:manage') @StepUp() @Doc(StatusB) @Patch('users/:id/status') status(@Param('id') id: string, @Body(new Z(StatusB)) b: z.infer<typeof StatusB>, @C() c: Ctx) { return this.users.setStatus(id, b.status, c.principal, c.traceId); }
  @Perm('users:manage') @StepUp() @Delete('users/:id') remove(@Param('id') id: string, @C() c: Ctx) { return this.users.remove(id, c.principal, c.traceId); }
  @Perm('users:manage') @Post('users/:id/sessions/revoke') async revoke(@Param('id') id: string, @C() c: Ctx) { const u = await this.authz.principal(id); if (u?.isOwner && !c.principal.isOwner) throw new AppError('OWNER_PROTECTED', 403); const r = await this.auth.revokeSessions({ userId: id }); await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'session.revoked', target: id, data: { count: r.count } }); return { revoked: r.count }; }
  @Perm('users:view') @Get('invites') invites() { return this.users.invites(); }
  @Perm('users:manage') @StepUp() @Doc(InviteB) @Post('invites') invite(@Body(new Z(InviteB)) b: z.infer<typeof InviteB>, @C() c: Ctx) { return this.users.invite(b, c.principal, c.traceId); }
  @Perm('users:manage') @Delete('invites/:id') revokeInvite(@Param('id') id: string, @C() c: Ctx) { return this.users.revokeInvite(id, c.principal.id, c.traceId); }
  @Perm('roles:manage') @StepUp() @Doc(GrantB) @Post('users/:id/grants') grant(@Param('id') id: string, @Body(new Z(GrantB)) b: z.infer<typeof GrantB>, @C() c: Ctx) { return this.users.grant(id, b, c.principal, c.traceId); }
  @Perm('roles:manage') @Delete('grants/:id') revokeGrant(@Param('id') id: string, @C() c: Ctx) { return this.users.revokeGrant(id, c.principal, c.traceId); }
  @Perm('users:view') @Get('roles') async roles() { return { roles: await this.users.roles(), permissions: PERMISSIONS, ownerOnly: OWNER_ONLY }; }
  @Perm('roles:manage') @StepUp() @Doc(RoleB) @Post('roles') createRole(@Body(new Z(RoleB)) b: z.infer<typeof RoleB>, @C() c: Ctx) { return this.users.createRole(b, c.principal.id, c.traceId); }
  @Perm('roles:manage') @StepUp() @Doc(RoleB) @Put('roles/:id') updateRole(@Param('id') id: string, @Body(new Z(RoleB)) b: z.infer<typeof RoleB>, @C() c: Ctx) { return this.users.updateRole(id, b, c.principal.id, c.traceId); }
  @Perm('roles:manage') @StepUp() @Delete('roles/:id') deleteRole(@Param('id') id: string, @C() c: Ctx) { return this.users.deleteRole(id, c.principal.id, c.traceId); }
}

@ApiTags('security') @Controller('api')
export class SecurityController {
  constructor(private users: Users, private vault: Vault, private halts: Halts, private auth: Auth, private mandates: Mandates, private audit: Audit, private auditQ: AuditQuery, private db: Db) {}
  @Perm('security:manage') @DocQ('email') @Get('security/logins') logins(@Query('email') q?: string) { return this.users.loginEvents({ email: q, take: 200 }); }
  /** One action for a suspected break-in: stop all sending, end every other session, withdraw every standing mandate. */
  @Perm('security:manage') @Doc(LockB) @Post('security/lock') async lock(@Body(new Z(LockB)) b: z.infer<typeof LockB>, @C() c: Ctx) {
    const h = await this.halts.activate({ scope: 'ALL', reason: b.reason, cause: 'SECURITY_LOCK' }, c.principal.id, c.traceId);
    const m = await this.mandates.revoke({}, c.principal.id, 'SECURITY_LOCK', c.traceId);
    const s = await this.auth.revokeSessions({ not: c.sessionId });
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'security.lock', data: { sessions: s.count, mandates: m.revoked } });
    return { halt: h.id, sessionsRevoked: s.count, mandatesRevoked: m.revoked };
  }
  @Perm('secrets:view') @Get('secrets') secrets() { return this.vault.list(); }
  @Perm('secrets:manage') @StepUp() @Doc(SecretB) @Post('secrets') create(@Body(new Z(SecretB)) b: z.infer<typeof SecretB>, @C() c: Ctx) { return this.vault.create(b, c.principal.id, c.traceId); }
  @Perm('secrets:manage') @StepUp() @Doc(RotateB) @Post('secrets/:id/rotate') rotate(@Param('id') id: string, @Body(new Z(RotateB)) b: z.infer<typeof RotateB>, @C() c: Ctx) { return this.vault.rotate(id, b.values, c.principal.id, c.traceId); }
  /** Taking a key away is always immediate, so it asks for no second sign-in. */
  @Perm('secrets:manage') @Delete('secrets/:id') revoke(@Param('id') id: string, @C() c: Ctx) { return this.vault.revoke(id, c.principal.id, c.traceId); }

  private filter(q: Record<string, string>): AuditFilter { const d = (v?: string) => (v && !isNaN(+new Date(v)) ? new Date(v) : undefined); return { q: q.q, action: q.action, actor: q.actor, accountId: q.accountId, traceId: q.traceId, env: ['SIMULATION', 'PAPER', 'LIVE'].includes(q.env) ? q.env : undefined, from: d(q.from), to: d(q.to), before: /^\d+$/.test(q.before ?? '') ? q.before : undefined, take: Math.min(Number(q.take) || 100, 500) }; }
  @Perm('audit:view') @DocQ('q', 'action', 'actor', 'accountId', 'traceId', 'env', 'from', 'to', 'before', 'take') @Get('audit') search(@Query() q: Record<string, string>, @C() c: Ctx) { return this.auditQ.search(this.filter(q), accountScope(c.principal, 'audit:view')); }
  @Perm('audit:view') @Get('audit/verify') verify() { return this.audit.verify(); }
  @Perm('audit:export') @Get('audit/export') async export(@Query() q: Record<string, string>, @C() c: Ctx, @Res() r: Response) {
    const csv = await this.auditQ.csv(this.filter(q), accountScope(c.principal, 'audit:export'));
    await this.audit.log({ traceId: c.traceId, actor: c.principal.id, action: 'audit.export' });
    r.setHeader('content-type', 'text/csv; charset=utf-8').setHeader('content-disposition', 'attachment; filename="audit.csv"').send(csv);
  }
}
