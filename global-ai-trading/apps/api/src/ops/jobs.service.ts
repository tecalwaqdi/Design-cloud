import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { redactText } from '../domain/redact.js';

/** Without these the platform could lose sight of money or orders, so the panel cannot turn them off. */
export const CORE_JOBS = ['orders.sweep', 'orders.sync', 'risk.monitor', 'accounts.reconcile', 'books.settle', 'system.metrics', 'notifications.send'];
const STALE_MS = 15 * 60_000;

@Injectable()
export class Jobs {
  private handlers = new Map<string, () => Promise<unknown>>();
  private running = new Set<string>();
  constructor(private db: Db, private audit: Audit) {}
  register(key: string, fn: () => Promise<unknown>) { this.handlers.set(key, fn); }

  /** The claim is one conditional update in the database, so two workers can never run the same job together. */
  private async claim(key: string, everySec: number, force: boolean) {
    const now = new Date();
    const r = await this.db.jobDefinition.updateMany({
      where: { key, ...(force ? {} : { enabled: true, OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }] }), AND: [{ OR: [{ lastStatus: null }, { lastStatus: { not: 'RUNNING' } }, { lastRunAt: { lt: new Date(now.getTime() - STALE_MS) } }] }] },
      data: { lastStatus: 'RUNNING', lastRunAt: now, nextRunAt: new Date(now.getTime() + everySec * 1000) } });
    return r.count === 1;
  }
  async execute(key: string, trigger: 'SCHEDULE' | 'MANUAL') {
    const d = await this.db.jobDefinition.findUnique({ where: { key } });
    const fn = this.handlers.get(key);
    if (!d || !fn) throw notFound('job');
    if (!(await this.claim(key, d.everySec, trigger === 'MANUAL'))) return null;
    const t = Date.now();
    let error: string | null = null;
    try { await fn(); } catch (e: any) { error = redactText(String(e?.code ? `${e.code} ${JSON.stringify(e.detail ?? '')}` : (e?.message ?? e))).slice(0, 400); }
    const ms = Date.now() - t, status = error ? 'FAILED' : 'OK';
    await this.db.jobDefinition.update({ where: { key }, data: { lastStatus: status, lastError: error, lastMs: ms } });
    // Jobs that run every few seconds keep only failures in the history.
    if (error || trigger === 'MANUAL' || d.everySec >= 60) await this.db.jobRun.create({ data: { key, trigger, status, error, startedAt: new Date(t), endedAt: new Date(), ms } });
    return { key, status, error, ms };
  }
  async tick() {
    const due = await this.db.jobDefinition.findMany({ where: { enabled: true, OR: [{ nextRunAt: null }, { nextRunAt: { lte: new Date() } }] } });
    for (const d of due) {
      if (!this.handlers.has(d.key) || this.running.has(d.key)) continue;
      this.running.add(d.key);
      this.execute(d.key, 'SCHEDULE').catch((e) => console.error('job', d.key, e?.message)).finally(() => this.running.delete(d.key));
    }
  }
  async idle() { while (this.running.size) await new Promise((r) => setTimeout(r, 50)); }

  list() { return this.db.jobDefinition.findMany({ orderBy: { key: 'asc' } }).then((l) => l.map((j) => ({ ...j, core: CORE_JOBS.includes(j.key) }))); }
  runs(key?: string) { return this.db.jobRun.findMany({ where: { key }, orderBy: { startedAt: 'desc' }, take: 100 }); }
  async update(key: string, i: { enabled?: boolean; everySec?: number }, actor: string, traceId: string) {
    const d = await this.db.jobDefinition.findUnique({ where: { key } });
    if (!d) throw notFound('job');
    if (CORE_JOBS.includes(key) && (i.enabled === false || (i.everySec && i.everySec > 600))) throw new AppError('CORE_JOB', 409);
    const r = await this.db.jobDefinition.update({ where: { key }, data: { ...i, nextRunAt: i.everySec ? new Date(Date.now() + i.everySec * 1000) : undefined } });
    await this.audit.log({ traceId, actor, action: 'job.update', target: key, data: i });
    return r;
  }
  /** The API asks; the worker, which holds the handlers, runs it at its next tick. */
  async requestRun(key: string, actor: string, traceId: string) {
    const r = await this.db.jobDefinition.updateMany({ where: { key, enabled: true }, data: { nextRunAt: new Date() } });
    if (!r.count) throw new AppError('JOB_DISABLED', 409);
    await this.audit.log({ traceId, actor, action: 'job.run_requested', target: key });
    return { ok: true };
  }
}
