import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server';
import type { Session, User } from '@prisma/client';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { Vault } from '../core/vault.service.js';
import { base32, randomToken, safeEqual, sha256, verifyTotp } from '../domain/crypto.js';
import { Notifier } from '../notify/notifier.service.js';
import { Settings } from '../settings/settings.service.js';
import { randomBytes } from 'node:crypto';

export interface Client { ip: string; userAgent: string; deviceToken?: string }
const DUMMY = hash(randomToken());

@Injectable()
export class Auth {
  constructor(private db: Db, private audit: Audit, private settings: Settings, private vault: Vault, private bus: RedisBus, private notify: Notifier) {}

  async assertPassword(pw: string) {
    const p = await this.settings.get('security.password');
    if (pw.length < p.minLength) throw new AppError('WEAK_PASSWORD', 422, { minLength: p.minLength });
    if (p.requireMixed && !(/\p{L}/u.test(pw) && /\d/.test(pw) && /[^\p{L}\d]/u.test(pw))) throw new AppError('WEAK_PASSWORD', 422, { requireMixed: true });
  }
  hashPassword = (pw: string) => hash(pw);
  checkPassword = (u: User, pw: string) => verify(u.passwordHash, pw).catch(() => false);

  async needsSetup() { return (await this.db.user.count({ where: { isOwner: true } })) === 0; }

  async setupOwner(i: { token: string; email: string; name: string; password: string }, c: Client, traceId: string) {
    const t = config().SETUP_TOKEN;
    if (!t || !safeEqual(i.token, t)) { await this.record(null, i.email, c, 'SETUP_TOKEN_INVALID'); throw new AppError('SETUP_TOKEN_INVALID', 403); }
    await this.assertPassword(i.password);
    const passwordHash = await hash(i.password);
    const user = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7100::bigint)`;
      if (await tx.user.count({ where: { isOwner: true } })) throw new AppError('ALREADY_SET_UP', 409);
      return tx.user.create({ data: { email: i.email.toLowerCase(), name: i.name, passwordHash, isOwner: true } });
    });
    await this.audit.log({ traceId, actor: user.id, action: 'owner.created', target: user.id });
    return this.openSession(user, c);
  }

  private record(userId: string | null, email: string, c: Client, result: string) {
    return this.db.loginEvent.create({ data: { userId, email: email.toLowerCase().slice(0, 200), ip: c.ip, userAgent: c.userAgent.slice(0, 300), result } });
  }

  async login(i: { email: string; password: string; code?: string }, c: Client, traceId: string) {
    const pol = await this.settings.get('security.login');
    const rl = await this.settings.get('security.rateLimit');
    if ((await this.bus.hit(`login:${c.ip}`, 60)) > rl.loginPerMinute) throw new AppError('RATE_LIMITED', 429);
    const user = await this.db.user.findUnique({ where: { email: i.email.toLowerCase() } });
    // Same work for unknown users, so response time does not reveal which emails exist.
    const okPw = await verify(user?.passwordHash ?? (await DUMMY), i.password).catch(() => false);
    if (!user) { await this.record(null, i.email, c, 'BAD_CREDENTIALS'); throw new AppError('BAD_CREDENTIALS', 401); }
    if (user.lockedUntil && user.lockedUntil > new Date()) { await this.record(user.id, i.email, c, 'LOCKED'); throw new AppError('ACCOUNT_LOCKED', 423, { until: user.lockedUntil }); }
    if (!okPw) return this.fail(user, c, 'BAD_CREDENTIALS', pol);
    if (user.status !== 'ACTIVE') { await this.record(user.id, i.email, c, user.status); throw new AppError('ACCOUNT_LOCKED', 423); }
    if (user.totpEnabled) {
      if (!i.code) throw new AppError('TOTP_REQUIRED', 401);
      if (!(await this.checkSecondFactor(user, i.code))) return this.fail(user, c, 'BAD_TOTP', pol);
    }
    return this.openSession(user, c, traceId);
  }

  private async fail(user: User, c: Client, result: string, pol: any): Promise<never> {
    const u = await this.db.user.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 } } });
    await this.record(user.id, user.email, c, result);
    if (u.failedLogins >= pol.maxFailures) {
      // Temporary lock only, so the last owner can never be locked out for good by someone else.
      await this.db.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(Date.now() + pol.lockMinutes * 60_000), failedLogins: 0 } });
      if ((await this.settings.get('security.alerts')).failedLogins) await this.notify.emit('security.login_locked', { email: user.email, ip: c.ip });
    }
    throw new AppError('BAD_CREDENTIALS', 401);
  }

  async checkSecondFactor(user: User, code: string): Promise<boolean> {
    if (/^\d{6}$/.test(code) && user.totpSecretEnc) {
      const step = verifyTotp(this.vault.openField(user.totpSecretEnc, user.id), code, user.totpLastStep);
      if (step === null) return false;
      const r = await this.db.user.updateMany({ where: { id: user.id, totpLastStep: { lt: step } }, data: { totpLastStep: step } });
      return r.count === 1;
    }
    const r = await this.db.recoveryCode.updateMany({ where: { userId: user.id, hash: sha256(code.trim().toUpperCase()), usedAt: null }, data: { usedAt: new Date() } });
    return r.count === 1;
  }

  async openSession(user: User, c: Client, _traceId?: string) {
    const token = randomToken();
    const s = await this.settings.get('security.session');
    const known = c.deviceToken ? await this.db.trustedDevice.findFirst({ where: { id: sha256(c.deviceToken), userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } } }) : null;
    const session = await this.db.session.create({ data: { id: sha256(token), userId: user.id, ip: c.ip, userAgent: c.userAgent.slice(0, 300), deviceId: known?.id, expiresAt: new Date(Date.now() + s.maxHours * 3600_000), stepUpAt: new Date() } });
    if (known) await this.db.trustedDevice.update({ where: { id: known.id }, data: { lastSeenAt: new Date() } });
    await this.db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
    await this.record(user.id, user.email, c, 'OK');
    if (!known && (await this.settings.get('security.alerts')).newDevice) await this.notify.emit('security.new_device', { email: user.email, ip: c.ip });
    return { token, session, user };
  }

  async resolve(token: string | undefined): Promise<{ session: Session; user: User } | null> {
    if (!token) return null;
    const s = await this.db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
    if (!s || s.revokedAt || s.expiresAt <= new Date()) return null;
    const pol = await this.settings.get('security.session');
    if (Date.now() - s.lastSeenAt.getTime() > pol.idleMinutes * 60_000) return null;
    if (Date.now() - s.lastSeenAt.getTime() > 30_000) await this.db.session.update({ where: { id: s.id }, data: { lastSeenAt: new Date() } });
    const { user, ...session } = s;
    return { session, user };
  }

  /** Re-authentication for sensitive operations. */
  async stepUp(sessionId: string, userId: string, i: { password: string; code?: string }, traceId: string, c: Client) {
    if ((await this.bus.hit(`stepup:${userId}`, 60)) > 8) throw new AppError('RATE_LIMITED', 429);
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    const ok = (await verify(user.passwordHash, i.password).catch(() => false)) && (!user.totpEnabled || (!!i.code && (await this.checkSecondFactor(user, i.code))));
    if (!ok) { await this.record(user.id, user.email, c, 'STEPUP_FAILED'); throw new AppError(user.totpEnabled && !i.code ? 'TOTP_REQUIRED' : 'BAD_CREDENTIALS', 401); }
    await this.db.session.update({ where: { id: sessionId }, data: { stepUpAt: new Date() } });
    await this.audit.log({ traceId, actor: userId, action: 'session.stepup' });
    return { ok: true };
  }

  // ── TOTP ──
  async totpBegin(userId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) throw new AppError('TOTP_ALREADY_ENABLED', 409);
    const secret = base32(randomBytes(20));
    await this.db.user.update({ where: { id: userId }, data: { totpSecretEnc: this.vault.sealField(secret, userId), totpLastStep: 0 } });
    return { secret, uri: `otpauth://totp/GlobalAITrading:${encodeURIComponent(user.email)}?secret=${secret}&issuer=GlobalAITrading` };
  }
  async totpEnable(userId: string, code: string, traceId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.totpEnabled) throw new AppError('TOTP_ALREADY_ENABLED', 409);
    if (!user.totpSecretEnc || !(await this.checkSecondFactor(user, code))) throw new AppError('BAD_CODE', 422);
    await this.db.user.update({ where: { id: userId }, data: { totpEnabled: true } });
    await this.audit.log({ traceId, actor: userId, action: 'totp.enabled' });
    return { recoveryCodes: await this.newRecoveryCodes(userId, traceId) };
  }
  async totpDisable(userId: string, traceId: string) {
    await this.db.user.update({ where: { id: userId }, data: { totpEnabled: false, totpSecretEnc: null } });
    await this.audit.log({ traceId, actor: userId, action: 'totp.disabled' });
    return { ok: true };
  }
  async newRecoveryCodes(userId: string, traceId: string) {
    const codes = Array.from({ length: 10 }, () => base32(randomBytes(10)).match(/.{4}/g)!.join('-'));
    await this.db.$transaction([this.db.recoveryCode.deleteMany({ where: { userId } }), this.db.recoveryCode.createMany({ data: codes.map((c) => ({ userId, hash: sha256(c) })) })]);
    await this.audit.log({ traceId, actor: userId, action: 'recovery_codes.created' });
    return codes;
  }

  // ── Passkeys ──
  private get rp() { const u = new URL(config().APP_ORIGIN); return { rpID: u.hostname, origin: u.origin }; }
  async passkeyRegisterOptions(userId: string, sessionId: string) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId }, include: { passkeys: true } });
    const o = await generateRegistrationOptions({ rpName: 'Global AI Trading', rpID: this.rp.rpID, userName: user.email, excludeCredentials: user.passkeys.map((p) => ({ id: p.id })), authenticatorSelection: { residentKey: 'preferred', userVerification: 'required' } });
    await this.db.session.update({ where: { id: sessionId }, data: { challenge: o.challenge } });
    return o;
  }
  async passkeyRegister(userId: string, sessionId: string, response: any, label: string, traceId: string) {
    const s = await this.db.session.findUniqueOrThrow({ where: { id: sessionId } });
    if (!s.challenge) throw new AppError('NO_CHALLENGE', 409);
    await this.db.session.update({ where: { id: sessionId }, data: { challenge: null } });
    const v = await verifyRegistrationResponse({ response, expectedChallenge: s.challenge, expectedOrigin: this.rp.origin, expectedRPID: this.rp.rpID }).catch(() => ({ verified: false }) as const);
    if (!v.verified || !('registrationInfo' in v) || !v.registrationInfo) throw new AppError('PASSKEY_INVALID', 422);
    const k = v.registrationInfo.credential;
    await this.db.webAuthnCredential.create({ data: { id: k.id, userId, publicKey: Buffer.from(k.publicKey), counter: BigInt(k.counter), transports: (k.transports ?? []) as string[], label } });
    await this.audit.log({ traceId, actor: userId, action: 'passkey.added', target: k.id });
    return { ok: true };
  }
  async passkeyLoginOptions() {
    const o = await generateAuthenticationOptions({ rpID: this.rp.rpID, userVerification: 'required' });
    const id = randomToken(16);
    await this.bus.client.set(`pk:${id}`, o.challenge, 'EX', 300);
    return { id, options: o };
  }
  async passkeyLogin(i: { id: string; response: any }, c: Client, traceId: string) {
    if ((await this.bus.hit(`login:${c.ip}`, 60)) > (await this.settings.get('security.rateLimit')).loginPerMinute) throw new AppError('RATE_LIMITED', 429);
    const challenge = await this.bus.client.getdel(`pk:${i.id}`);
    const cred = i.response?.id ? await this.db.webAuthnCredential.findUnique({ where: { id: String(i.response.id) }, include: { user: true } }) : null;
    if (!challenge || !cred || cred.user.status !== 'ACTIVE') throw new AppError('PASSKEY_INVALID', 401);
    const v = await verifyAuthenticationResponse({ response: i.response, expectedChallenge: challenge, expectedOrigin: this.rp.origin, expectedRPID: this.rp.rpID, requireUserVerification: true,
      credential: { id: cred.id, publicKey: new Uint8Array(cred.publicKey), counter: Number(cred.counter), transports: cred.transports as any } }).catch(() => ({ verified: false }) as const);
    if (!v.verified || !('authenticationInfo' in v)) throw new AppError('PASSKEY_INVALID', 401);
    await this.db.webAuthnCredential.update({ where: { id: cred.id }, data: { counter: BigInt(v.authenticationInfo.newCounter) } });
    return this.openSession(cred.user, c, traceId);
  }

  async trustDevice(userId: string, label: string) {
    const token = randomToken();
    await this.db.trustedDevice.create({ data: { id: sha256(token), userId, label: label.slice(0, 80), expiresAt: new Date(Date.now() + 90 * 86400_000) } });
    return token;
  }
  async revokeSessions(where: { id?: string; userId?: string; not?: string }) {
    return this.db.session.updateMany({ where: { id: where.id ?? (where.not ? { not: where.not } : undefined), userId: where.userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}
