import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { AsyncLocalStorage } from 'node:async_hooks';

export type Tx = Prisma.TransactionClient;
/** Advisory lock ids. Acquire in this order: GATE, account row, AUDIT. */
export const LOCK = { GATE: 7001, AUDIT: 7002 } as const;

const POOL = 16, MAX_TX = 6;
const withPool = (url: string) => { const u = new URL(url); if (!u.searchParams.has('connection_limit')) u.searchParams.set('connection_limit', String(POOL)); return u.toString(); };

@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ datasourceUrl: withPool(process.env.DATABASE_URL!), transactionOptions: { maxWait: 10_000, timeout: 20_000 } });
    // A transaction also reads through other connections. If every connection held a transaction, all of them would
    // wait for each other. So only some may run at once, and the rest wait here in order.
    const base = this.$transaction.bind(this) as (...a: any[]) => Promise<any>;
    this.$transaction = (async (...a: any[]) => {
      if (this.inside.getStore()) return base(...a);
      if (this.running >= MAX_TX) await new Promise<void>((ok) => this.line.push(ok)); else this.running++;
      try { return await this.inside.run(true, () => base(...a)); } finally { const next = this.line.shift(); if (next) next(); else this.running--; }
    }) as any;
  }
  private inside = new AsyncLocalStorage<boolean>();
  private running = 0;
  private line: (() => void)[] = [];
  /** A stop never waits behind a burst of orders: spare connections are kept for it. */
  urgent<T>(f: () => Promise<T>): Promise<T> { return this.inside.run(true, f); }
  async onModuleDestroy() { await this.$disconnect(); }

  /**
   * The send gate. A dispatcher takes it shared while it moves an order to SENDING; a halt, a revoked mandate
   * or a disabled account takes it exclusive. Once the exclusive holder returns, nothing queued can still leave.
   */
  gateShared = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${LOCK.GATE}::bigint)`;
  gateExclusive = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK.GATE}::bigint)`;
  lockAccount = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM "Account" WHERE id = ${id} FOR UPDATE`;
}
