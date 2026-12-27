import { INestApplicationContext } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { Worker } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { Books } from '../accounting/books.service.js';
import { Reconciler } from '../accounting/reconcile.service.js';
import { Agents } from '../ai/agents.service.js';
import { BrowserService } from '../browser/browser.service.js';
import { Db } from '../core/prisma.service.js';
import { Catalog } from '../markets/catalog.service.js';
import { Sender } from '../notify/sender.service.js';
import { Orders } from '../orders/orders.service.js';
import { Executor } from '../orders/executor.service.js';
import { OrderQueue, queueName, redisOpts } from '../orders/queue.service.js';
import { Reports } from '../reports/reports.service.js';
import { RiskMonitor } from '../risk/limits.service.js';
import { StrategyRunner } from '../strategies/runner.service.js';
import { Backups } from './backups.service.js';
import { Jobs } from './jobs.service.js';
import { SystemService } from './system.service.js';

/** Connects every scheduled job with its service. The environments are the ones this process may touch. */
export function registerJobs(app: INestApplicationContext, envs: TradingEnv[]) {
  const g = app.get.bind(app), jobs = g(Jobs), db = g(Db), exec = g(Executor), queue = g(OrderQueue);
  const accounts = () => db.account.findMany({ where: { env: { in: envs }, archivedAt: null, duplicateOfId: null, connection: { status: { notIn: ['DISABLED', 'DELETED', 'AUTH_EXPIRED'] }, method: { notIn: ['MANUAL', 'BROWSER'] } } } });
  /** One broker that fails must not hold back another account. */
  const each = async <T>(l: T[], fn: (x: T) => Promise<unknown>) => { const r = await Promise.allSettled(l.map(fn)); const bad = r.filter((x) => x.status === 'rejected') as PromiseRejectedResult[]; if (bad.length) throw new Error(`${bad.length} of ${l.length} failed: ${bad[0].reason?.code ?? bad[0].reason?.message}`); };
  jobs.register('orders.sweep', () => each(envs, (e) => exec.sweep(e, (id) => queue.push(e, id))));
  jobs.register('orders.sync', async () => {
    const busy = new Set((await db.order.findMany({ where: { env: { in: envs }, status: { in: ['ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'] } }, select: { accountId: true }, distinct: ['accountId'] })).map((o) => o.accountId));
    await each((await accounts()).filter((a) => busy.has(a.id)), (a) => exec.syncAccount(a.id));
  });
  jobs.register('strategies.run', () => each(envs, (e) => g(StrategyRunner).runAll(e)));
  jobs.register('market.quotes', () => g(Catalog).tick());
  jobs.register('news.fetch', () => g(Catalog).fetchFeeds());
  jobs.register('risk.monitor', () => g(RiskMonitor).run());
  jobs.register('books.settle', async () => { await g(Books).settle(); await g(Catalog).applyDueActions(); });
  jobs.register('accounts.reconcile', async () => each(await accounts(), (a) => g(Reconciler).run(a.id, 'schedule', randomUUID())));
  jobs.register('agents.run', () => g(Agents).runDue());
  jobs.register('notifications.send', () => g(Sender).run());
  jobs.register('reports.schedule', () => g(Reports).runSchedules());
  jobs.register('system.metrics', () => g(SystemService).collect());
  jobs.register('browser.expire', () => g(BrowserService).expire());
  jobs.register('backup.daily', () => g(Backups).create('SCHEDULE', 'svc:scheduler', randomUUID()));
  jobs.register('retention.prune', () => g(SystemService).prune());
  return jobs;
}
/** Exactly one environment per worker. The executor refuses an order whose environment differs from the worker's. */
export function orderWorker(app: INestApplicationContext, env: TradingEnv, concurrency: number) {
  const exec = app.get(Executor), orders = app.get(Orders);
  const w = new Worker(queueName(env), async (j) => (j.name === 'cancel' ? (await orders.cancel(j.data.orderId, j.data.actor, j.data.traceId, { allowProtective: true })).status : exec.dispatch(j.data.orderId, env)), { connection: { ...redisOpts(), maxRetriesPerRequest: null }, concurrency, maxStalledCount: 0 });
  w.on('error', (e) => console.error(`queue ${env}:`, e.message));
  w.on('failed', (j, e) => console.error(`order ${j?.name} failed`, j?.data?.orderId, e.message));
  return w;
}
