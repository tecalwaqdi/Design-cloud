import { Injectable } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { AppError, notFound } from '../core/errors.js';
import { Audit } from '../core/audit.service.js';
import { Db } from '../core/prisma.service.js';
import { Principal } from '../domain/permissions.js';

/** Shows or hides a feature by environment, role and user. No flag is read by the order path, so none can enable trading. */
@Injectable()
export class Features {
  constructor(private db: Db, private audit: Audit) {}
  list() { return this.db.featureFlag.findMany({ orderBy: { key: 'asc' } }); }
  private on(f: { enabled: boolean; envs: string[]; roles: string[]; userIds: string[] }, p: Principal, env?: TradingEnv) {
    return f.enabled && (!env || f.envs.includes(env)) && (p.isOwner || f.roles.includes('*') || f.userIds.includes(p.id) || p.grants.some((g) => !g.revokedAt && f.roles.includes(g.roleKey)));
  }
  async forUser(p: Principal) { return Object.fromEntries((await this.list()).map((f) => [f.key, this.on(f, p)])); }
  async require(key: string, p: Principal, env?: TradingEnv) {
    const f = await this.db.featureFlag.findUnique({ where: { key } });
    if (!f || !this.on(f, p, env)) throw new AppError('FEATURE_OFF', 403, key);
  }
  async update(key: string, i: { envs: TradingEnv[]; roles: string[]; userIds: string[]; enabled: boolean }, actor: string, traceId: string) {
    const before = await this.db.featureFlag.findUnique({ where: { key } });
    if (!before) throw notFound('feature');
    const r = await this.db.featureFlag.update({ where: { key }, data: i });
    await this.audit.log({ traceId, actor, action: 'feature.update', target: key, data: { before, after: r } });
    return r;
  }
}
