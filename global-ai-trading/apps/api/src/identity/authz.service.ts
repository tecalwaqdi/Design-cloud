import { Injectable } from '@nestjs/common';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { decide, Grant, Permission, PERMISSIONS, Principal, Scope } from '../domain/permissions.js';

/** Rights of the background services. Kept apart from users, and never including owner-only rights. */
export const SERVICES: Record<string, Permission[]> = {
  'svc:strategy-runner': ['orders:draft', 'orders:execute', 'strategies:view', 'markets:view', 'accounts:view'],
  'svc:protection': ['orders:draft', 'orders:execute', 'accounts:view', 'markets:view'],
  'svc:risk-monitor': ['halt:activate', 'accounts:view', 'risk:view'],
  'svc:scheduler': ['reports:manage', 'backups:manage', 'system:view'],
};

@Injectable()
export class Authz {
  constructor(private db: Db) {}

  async principal(userId: string): Promise<Principal | null> {
    const u = await this.db.user.findUnique({ where: { id: userId }, include: { grants: { include: { role: true } } } });
    if (!u) return null;
    const grants: Grant[] = u.grants.map((g) => ({ id: g.id, roleKey: g.role.key, permissions: g.role.permissions, accounts: g.accounts, markets: g.markets, strategies: g.strategies, agents: g.agents, expiresAt: g.expiresAt, revokedAt: g.revokedAt }));
    const status = u.lockedUntil && u.lockedUntil > new Date() && !u.isOwner ? 'LOCKED' : u.status;
    return { id: u.id, kind: 'USER', name: u.name, isOwner: u.isOwner, status, grants };
  }
  async service(id: string): Promise<Principal> {
    const row = await this.db.serviceIdentity.findUnique({ where: { id } });
    const permissions = SERVICES[id] ?? [];
    return { id, kind: 'SERVICE', name: id, isOwner: false, status: row?.disabledAt || !permissions.length ? 'DISABLED' : 'ACTIVE',
      grants: [{ id, roleKey: id, permissions, accounts: ['*'], markets: ['*'], strategies: ['*'], agents: ['*'], expiresAt: null, revokedAt: null }] };
  }
  require(p: Principal, perm: Permission, scope: Scope = {}) {
    const d = decide(p, perm, scope);
    if (!d.allowed) throw new AppError('FORBIDDEN', 403, { permission: perm, reason: d.reason, ...scope });
    return d;
  }
  effective(p: Principal, scope: Scope = {}) {
    return PERMISSIONS.map((permission) => ({ permission, ...decide(p, permission, scope) }));
  }
}
