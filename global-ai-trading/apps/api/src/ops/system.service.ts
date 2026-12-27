import { Injectable } from '@nestjs/common';
import { mkdir, readdir, readFile, stat, statfs, writeFile } from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { RedisBus } from '../core/redis.service.js';
import { openBytes, seal } from '../domain/crypto.js';
import { Notifier } from '../notify/notifier.service.js';
import { OrderQueue } from '../orders/queue.service.js';
import { Quant } from '../strategies/quant.client.js';
import { Settings } from '../settings/settings.service.js';

/** Services that the panel may ask to restart. Each one exits cleanly and its supervisor starts it again. */
export const RESTARTABLE = ['worker', 'worker-live'];
const ARCHIVE = /^[a-z-]+-[0-9TZ-]+\.jsonl\.gz\.enc$/;
const LATE_MS = 90_000;

@Injectable()
export class SystemService {
  private cpu = os.cpus().map((c) => c.times);
  private startedAt = new Date();
  constructor(private db: Db, private bus: RedisBus, private queue: OrderQueue, private quant: Quant, private settings: Settings, private notify: Notifier, private audit: Audit) {}

  async beat(service: string, info: object = {}) {
    const data = { at: new Date(), startedAt: this.startedAt, info: { pid: process.pid, node: process.version, ...info } };
    const r = await this.db.serviceHeartbeat.upsert({ where: { service }, create: { service, ...data }, update: data });
    return r.restartRequestedAt && r.restartRequestedAt > this.startedAt;
  }
  private cpuPct() {
    const now = os.cpus().map((c) => c.times);
    let idle = 0, total = 0;
    now.forEach((t, i) => { const p = this.cpu[i]; idle += t.idle - p.idle; total += Object.values(t).reduce((a, b) => a + b, 0) - Object.values(p).reduce((a, b) => a + b, 0); });
    this.cpu = now;
    return total > 0 ? Math.round((1 - idle / total) * 1000) / 10 : 0;
  }
  private async net() {
    try {
      const l = (await readFile('/proc/net/dev', 'utf8')).split('\n').slice(2).map((x) => x.trim().split(/[:\s]+/)).filter((x) => x[0] && x[0] !== 'lo');
      return { rxBytes: l.reduce((a, x) => a + Number(x[1]), 0), txBytes: l.reduce((a, x) => a + Number(x[9]), 0) };
    } catch { return null; }
  }
  async database() {
    const [size] = await this.db.$queryRaw<{ size: bigint; conns: number; max: string }[]>`SELECT pg_database_size(current_database()) AS size, (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS conns, current_setting('max_connections') AS max`;
    const tables = await this.db.$queryRaw<{ name: string; bytes: bigint; rows: bigint }[]>`SELECT relname AS name, pg_total_relation_size(relid) AS bytes, n_live_tup AS rows FROM pg_stat_user_tables ORDER BY 2 DESC LIMIT 15`;
    const [hit] = await this.db.$queryRaw<{ ratio: number | null; deadlocks: bigint; commits: bigint }[]>`SELECT round(100.0 * blks_hit / nullif(blks_hit + blks_read, 0), 2)::float AS ratio, deadlocks, xact_commit AS commits FROM pg_stat_database WHERE datname = current_database()`;
    const migrations = await this.db.$queryRaw<{ name: string; at: Date | null }[]>`SELECT migration_name AS name, finished_at AS at FROM _prisma_migrations ORDER BY started_at DESC LIMIT 20`;
    return { sizeBytes: Number(size.size), connections: size.conns, maxConnections: Number(size.max), cacheHitPct: hit.ratio, deadlocks: Number(hit.deadlocks), commits: Number(hit.commits), tables: tables.map((t) => ({ name: t.name, bytes: Number(t.bytes), rows: Number(t.rows) })), migrations };
  }
  async redis() {
    try {
      const info = await this.bus.client.info();
      const g = (k: string) => info.match(new RegExp(`^${k}:(.*)$`, 'm'))?.[1]?.trim();
      return { ok: true, version: g('redis_version'), usedBytes: Number(g('used_memory')), clients: Number(g('connected_clients')), persistence: g('aof_enabled') === '1' ? 'AOF' : 'RDB', uptimeSec: Number(g('uptime_in_seconds')) };
    } catch { return { ok: false }; }
  }
  async queues() {
    return Promise.all((['SIMULATION', 'PAPER', 'LIVE'] as const).map(async (env) => {
      try { return { env, ...(await this.queue.get(env).getJobCounts('waiting', 'active', 'failed', 'delayed')), workers: (await this.queue.get(env).getWorkers()).length }; }
      catch { return { env, error: 'REDIS_DOWN' }; }
    }));
  }
  async browserOk() { try { return (await fetch(`${config().BROWSER_URL}/health`, { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; } }

  async collect() {
    const disk = await statfs(config().BACKUP_DIR).catch(() => statfs('/')), mem = os.totalmem();
    const data = { cpuPct: this.cpuPct(), load1: os.loadavg()[0], cores: os.cpus().length, memPct: Math.round((1 - os.freemem() / mem) * 1000) / 10, memTotal: mem, diskPct: Math.round((1 - disk.bavail / disk.blocks) * 1000) / 10, diskTotal: disk.blocks * disk.bsize, net: await this.net(), quant: await this.quant.ok(), browser: await this.browserOk(), redis: await this.bus.ok(), db: await this.db.$queryRaw`SELECT 1`.then(() => true, () => false) };
    await this.db.systemMetric.create({ data: { data: data as any } });
    const lim = await this.settings.get('system.alerts');
    const bad = [data.cpuPct > lim.cpuPct && `CPU ${data.cpuPct}%`, data.memPct > lim.memPct && `RAM ${data.memPct}%`, data.diskPct > lim.diskPct && `Disk ${data.diskPct}%`, !data.quant && 'خدمة التحليل متوقفة', !data.redis && 'Redis متوقف'].filter(Boolean) as string[];
    for (const h of await this.db.serviceHeartbeat.findMany()) if (Date.now() - h.at.getTime() > LATE_MS && Date.now() - h.at.getTime() < 86400_000) bad.push(`خدمة ${h.service} لا تستجيب`);
    // One message an hour for the same set of problems.
    if (bad.length && (await this.bus.hit(`alert:${bad.map((b) => b.replace(/[\d.]+/g, '')).join('|')}`, 3600)) === 1) await this.notify.emit('system.alert', { detail: bad.join('، ') }, { link: '/system' });
    return data;
  }
  async overview() {
    const beats = await this.db.serviceHeartbeat.findMany({ orderBy: { service: 'asc' } });
    const m = await this.db.systemMetric.findMany({ orderBy: { at: 'desc' }, take: 120 });
    return { deployEnv: config().DEPLOY_ENV, services: beats.map((b) => ({ ...b, alive: Date.now() - b.at.getTime() < LATE_MS, restartable: RESTARTABLE.includes(b.service) })), dependencies: { quant: await this.quant.ok(), browser: await this.browserOk(), redis: await this.redis() }, queues: await this.queues(), metrics: m.reverse() };
  }
  async restart(service: string, actor: string, traceId: string) {
    if (!RESTARTABLE.includes(service)) throw new AppError('SERVICE_NOT_CONTROLLABLE', 409);
    const r = await this.db.serviceHeartbeat.updateMany({ where: { service, at: { gt: new Date(Date.now() - LATE_MS) } }, data: { restartRequestedAt: new Date() } });
    if (!r.count) throw new AppError('SERVICE_NOT_RUNNING', 409);
    await this.audit.log({ traceId, actor, action: 'service.restart', target: service });
    return { ok: true };
  }
  /** Applies the retention policy. Orders, executions, the ledger and the audit log are never deleted. */
  /** Old rows leave the database only after an encrypted copy of them is on disk. */
  private async archive(name: string, find: (skip: number) => Promise<object[]>) {
    const rows: string[] = [];
    for (let skip = 0; skip < 200_000; ) { const l = await find(skip); rows.push(...l.map((x) => JSON.stringify(x))); if (l.length < 5000) break; skip += l.length; }
    if (!rows.length) return;
    const dir = join(config().BACKUP_DIR, 'archive'), file = `${name}-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl.gz.enc`;
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await writeFile(join(dir, file), seal(config().masterKey, gzipSync(rows.join('\n')), `archive:${file}`), { mode: 0o600 });
  }
  async archives() {
    const dir = join(config().BACKUP_DIR, 'archive');
    const l = await readdir(dir).catch(() => [] as string[]);
    return (await Promise.all(l.filter((f) => ARCHIVE.test(f)).map(async (f) => { const s = await stat(join(dir, f)); return { name: f, sizeBytes: s.size, at: s.mtime }; }))).sort((a, b) => +b.at - +a.at).slice(0, 500);
  }
  async readArchive(name: string, actor: string, traceId: string) {
    if (!ARCHIVE.test(name)) throw notFound('archive');
    const raw = await readFile(join(config().BACKUP_DIR, 'archive', name), 'utf8').catch(() => { throw notFound('archive'); });
    await this.audit.log({ traceId, actor, action: 'archive.export', target: name });
    return gunzipSync(openBytes(config().masterKey, raw, `archive:${name}`));
  }
  /** The only maintenance the panel can run. There is no way to send a query of one's own. */
  async maintain(task: 'ANALYZE' | 'VACUUM' | 'ARCHIVE', actor: string, traceId: string) {
    const t0 = Date.now();
    const result = task === 'ARCHIVE' ? await this.prune() : (await this.db.$executeRawUnsafe(task === 'VACUUM' ? 'VACUUM (ANALYZE)' : 'ANALYZE'), {});
    await this.audit.log({ traceId, actor, action: 'database.maintain', target: task, data: { ms: Date.now() - t0, ...result } });
    return { ms: Date.now() - t0, result };
  }
  async prune() {
    const p = await this.settings.get('retention.policy'), ago = (d: number) => new Date(Date.now() - d * 86400_000);
    const page = (skip: number) => ({ skip, take: 5000, orderBy: { id: 'asc' as const } }), old = { at: { lt: ago(p.notificationDays) }, readAt: { not: null } };
    await this.archive('logins', (s) => this.db.loginEvent.findMany({ where: { at: { lt: ago(p.loginDays) } }, ...page(s) }));
    await this.archive('job-runs', (s) => this.db.jobRun.findMany({ where: { startedAt: { lt: ago(p.jobRunDays) } }, ...page(s) }));
    await this.archive('notifications', (s) => this.db.notification.findMany({ where: old, ...page(s) }));
    const [a, b, c, d, e] = [await this.db.loginEvent.deleteMany({ where: { at: { lt: ago(p.loginDays) } } }), await this.db.jobRun.deleteMany({ where: { startedAt: { lt: ago(p.jobRunDays) } } }), await this.db.systemMetric.deleteMany({ where: { at: { lt: ago(p.metricDays) } } }), await this.db.notification.deleteMany({ where: old }), await this.db.session.deleteMany({ where: { expiresAt: { lt: ago(30) } } })];
    // Snapshots older than 60 days are thinned to one a day per account; the highest value is kept for the drawdown.
    await this.db.$executeRaw`DELETE FROM "EquitySnapshot" s WHERE s.at < now() - interval '60 days' AND s.id NOT IN (SELECT DISTINCT ON ("accountId", date_trunc('day', at)) id FROM "EquitySnapshot" ORDER BY "accountId", date_trunc('day', at), equity DESC)`;
    return { logins: a.count, jobRuns: b.count, metrics: c.count, notifications: d.count, sessions: e.count };
  }
}
