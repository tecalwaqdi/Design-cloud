import { Injectable } from '@nestjs/common';
import { Prisma, TradingEnv } from '@prisma/client';
import { Db, LOCK, Tx } from './prisma.service.js';
import { canonical, sha256 } from '../domain/crypto.js';
import { redact } from '../domain/redact.js';

export interface AuditInput { traceId: string; actor: string; action: string; target?: string | null; accountId?: string | null; env?: TradingEnv | null; data?: unknown }
const body = (e: { at: Date; traceId: string; actor: string; action: string; target: string | null; accountId: string | null; env: string | null; data: unknown }) =>
  canonical({ at: e.at, traceId: e.traceId, actor: e.actor, action: e.action, target: e.target, accountId: e.accountId, env: e.env, data: e.data });

@Injectable()
export class Audit {
  constructor(private db: Db) {}

  /** Append one event to the hash chain. Inside a transaction, call it last: it holds the chain lock until commit. */
  async log(e: AuditInput, tx?: Tx) {
    const write = async (t: Tx) => {
      await t.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK.AUDIT}::bigint)`;
      const last = await t.auditEvent.findFirst({ orderBy: { seq: 'desc' }, select: { hash: true } });
      const prevHash = last?.hash ?? 'GENESIS';
      const row = { at: new Date(), traceId: e.traceId, actor: e.actor, action: e.action, target: e.target ?? null, accountId: e.accountId ?? null, env: e.env ?? null,
        data: JSON.parse(JSON.stringify(redact(e.data ?? {}), (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as Prisma.InputJsonValue };
      return t.auditEvent.create({ data: { ...row, prevHash, hash: sha256(prevHash + body(row)) } });
    };
    return tx ? write(tx) : this.db.$transaction(write);
  }

  async verify(): Promise<{ ok: boolean; count: number; brokenAt?: string; head?: string }> {
    let prev = 'GENESIS', count = 0, cursor = 0n;
    for (;;) {
      const rows = await this.db.auditEvent.findMany({ where: { seq: { gt: cursor } }, orderBy: { seq: 'asc' }, take: 1000 });
      if (!rows.length) return { ok: true, count, head: prev };
      for (const r of rows) {
        if (r.prevHash !== prev || r.hash !== sha256(prev + body(r))) return { ok: false, count, brokenAt: r.seq.toString() };
        prev = r.hash; count++; cursor = r.seq;
      }
    }
  }
}
