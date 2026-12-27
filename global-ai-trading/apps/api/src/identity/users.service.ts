import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { randomToken, sha256 } from '../domain/crypto.js';
import { OWNER_ONLY, Permission, PERMISSIONS, Principal } from '../domain/permissions.js';
import { Mandates } from '../strategies/mandates.service.js';
import { Auth, Client } from './auth.service.js';
import { Authz } from './authz.service.js';

export interface GrantInput { roleId: string; accounts: string[]; markets: string[]; strategies: string[]; agents: string[]; expiresAt?: Date | null }

@Injectable()
export class Users {
  constructor(private db: Db, private audit: Audit, private auth: Auth, private authz: Authz, private mandates: Mandates, private bus: RedisBus) {}

  async list() {
    const l = await this.db.user.findMany({ include: { grants: { include: { role: true } }, sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } }, passkeys: { select: { id: true } } }, orderBy: { createdAt: 'asc' } });
    return l.map((u) => ({ id: u.id, email: u.email, name: u.name, isOwner: u.isOwner, status: u.status, lockedUntil: u.lockedUntil, totpEnabled: u.totpEnabled, passkeys: u.passkeys.length, sessions: u.sessions.length, createdAt: u.createdAt, grants: u.grants }));
  }
  private async target(id: string, actor: Principal) {
    const u = await this.db.user.findUnique({ where: { id } });
    if (!u) throw notFound('user');
    if (u.isOwner && !actor.isOwner) throw new AppError('OWNER_PROTECTED', 403);
    return u;
  }
  private async assertNotLastOwner(id: string) {
    const u = await this.db.user.findUniqueOrThrow({ where: { id } });
    if (u.isOwner && (await this.db.user.count({ where: { isOwner: true, status: 'ACTIVE', id: { not: id } } })) === 0) throw new AppError('LAST_OWNER', 409);
  }

  /** A new person starts with a role and no accounts. Access to money is always a separate, explicit grant. */
  async invite(i: { email: string; roleId: string; hours: number }, actor: Principal, traceId: string) {
    const email = i.email.toLowerCase();
    if (await this.db.user.findUnique({ where: { email } })) throw new AppError('EMAIL_IN_USE', 409);
    await this.assertMayGive(i.roleId, actor);
    const token = randomToken();
    const r = await this.db.invite.create({ data: { email, roleId: i.roleId, tokenHash: sha256(token), createdBy: actor.id, expiresAt: new Date(Date.now() + i.hours * 3600_000) } });
    await this.audit.log({ traceId, actor: actor.id, action: 'user.invited', target: r.id, data: { email, roleId: i.roleId, expiresAt: r.expiresAt } });
    return { id: r.id, email, expiresAt: r.expiresAt, path: `/invite#${token}` };
  }
  invites() { return this.db.invite.findMany({ where: { acceptedAt: null, revokedAt: null }, select: { id: true, email: true, roleId: true, expiresAt: true, createdAt: true }, orderBy: { createdAt: 'desc' } }); }
  async revokeInvite(id: string, actor: string, traceId: string) {
    await this.db.invite.update({ where: { id }, data: { revokedAt: new Date() } });
    await this.audit.log({ traceId, actor, action: 'user.invite_revoked', target: id });
    return { ok: true };
  }
  async accept(i: { token: string; name: string; password: string }, c: Client, traceId: string) {
    if ((await this.bus.hit(`invite:${c.ip}`, 60)) > 10) throw new AppError('RATE_LIMITED', 429);
    await this.auth.assertPassword(i.password);
    const passwordHash = await this.auth.hashPassword(i.password);
    const user = await this.db.$transaction(async (tx) => {
      const inv = await tx.invite.findUnique({ where: { tokenHash: sha256(i.token) } });
      if (!inv || inv.acceptedAt || inv.revokedAt || inv.expiresAt <= new Date()) throw new AppError('INVITE_INVALID', 410);
      const used = await tx.invite.updateMany({ where: { id: inv.id, acceptedAt: null }, data: { acceptedAt: new Date() } });
      if (!used.count) throw new AppError('INVITE_INVALID', 410);
      const u = await tx.user.create({ data: { email: inv.email, name: i.name, passwordHash, grants: { create: { roleId: inv.roleId, grantedBy: inv.createdBy } } } });
      await this.audit.log({ traceId, actor: u.id, action: 'user.joined', target: u.id, data: { invite: inv.id } }, tx);
      return u;
    });
    return this.auth.openSession(user, c);
  }

  async setStatus(id: string, status: 'ACTIVE' | 'LOCKED' | 'DISABLED', actor: Principal, traceId: string) {
    await this.target(id, actor);
    if (id === actor.id) throw new AppError('NOT_YOURSELF', 409);
    if (status !== 'ACTIVE') await this.assertNotLastOwner(id);
    const r = await this.db.user.update({ where: { id }, data: { status, ...(status === 'ACTIVE' ? { lockedUntil: null, failedLogins: 0 } : {}) }, select: { id: true, status: true } });
    if (status !== 'ACTIVE') { await this.auth.revokeSessions({ userId: id }); await this.mandates.revoke({ ownerId: id }, actor.id, 'OWNER_LOCKED', traceId); }
    await this.audit.log({ traceId, actor: actor.id, action: 'user.status', target: id, data: { status } });
    return r;
  }
  async remove(id: string, actor: Principal, traceId: string) {
    const u = await this.target(id, actor);
    if (id === actor.id) throw new AppError('NOT_YOURSELF', 409);
    await this.assertNotLastOwner(id);
    await this.mandates.revoke({ ownerId: id }, actor.id, 'USER_REMOVED', traceId);
    await this.db.user.delete({ where: { id } });
    await this.audit.log({ traceId, actor: actor.id, action: 'user.removed', target: id, data: { email: u.email } });
    return { ok: true };
  }

  /** Nobody can hand out a right that they do not hold themselves, and only the owner changes grants and roles. */
  private async assertMayGive(roleId: string, actor: Principal) {
    const role = await this.db.role.findUnique({ where: { id: roleId } });
    if (!role) throw notFound('role');
    if (role.key === 'OWNER') throw new AppError('OWNER_ROLE_NOT_GRANTABLE', 409);
    if (!actor.isOwner) { const missing = role.permissions.filter((p) => !this.authz.effective(actor).find((e) => e.permission === p)?.allowed); if (missing.length) throw new AppError('ESCALATION', 403, missing); }
    return role;
  }
  async grant(userId: string, i: GrantInput, actor: Principal, traceId: string) {
    if (userId === actor.id) throw new AppError('SELF_GRANT', 403);
    await this.target(userId, actor);
    const role = await this.assertMayGive(i.roleId, actor);
    const r = await this.db.roleGrant.create({ data: { userId, ...i, expiresAt: i.expiresAt ?? null, grantedBy: actor.id } });
    await this.audit.log({ traceId, actor: actor.id, action: 'role.granted', target: userId, data: { role: role.key, ...i } });
    return r;
  }
  /** Orders that waited on this right are checked again at sending and refused there. Mandates of the person end now. */
  async revokeGrant(id: string, actor: Principal, traceId: string) {
    const g = await this.db.roleGrant.update({ where: { id }, data: { revokedAt: new Date() }, include: { role: true } });
    const m = await this.mandates.revoke({ ownerId: g.userId }, actor.id, 'PERMISSION_REVOKED', traceId);
    await this.audit.log({ traceId, actor: actor.id, action: 'role.revoked', target: g.userId, data: { role: g.role.key, mandates: m.revoked } });
    return { ok: true, mandatesRevoked: m.revoked };
  }
  roles() { return this.db.role.findMany({ orderBy: [{ system: 'desc' }, { name: 'asc' }], include: { _count: { select: { grants: { where: { revokedAt: null } } } } } }); }
  private clean(perms: string[]) {
    const bad = perms.filter((p) => !(PERMISSIONS as readonly string[]).includes(p) || OWNER_ONLY.includes(p as Permission));
    if (bad.length) throw new AppError('PERMISSION_NOT_GRANTABLE', 422, bad);
    return [...new Set(perms)];
  }
  async createRole(i: { name: string; permissions: string[] }, actor: string, traceId: string) {
    const r = await this.db.role.create({ data: { key: `CUSTOM_${randomToken(6)}`, name: i.name, permissions: this.clean(i.permissions) } });
    await this.audit.log({ traceId, actor, action: 'role.create', target: r.id, data: i });
    return r;
  }
  async updateRole(id: string, i: { name: string; permissions: string[] }, actor: string, traceId: string) {
    const cur = await this.db.role.findUnique({ where: { id } });
    if (!cur) throw notFound('role');
    if (cur.system) throw new AppError('SYSTEM_ROLE', 409);
    const r = await this.db.role.update({ where: { id }, data: { name: i.name, permissions: this.clean(i.permissions) } });
    await this.audit.log({ traceId, actor, action: 'role.update', target: id, data: { before: cur.permissions, after: r.permissions } });
    return r;
  }
  async deleteRole(id: string, actor: string, traceId: string) {
    const cur = await this.db.role.findUnique({ where: { id }, include: { grants: { take: 1 } } });
    if (!cur) throw notFound('role');
    if (cur.system) throw new AppError('SYSTEM_ROLE', 409);
    if (cur.grants.length) throw new AppError('ROLE_IN_USE', 409);
    await this.db.role.delete({ where: { id } });
    await this.audit.log({ traceId, actor, action: 'role.delete', target: id });
    return { ok: true };
  }
  loginEvents(q: { email?: string; take?: number }) { return this.db.loginEvent.findMany({ where: { email: q.email ? { contains: q.email.toLowerCase() } : undefined }, orderBy: { at: 'desc' }, take: Math.min(q.take ?? 100, 500) }); }
}
