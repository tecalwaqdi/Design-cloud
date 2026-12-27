import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { CoreModule } from '../src/core.module.js';
import { Db } from '../src/core/prisma.service.js';
import { Principal } from '../src/domain/permissions.js';
import { Connections } from '../src/brokers/connections.service.js';
import { Orders, OrderInput } from '../src/orders/orders.service.js';
import { OrderQueue } from '../src/orders/queue.service.js';
import { Executor } from '../src/orders/executor.service.js';
import { Seed } from '../src/settings/seed.service.js';

export async function boot() {
  const mod = await Test.createTestingModule({ imports: [CoreModule] }).compile();
  await mod.init();
  await mod.get(Seed).run();
  const db = mod.get(Db);
  // Tests dispatch by hand, so an order can be held in the queue on purpose.
  mod.get(OrderQueue).push = async () => true;
  const owner = await makeOwner(db);
  return { mod, db, owner, get: mod.get.bind(mod) as typeof mod.get, orders: mod.get(Orders), exec: mod.get(Executor) };
}
export type App = Awaited<ReturnType<typeof boot>>;
async function makeOwner(db: Db): Promise<Principal> {
  const u = (await db.user.findFirst({ where: { isOwner: true } })) ?? (await db.user.create({ data: { email: 'owner@example.test', name: 'Owner', passwordHash: 'x', isOwner: true } }));
  return { id: u.id, kind: 'USER', name: u.name, isOwner: true, status: 'ACTIVE', grants: [] };
}
export const simAccount = (a: App, o: Partial<{ name: string; currency: string; cash: Record<string, string>; capital: string; tradingHours: 'ALWAYS' | 'EXCHANGE' }> = {}) =>
  a.get(Connections).createSim({ name: o.name ?? `sim-${randomUUID().slice(0, 6)}`, currency: o.currency ?? 'USD', cash: o.cash ?? { USD: '100000' }, capital: o.capital ?? '100000', tradingHours: o.tradingHours ?? 'ALWAYS', fees: { pct: 0.05, min: 1 } }, a.owner.id, randomUUID());
export const instrument = (a: App, symbol: string, mic = 'XNAS') => a.db.instrument.findFirstOrThrow({ where: { symbol, mic } });
export const input = (accountId: string, instrumentId: string, o: Partial<OrderInput> = {}): OrderInput => ({ accountId, instrumentId, side: 'BUY', type: 'MARKET', tif: 'DAY', qty: '10', requestId: randomUUID(), ...o });
export const trace = () => randomUUID();
export async function sendNow(a: App, i: OrderInput, who = a.owner) {
  const o = await a.orders.submit(i, who, trace());
  if (o.status === 'QUEUED') await a.exec.dispatch(o.id, o.env);
  return a.db.order.findUniqueOrThrow({ where: { id: o.id } });
}
export const faults = (a: App, externalId: string, f: object) => a.db.simAccount.update({ where: { id: externalId }, data: { faults: f } });
