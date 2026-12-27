import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { ADAPTER_ENVS } from './registry.service.js';

export type FactStatus = 'DOCUMENTED' | 'CONFIRMED_FOR_ACCOUNT' | 'UNVERIFIED' | 'UNAVAILABLE';
export interface Fact { key: string; value: string; status: FactStatus; sourceUrl: string; checkedAt: string; accountId?: string; by?: string }
/** The questions every broker entry should answer (section 05). A missing answer is shown as unverified. */
export const FACT_KEYS = ['countries', 'account_eligibility', 'markets', 'integration', 'paper', 'fees', 'data', 'auth', 'automation'];

@Injectable()
export class Directory {
  constructor(private db: Db, private audit: Audit) {}
  async list() {
    const l = await this.db.brokerProfile.findMany({ include: { _count: { select: { connections: { where: { status: { not: 'DELETED' } } } } } }, orderBy: { id: 'asc' } });
    return l.map((b) => ({ ...b, envs: ADAPTER_ENVS[b.adapterKey] ?? [], unanswered: FACT_KEYS.filter((k) => !(b.facts as any[]).some((f) => f.key === k)) }));
  }
  async setFact(id: string, f: Omit<Fact, 'by'>, actor: string, traceId: string) {
    const b = await this.db.brokerProfile.findUnique({ where: { id } });
    if (!b) throw notFound('broker');
    if (f.status === 'CONFIRMED_FOR_ACCOUNT') {
      const a = f.accountId ? await this.db.account.findFirst({ where: { id: f.accountId, connection: { brokerId: id } } }) : null;
      if (!a) throw new AppError('ACCOUNT_REQUIRED', 422);
    } else if (f.status === 'DOCUMENTED' && !/^https:\/\//.test(f.sourceUrl)) throw new AppError('SOURCE_REQUIRED', 422);
    const facts = (b.facts as unknown as Fact[]).filter((x) => !(x.key === f.key && x.accountId === f.accountId));
    const r = await this.db.brokerProfile.update({ where: { id }, data: { facts: [...facts, { ...f, by: actor }] as any } });
    await this.audit.log({ traceId, actor, action: 'broker.fact', target: id, accountId: f.accountId, data: f });
    return r;
  }
  /** A new candidate. Without an adapter in the code it can hold facts and manual accounts, but never sends an order. */
  async add(i: { id: string; name: string; nameAr: string }, actor: string, traceId: string) {
    if (await this.db.brokerProfile.findUnique({ where: { id: i.id } })) throw new AppError('EXISTS', 409);
    const r = await this.db.brokerProfile.create({ data: { ...i, adapterKey: 'PENDING', facts: [] } });
    await this.audit.log({ traceId, actor, action: 'broker.add', target: i.id });
    return r;
  }
  async setEnabled(id: string, enabled: boolean, actor: string, traceId: string) {
    const r = await this.db.brokerProfile.update({ where: { id }, data: { enabled } });
    await this.audit.log({ traceId, actor, action: 'broker.enabled', target: id, data: { enabled } });
    return r;
  }
}
