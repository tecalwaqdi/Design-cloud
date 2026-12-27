/** Permission catalogue (section 20). Everything not granted is denied. */
export const PERMISSIONS = [
  'dashboard:view', 'users:view', 'users:manage', 'roles:manage', 'audit:view', 'audit:export',
  'brokers:view', 'brokers:manage', 'accounts:view', 'accounts:manage', 'secrets:view', 'secrets:manage',
  'markets:view', 'markets:manage', 'news:manage',
  'orders:view', 'orders:draft', 'orders:execute', 'orders:approve', 'orders:cancel', 'orders:export',
  'strategies:view', 'strategies:edit', 'strategies:delete', 'strategies:approve', 'backtests:run',
  'mandates:view', 'mandates:grant', 'mandates:revoke', 'modes:manage', 'live:enable',
  'risk:view', 'risk:manage', 'halt:activate', 'halt:release',
  'ai:view', 'ai:manage', 'agents:run', 'browser:view', 'browser:control',
  'reports:view', 'reports:export', 'reports:manage', 'notifications:manage',
  'settings:view', 'settings:manage', 'security:manage', 'system:view', 'system:manage', 'backups:manage', 'backups:restore',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** Rights that only the owner can hold. They cannot be put into any custom role. */
export const OWNER_ONLY: Permission[] = ['live:enable', 'mandates:grant', 'halt:release', 'backups:restore', 'roles:manage', 'risk:manage'];

const view = PERMISSIONS.filter((p) => p.endsWith(':view') && !['users:view', 'secrets:view', 'audit:view', 'system:view'].includes(p));
export const SYSTEM_ROLES: { key: string; name: string; permissions: Permission[] }[] = [
  { key: 'OWNER', name: 'المالك', permissions: [...PERMISSIONS] },
  { key: 'ADMIN', name: 'مدير', permissions: [...view, 'users:view', 'users:manage', 'audit:view', 'audit:export', 'system:view', 'system:manage', 'settings:manage', 'notifications:manage', 'brokers:manage', 'accounts:manage', 'markets:manage', 'halt:activate', 'backups:manage', 'ai:manage', 'reports:manage', 'reports:export'] },
  { key: 'ANALYST', name: 'محلل', permissions: [...view, 'strategies:edit', 'backtests:run', 'agents:run', 'news:manage', 'reports:export', 'orders:draft'] },
  { key: 'OPERATOR', name: 'مشغّل', permissions: [...view, 'orders:draft', 'orders:execute', 'orders:cancel', 'halt:activate', 'browser:control', 'mandates:revoke'] },
  { key: 'VIEWER', name: 'مشاهد', permissions: [...view] },
];

export interface Grant { id: string; roleKey: string; permissions: string[]; accounts: string[]; markets: string[]; strategies: string[]; agents: string[]; expiresAt: Date | null; revokedAt: Date | null }
export interface Scope { accountId?: string; mic?: string; strategyId?: string; agentId?: string }
export interface Principal { id: string; kind: 'USER' | 'SERVICE' | 'AGENT'; name: string; isOwner: boolean; status: string; grants: Grant[] }
export interface Decision { allowed: boolean; reason: string; via?: string }

const covers = (list: string[], id?: string) => id === undefined || list.includes('*') || list.includes(id);

export function decide(p: Principal | null | undefined, perm: Permission, scope: Scope = {}, now = new Date()): Decision {
  if (!p) return { allowed: false, reason: 'NO_PRINCIPAL' };
  if (p.status !== 'ACTIVE') return { allowed: false, reason: `PRINCIPAL_${p.status}` };
  if (p.kind !== 'USER' && OWNER_ONLY.includes(perm)) return { allowed: false, reason: 'OWNER_ONLY' };
  if (p.isOwner) return { allowed: true, reason: 'OWNER', via: 'OWNER' };
  if (OWNER_ONLY.includes(perm)) return { allowed: false, reason: 'OWNER_ONLY' };
  let reason = 'NOT_GRANTED';
  for (const g of p.grants) {
    if (!g.permissions.includes(perm)) continue;
    if (g.revokedAt) { reason = 'GRANT_REVOKED'; continue; }
    if (g.expiresAt && g.expiresAt <= now) { reason = 'GRANT_EXPIRED'; continue; }
    if (!covers(g.accounts, scope.accountId)) { reason = 'ACCOUNT_OUT_OF_SCOPE'; continue; }
    if (!covers(g.markets, scope.mic)) { reason = 'MARKET_OUT_OF_SCOPE'; continue; }
    if (!covers(g.strategies, scope.strategyId)) { reason = 'STRATEGY_OUT_OF_SCOPE'; continue; }
    if (!covers(g.agents, scope.agentId)) { reason = 'AGENT_OUT_OF_SCOPE'; continue; }
    return { allowed: true, reason: 'GRANTED', via: g.roleKey };
  }
  return { allowed: false, reason };
}
/** Accounts a principal may see for a permission: '*' or explicit ids. */
export function accountScope(p: Principal, perm: Permission, now = new Date()): '*' | string[] {
  if (p.isOwner) return '*';
  const ids = new Set<string>();
  for (const g of p.grants) {
    if (g.revokedAt || (g.expiresAt && g.expiresAt <= now) || !g.permissions.includes(perm)) continue;
    if (g.accounts.includes('*')) return '*';
    g.accounts.forEach((a) => ids.add(a));
  }
  return [...ids];
}
