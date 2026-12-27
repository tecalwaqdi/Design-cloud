import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { config } from '../core/config.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Notifier } from '../notify/notifier.service.js';

export const BROWSER_ACTIONS = ['READ', 'DRAFT'] as const;
const LIVE = ['RUNNING', 'NEEDS_OWNER', 'OWNER_CONTROL'];

/** Talks to the isolated browser service. The browser never receives a password from this platform. */
@Injectable()
export class BrowserService {
  constructor(private db: Db, private audit: Audit, private notify: Notifier) {}
  private async call(method: string, path: string, body?: unknown): Promise<any> {
    let r: Response;
    try { r = await fetch(config().BROWSER_URL + path, { method, headers: { 'content-type': 'application/json', 'x-internal-token': config().INTERNAL_TOKEN }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(45_000) }); }
    catch { throw new AppError('BROWSER_SERVICE_DOWN', 503); }
    if (r.headers.get('content-type')?.startsWith('image/')) return Buffer.from(await r.arrayBuffer());
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) throw new AppError(j.code ?? 'BROWSER_FAILED', r.status, j.detail);
    return j;
  }
  policies(ids: '*' | string[]) { return this.db.browserPolicy.findMany({ where: ids === '*' ? {} : { accountId: { in: ids } } }); }
  async setPolicy(i: { accountId: string; allowedDomains: string[]; allowedActions: string[]; maxMinutes: number; startUrl: string; fingerprint: object; sensitiveSelectors: string[] }, actor: string, traceId: string) {
    const u = new URL(i.startUrl);
    const local = config().DEPLOY_ENV !== 'production' && u.hostname === '127.0.0.1';
    if ((u.protocol !== 'https:' && !local) || !i.allowedDomains.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))) throw new AppError('START_URL_OUTSIDE_POLICY', 422);
    if (i.allowedDomains.some((d) => !/^[a-z0-9.-]+$/i.test(d) || (!local && !d.includes('.')))) throw new AppError('BAD_DOMAIN', 422);
    const a = await this.db.account.findUnique({ where: { id: i.accountId } });
    if (!a) throw notFound('account');
    const data = { ...i, fingerprint: i.fingerprint as any, submitVerified: false };
    const r = await this.db.browserPolicy.upsert({ where: { accountId: i.accountId }, create: data, update: data });
    await this.audit.log({ traceId, actor, action: 'browser.policy', target: r.id, accountId: i.accountId, env: a.env, data: i });
    return r;
  }
  sessions(ids: '*' | string[]) { return this.db.browserSession.findMany({ where: ids === '*' ? {} : { accountId: { in: ids } }, orderBy: { startedAt: 'desc' }, take: 50 }); }
  async get(id: string) { const s = await this.db.browserSession.findUnique({ where: { id } }); if (!s) throw notFound('session'); return s; }

  async start(accountId: string, actor: string, traceId: string) {
    const p = await this.db.browserPolicy.findUnique({ where: { accountId } });
    if (!p) throw new AppError('BROWSER_POLICY_REQUIRED', 409);
    if (await this.db.browserSession.count({ where: { accountId, status: { in: LIVE } } })) throw new AppError('BROWSER_SESSION_EXISTS', 409);
    const s = await this.db.browserSession.create({ data: { policyId: p.id, accountId, status: 'RUNNING', startedBy: actor, expiresAt: new Date(Date.now() + p.maxMinutes * 60_000) } });
    await this.audit.log({ traceId, actor, action: 'browser.start', target: s.id, accountId });
    try { return await this.apply(s.id, await this.call('POST', '/sessions', { id: s.id, startUrl: p.startUrl, allowedDomains: p.allowedDomains, allowedActions: p.allowedActions, fingerprint: p.fingerprint, sensitiveSelectors: p.sensitiveSelectors, expiresAt: s.expiresAt })); }
    catch (e: any) { await this.db.browserSession.update({ where: { id: s.id }, data: { status: 'FAILED', reason: e?.code, endedAt: new Date() } }); throw e; }
  }
  /** Stores the state the browser reports, and calls the owner when it stopped for a code, a CAPTCHA or a changed page. */
  private async apply(id: string, r: any) {
    const before = await this.get(id);
    if (r.state && r.state !== before.status) {
      await this.db.browserSession.update({ where: { id }, data: { status: r.state, reason: r.reason ?? null } });
      if (r.state === 'NEEDS_OWNER') { const a = await this.db.account.findUnique({ where: { id: before.accountId } }); await this.notify.emit('browser.needs_owner', { reason: r.reason, account: a?.name }, { accountId: before.accountId, link: `/browser?id=${id}` }); }
    }
    return { ...(await this.get(id)), ...r };
  }
  async act(id: string, a: { action: 'READ' | 'DRAFT' | 'SUBMIT'; draft?: Record<string, string> }, actor: string, traceId: string) {
    const s = await this.get(id);
    await this.audit.log({ traceId, actor, action: `browser.${a.action.toLowerCase()}`, target: id, accountId: s.accountId });
    // There is no verified, documented way to submit through a web page, so the request ends here with its reason.
    if (a.action === 'SUBMIT') throw new AppError('BROWSER_SUBMIT_NOT_VERIFIED', 403, 'لا توجد صلاحية تنفيذ موثقة وقابلة للتحقق عبر المتصفح. راجع المسودة ونفّذها بنفسك لدى الوسيط.');
    const p = await this.db.browserPolicy.findUniqueOrThrow({ where: { accountId: s.accountId } });
    if (!p.allowedActions.includes(a.action)) throw new AppError('BROWSER_ACTION_DENIED', 403);
    return this.apply(id, await this.call('POST', `/sessions/${id}/act`, a));
  }
  async takeover(id: string, on: boolean, actor: string, traceId: string) {
    const s = await this.get(id);
    await this.audit.log({ traceId, actor, action: on ? 'browser.takeover' : 'browser.handback', target: id, accountId: s.accountId });
    return this.apply(id, await this.call('POST', `/sessions/${id}/${on ? 'takeover' : 'handback'}`));
  }
  /** Owner input during takeover. It is passed on and neither stored nor logged, because it can be a one-time code. */
  async input(id: string, e: object) { return this.apply(id, await this.call('POST', `/sessions/${id}/input`, e)); }
  async screenshot(id: string, unmasked: boolean): Promise<Buffer> { return this.call('GET', `/sessions/${id}/screenshot${unmasked ? '?owner=1' : ''}`); }
  async stop(id: string, reason: string, actor: string, traceId: string) {
    const s = await this.get(id);
    let closed = true;
    await this.call('DELETE', `/sessions/${id}`).catch((e) => { closed = e?.code !== 'BROWSER_SERVICE_DOWN'; });
    const r = await this.db.browserSession.update({ where: { id }, data: { status: 'STOPPED', reason, endedAt: new Date() } });
    await this.audit.log({ traceId, actor, action: 'browser.stop', target: id, accountId: s.accountId, data: { reason, confirmed: closed } });
    return { ...r, confirmed: closed };
  }
  async expire() {
    const l = await this.db.browserSession.findMany({ where: { status: { in: LIVE }, expiresAt: { lte: new Date() } } });
    for (const s of l) { await this.call('DELETE', `/sessions/${s.id}`).catch(() => undefined); await this.db.browserSession.update({ where: { id: s.id }, data: { status: 'EXPIRED', endedAt: new Date() } }); }
    return l.length;
  }
}
