import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

export type Tx = Prisma.TransactionClient;
/** Advisory lock ids. Acquire in this order: GATE, account row, AUDIT. */
export const LOCK = { GATE: 7001, AUDIT: 7002 } as const;

@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ transactionOptions: { maxWait: 10_000, timeout: 20_000 } });
  }
  async onModuleDestroy() { await this.$disconnect(); }

  /**
   * The send gate. A dispatcher takes it shared while it moves an order to SENDING; a halt, a revoked mandate
   * or a disabled account takes it exclusive. Once the exclusive holder returns, nothing queued can still leave.
   */
  gateShared = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock_shared(${LOCK.GATE}::bigint)`;
  gateExclusive = (tx: Tx) => tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK.GATE}::bigint)`;
  lockAccount = (tx: Tx, id: string) => tx.$queryRaw`SELECT id FROM "Account" WHERE id = ${id} FOR UPDATE`;
}
