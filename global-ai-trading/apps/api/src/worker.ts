import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { TradingEnv } from '@prisma/client';
import { CoreModule } from './core.module.js';
import { config } from './core/config.js';
import { orderWorker, registerJobs } from './ops/runtime.js';
import { BrokerStreams } from './brokers/streams.service.js';
import { Executor } from './orders/executor.service.js';
import { SystemService } from './ops/system.service.js';
import { Seed } from './settings/seed.service.js';
import { Settings } from './settings/settings.service.js';

/** GAT_WORKER_ENVS=SIMULATION,PAPER by default. LIVE needs its own process, started on purpose in production. */
const envs = (process.env.GAT_WORKER_ENVS ?? 'SIMULATION,PAPER').split(',').map((s) => s.trim()) as TradingEnv[];
if (envs.includes('LIVE') && (envs.length > 1 || config().DEPLOY_ENV !== 'production')) throw new Error('A LIVE worker runs alone and only in production');

// Brokers that give each connection an id must see the worker and the API as two connections.
process.env.GAT_PROCESS = 'worker';

async function main() {
  const app = await NestFactory.createApplicationContext(CoreModule, { logger: ['error', 'warn'] });
  app.enableShutdownHooks();
  await app.get(Seed).run();
  const live = envs[0] === 'LIVE', name = live ? 'worker-live' : 'worker';
  const c = (await app.get(Settings).get('worker.concurrency')).orders;
  const workers = envs.map((e) => orderWorker(app, e, c));
  const jobs = registerJobs(app, envs), sys = app.get(SystemService);
  const streams = app.get(BrokerStreams), exec = app.get(Executor);
  if (envs.includes('PAPER')) streams.start((id) => exec.syncAccount(id));
  let stopping = false;
  const stop = async () => { if (stopping) return; stopping = true; clearInterval(tick); await Promise.all(workers.map((w) => w.close())); await Promise.race([jobs.idle(), new Promise((r) => setTimeout(r, 20_000))]); await app.close(); process.exit(0); };
  const beat = async () => { try { if (await sys.beat(name, { envs, streams: streams.status() })) await stop(); } catch { /* the database is away; the watchdog reports it */ } };
  const tick = setInterval(() => { jobs.tick().catch(() => undefined); }, 1000);
  await beat();
  setInterval(beat, 10_000);
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
  console.log(`${name} ready: ${envs.join(', ')}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
