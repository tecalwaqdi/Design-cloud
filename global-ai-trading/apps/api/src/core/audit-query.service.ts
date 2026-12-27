import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Db } from './prisma.service.js';

export interface AuditFilter { q?: string; action?: string; actor?: string; accountId?: string; traceId?: string; env?: string; from?: Date; to?: Date; before?: string; take?: number }
@Injectable()
export class AuditQuery {
  constructor(private db: Db) {}
  async search(f: AuditFilter, scope: '*' | string[]) {
    const like = (s: string) => ({ contains: s, mode: 'insensitive' as const });
    const where: Prisma.AuditEventWhereInput = {
      seq: f.before ? { lt: BigInt(f.before) } : undefined, action: f.action ? { startsWith: f.action } : undefined, actor: f.actor || undefined, traceId: f.traceId || undefined, env: (f.env as any) || undefined, at: { gte: f.from, lte: f.to },
      AND: [f.accountId ? { accountId: f.accountId } : {}, scope === '*' ? {} : { OR: [{ accountId: { in: scope } }, { accountId: null }] }, f.q ? { OR: [{ action: like(f.q) }, { target: like(f.q) }, { actor: like(f.q) }, { traceId: f.q }] } : {}] };
    const rows = await this.db.auditEvent.findMany({ where, orderBy: { seq: 'desc' }, take: Math.min(f.take ?? 100, 5000) });
    const names = new Map((await this.db.user.findMany({ select: { id: true, name: true } })).map((u) => [u.id, u.name]));
    return rows.map((r) => ({ ...r, seq: r.seq.toString(), actorName: names.get(r.actor) ?? r.actor }));
  }
  async csv(f: AuditFilter, scope: '*' | string[]) {
    const rows = await this.search({ ...f, take: 5000 }, scope);
    const c = (v: unknown) => { const s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''); return `"${(/^[=+@-]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const cols = ['seq', 'at', 'traceId', 'actor', 'actorName', 'action', 'target', 'accountId', 'env', 'data', 'prevHash', 'hash'] as const;
    return '\uFEFF' + [cols.join(','), ...rows.map((r) => cols.map((k) => c((r as any)[k])).join(','))].join('\r\n');
  }
}
