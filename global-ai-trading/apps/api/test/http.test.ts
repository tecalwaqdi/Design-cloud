import 'reflect-metadata';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Reflector } from '@nestjs/core';
import { createHmac, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createApp, openapi } from '../src/app.js';
import { Db } from '../src/core/prisma.service.js';
import { RedisBus } from '../src/core/redis.service.js';
import { AUTHED, PERM, PUBLIC } from '../src/http/decorators.js';
import { LiveGateway } from '../src/http/live.gateway.js';
import { Executor } from '../src/orders/executor.service.js';
import { OrderQueue } from '../src/orders/queue.service.js';
import { Seed } from '../src/settings/seed.service.js';
import { TEST_ENV } from './constants.js';

let app: NestExpressApplication, base: string, db: Db;
const ORIGIN = TEST_ENV.APP_ORIGIN;
class User {
  cookie = '';
  async req(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await fetch(base + path, { method, headers: { origin: ORIGIN, 'x-gat-csrf': '1', 'content-type': 'application/json', cookie: this.cookie, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    const c = r.headers.getSetCookie().find((x) => x.startsWith('gat_session=')); if (c) this.cookie = c.split(';')[0];
    const t = await r.text(); let j: any = t; try { j = JSON.parse(t); } catch { /* file */ }
    return { status: r.status, body: j, headers: r.headers };
  }
  get = (p: string) => this.req('GET', p);
  post = (p: string, b: unknown = {}) => this.req('POST', p, b);
}
const owner = new User(), PW = 'Correct-horse-9!';
let sim: any, aapl: any;
const old = (u: string) => db.session.updateMany({ where: { user: { email: u } }, data: { stepUpAt: new Date(Date.now() - 3600_000) } });
async function person(role: string, accounts: string[]) {
  const roles = (await owner.get('/api/roles')).body.roles, r = roles.find((x: any) => x.key === role), email = `${randomUUID().slice(0, 8)}@example.test`;
  const inv = await owner.post('/api/invites', { email, roleId: r.id, hours: 1 });
  const u = new User(), token = inv.body.path.split('#')[1];
  expect((await u.post('/api/auth/invite/accept', { token, name: role, password: PW })).status).toBe(201);
  expect((await new User().post('/api/auth/invite/accept', { token, name: 'x', password: PW })).status).toBe(410);
  const me = (await u.get('/api/me')).body;
  if (accounts.length) expect((await owner.post(`/api/users/${me.id}/grants`, { roleId: r.id, accounts, markets: ['*'], strategies: ['*'], agents: ['*'] })).status).toBe(201);
  return { u, id: me.id, email };
}
const order = (o: any = {}) => ({ accountId: sim.id, instrumentId: aapl.id, side: 'BUY', type: 'MARKET', tif: 'DAY', qty: '1', requestId: randomUUID(), ...o });

beforeAll(async () => {
  app = await createApp(true);
  await app.get(Seed).run();
  await app.listen(0, '127.0.0.1');
  app.get(LiveGateway).attach(app.getHttpServer());
  base = await app.getUrl(); db = app.get(Db);
  const ex = app.get(Executor);
  app.get(OrderQueue).push = async (env, id) => { await ex.dispatch(id, env); return true; };
});
afterAll(async () => { await app.close(); });

describe('access', () => {
  it('every route declares who may use it', () => {
    const ref = app.get(Reflector), open: string[] = [], pub: string[] = [];
    const mods = [...(app as any).container.getModules().values()];
    for (const m of mods) for (const w of m.controllers.values()) {
      const proto = w.metatype.prototype;
      for (const k of Object.getOwnPropertyNames(proto)) {
        const h = proto[k]; if (k === 'constructor' || typeof h !== 'function' || !Reflect.hasMetadata('path', h)) continue;
        const has = (x: string) => ref.get(x, h) !== undefined;
        if (!has(PERM) && !has(AUTHED) && !has(PUBLIC)) open.push(`${w.name}.${k}`);
        if (has(PUBLIC)) pub.push(`${w.name}.${k}`);
      }
    }
    expect(open).toEqual([]);
    expect(pub.sort()).toEqual(['AuthController.accept', 'AuthController.login', 'AuthController.pkLogin', 'AuthController.pkOptions', 'AuthController.setup', 'AuthController.state', 'SystemController.health']);
  });
  it('creates one owner with the setup token, then never again', async () => {
    const b = { email: 'owner@example.test', name: 'المالك', password: PW };
    expect((await owner.post('/api/auth/setup', { ...b, token: 'wrong' })).status).toBe(403);
    expect((await owner.post('/api/auth/setup', { ...b, token: 'test-setup', password: 'short' })).body.code).toBe('WEAK_PASSWORD');
    const r = await owner.post('/api/auth/setup', { ...b, token: 'test-setup' });
    expect(r.status).toBe(201);
    expect(r.headers.getSetCookie()[0]).toMatch(/HttpOnly.*SameSite=Strict/i);
    expect((await new User().post('/api/auth/setup', { ...b, email: 'b@example.test', token: 'test-setup' })).body.code).toBe('ALREADY_SET_UP');
    expect((await owner.get('/api/me')).body).toMatchObject({ isOwner: true, email: 'owner@example.test' });
  });
  it('refuses strangers, other origins and requests without the CSRF header', async () => {
    expect((await new User().get('/api/accounts')).status).toBe(401);
    expect((await owner.req('POST', '/api/halts', { scope: 'ALL' }, { origin: 'https://evil.example' })).body.code).toBe('CSRF');
    expect((await owner.req('POST', '/api/halts', { scope: 'ALL' }, { 'x-gat-csrf': '' })).body.code).toBe('CSRF');
  });
  it('does the whole virtual path over HTTP: account, preview, buy, sell, report', async () => {
    sim = (await owner.post('/api/accounts/simulation', { name: 'تجريبي', currency: 'USD', cash: { USD: '50000' }, capital: '50000', tradingHours: 'ALWAYS', fees: { pct: 0.1, min: 1 } })).body;
    aapl = (await owner.get('/api/instruments?q=AAPL')).body[0];
    const pv = await owner.post('/api/orders/preview', order({ qty: '5' }));
    expect(pv.body).toMatchObject({ ok: true, env: 'SIMULATION' });
    expect(Number(pv.body.estimate.fee)).toBeGreaterThan(0);
    const buy = await owner.post('/api/orders', order({ qty: '5' }));
    expect((await owner.get(`/api/orders/${buy.body.id}`)).body).toMatchObject({ status: 'FILLED', filledQty: '5' });
    const sell = await owner.post('/api/orders', order({ qty: '5', side: 'SELL' }));
    expect((await owner.get(`/api/orders/${sell.body.id}`)).body.status).toBe('FILLED');
    const v = (await owner.get(`/api/accounts/${sim.id}/valuation`)).body;
    expect(v.positions).toEqual([]);
    expect(Number(v.netResultBase)).toBeLessThan(0);
    expect((await owner.get('/api/dashboard')).body.envs.SIMULATION.accounts).toBe(1);
    const rep = await owner.post('/api/reports', { period: 'CUSTOM', from: new Date(Date.now() - 3600_000), to: new Date(Date.now() + 1000) });
    expect(rep.body.data.results[0].total.trades).toBe(2);
    expect((await owner.get(`/api/reports/${rep.body.id}/file?format=XLSX`)).headers.get('content-type')).toContain('spreadsheet');
  });
  it('a viewer sees only granted accounts and cannot trade or raise rights', async () => {
    const other = (await owner.post('/api/accounts/simulation', { name: 'آخر', currency: 'SAR', cash: { SAR: '1000' }, capital: '1000', tradingHours: 'ALWAYS', fees: {} })).body;
    const none = await person('VIEWER', []);
    expect((await none.u.get('/api/accounts')).body).toEqual([]); // a new person has no account at all
    const { u, id } = await person('VIEWER', [sim.id]);
    expect((await u.get('/api/accounts')).body.map((x: any) => x.id)).toEqual([sim.id]);
    expect((await u.get(`/api/accounts/${other.id}/valuation`)).status).toBe(403);
    expect((await u.post('/api/orders', order())).status).toBe(403);
    expect((await u.post('/api/halts', { scope: 'ALL' })).status).toBe(403);
    expect((await u.get('/api/secrets')).status).toBe(403);
    expect((await u.get('/api/audit')).status).toBe(403);
    const admin = (await owner.get('/api/roles')).body.roles.find((r: any) => r.key === 'ADMIN');
    expect((await u.post(`/api/users/${id}/grants`, { roleId: admin.id, accounts: ['*'], markets: ['*'], strategies: ['*'], agents: ['*'] })).status).toBe(403);
    expect((await owner.post('/api/roles', { name: 'x', permissions: ['live:enable'] })).body.code).toBe('PERMISSION_NOT_GRANTABLE');
    // Taking the right away works on the very next request.
    const g = (await owner.get('/api/users')).body.find((x: any) => x.id === id).grants;
    for (const x of g) await owner.req('DELETE', `/api/grants/${x.id}`);
    expect((await u.get('/api/accounts')).status).toBe(403);
  });
  it('an analyst can only prepare: the order waits for approval', async () => {
    const { u } = await person('ANALYST', [sim.id]);
    const o = await u.post('/api/orders', order());
    expect(o.body.status).toBe('PENDING_APPROVAL');
    expect((await u.post(`/api/orders/${o.body.id}/approve`)).status).toBe(403);
    expect((await owner.post(`/api/orders/${o.body.id}/approve`)).status).toBe(201);
    expect((await owner.get(`/api/orders/${o.body.id}`)).body.status).toBe('FILLED');
  });
  it('a read-only account cannot trade through any route', async () => {
    await owner.post(`/api/accounts/${sim.id}/read-only`);
    const o = await owner.post('/api/orders', order());
    expect(o.body).toMatchObject({ status: 'BLOCKED', statusReason: 'ACCOUNT_READ_ONLY' });
    const d = await db.order.create({ data: { clientOrderId: randomUUID(), accountId: sim.id, env: 'SIMULATION', instrumentId: aapl.id, side: 'BUY', type: 'MARKET', tif: 'DAY', qty: 1, origin: 'MANUAL', createdBy: 'x', traceId: 'x', status: 'QUEUED' } });
    expect(await app.get(Executor).dispatch(d.id, 'SIMULATION')).toBe('BLOCKED');
    expect((await owner.post(`/api/accounts/${sim.id}/enable-live`, { confirm: 'تجريبي' })).body.code).toBe('NOT_READY');
    await owner.post(`/api/accounts/${sim.id}/enable-trading`, { capital: '50000' });
  });
  it('sensitive actions need a fresh sign-in, but the stop never does', async () => {
    await old('owner@example.test');
    expect((await owner.post('/api/secrets', { name: 'k', kind: 'AI', values: { apiKey: 'sk-live-abcdefghijklmnop' } })).body.code).toBe('STEP_UP_REQUIRED');
    const h = await owner.post('/api/halts', { scope: 'ALL', reason: 'تدريب' });
    expect(h.status).toBe(201);
    expect((await owner.post('/api/orders', order())).body.statusReason).toBe('HALTED');
    expect((await owner.post(`/api/halts/${h.body.id}/release`)).body.code).toBe('STEP_UP_REQUIRED');
    expect((await owner.post('/api/auth/step-up', { password: 'no' })).status).toBe(401);
    expect((await owner.post('/api/auth/step-up', { password: PW })).status).toBe(201);
    expect((await owner.post(`/api/halts/${h.body.id}/release`)).body.code).toBe('RECONCILE_FIRST');
    for (const a of (await owner.get('/api/accounts')).body) await owner.post(`/api/accounts/${a.id}/reconcile`);
    expect((await owner.post(`/api/halts/${h.body.id}/release`)).status).toBe(201);
  });
  it('a saved key is never shown again, and trading keys that can withdraw are refused', async () => {
    const v = 'sk-live-abcdefghijklmnop', s = await owner.post('/api/secrets', { name: 'k', kind: 'AI', values: { apiKey: v } });
    expect(JSON.stringify(s.body)).not.toContain(v);
    expect(JSON.stringify((await owner.get('/api/secrets')).body)).not.toContain(v);
    expect(JSON.stringify((await owner.get('/api/audit?take=500')).body)).not.toContain(v);
    expect((await db.secret.findFirstOrThrow({ where: { id: s.body.id } })).ciphertext).not.toContain('sk-live');
    expect((await owner.post('/api/secrets', { name: 't', kind: 'BROKER_TRADE', env: 'PAPER', values: { keyId: 'a', secretKey: 'b' }, canTransfer: true })).body.code).toBe('SECRET_ALLOWS_TRANSFER');
    await owner.req('DELETE', `/api/secrets/${s.body.id}`);
    expect((await db.secret.findFirstOrThrow({ where: { id: s.body.id } })).ciphertext).toBe('');
  });
  it('protects the last owner', async () => {
    const id = (await owner.get('/api/me')).body.id;
    expect((await owner.req('DELETE', `/api/users/${id}`)).body.code).toBe('NOT_YOURSELF');
    const ad = await person('ADMIN', ['*']);
    expect((await ad.u.req('PATCH', `/api/users/${id}/status`, { status: 'LOCKED' })).body.code).toBe('OWNER_PROTECTED');
    expect((await ad.u.req('DELETE', `/api/users/${id}`)).body.code).toBe('OWNER_PROTECTED');
    // An admin cannot invite someone into a role with rights that the admin lacks.
    const op = (await owner.get('/api/roles')).body.roles.find((r: any) => r.key === 'OPERATOR');
    expect((await ad.u.post('/api/invites', { email: 'z@example.test', roleId: op.id, hours: 1 })).body.code).toBe('ESCALATION');
  });
  it('locks out password guessing and accepts a second factor once', async () => {
    const { u, email } = await person('VIEWER', []);
    const b = await u.post('/api/me/totp/begin');
    const totp = (off = 0) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; const bits = [...b.body.secret].map((c: string) => A.indexOf(c).toString(2).padStart(5, '0')).join(''); const key = Buffer.from(bits.match(/.{8}/g)!.map((x: string) => parseInt(x, 2))); const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + off)); const h = createHmac('sha1', key).update(m).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); };
    const en = await u.post('/api/me/totp/enable', { code: totp() });
    expect(en.body.recoveryCodes).toHaveLength(10);
    const l = new User();
    expect((await l.post('/api/auth/login', { email, password: PW })).body.code).toBe('TOTP_REQUIRED');
    expect((await l.post('/api/auth/login', { email, password: PW, code: totp() })).status).toBe(401); // a used code cannot be used again
    expect((await l.post('/api/auth/login', { email, password: PW, code: en.body.recoveryCodes[0] })).status).toBe(201);
    expect((await new User().post('/api/auth/login', { email, password: PW, code: en.body.recoveryCodes[0] })).status).toBe(401);
    await app.get(RedisBus).client.flushdb();
    let last: any;
    for (let i = 0; i < 6; i++) last = await new User().post('/api/auth/login', { email, password: 'wrong' });
    expect(last.body.code).toBe('ACCOUNT_LOCKED');
    for (let i = 0; i < 8; i++) last = await new User().post('/api/auth/login', { email: 'nobody@example.test', password: 'x' });
    expect(last.status).toBe(429);
    await app.get(RedisBus).client.flushdb();
  });
  it('the live channel needs a session and hides other accounts', async () => {
    const { u } = await person('VIEWER', [sim.id]);
    const open = (cookie: string, origin = ORIGIN) => new Promise<{ ws?: WebSocket; msgs: any[] }>((ok) => { const ws = new WebSocket(base.replace('http', 'ws') + '/ws', { headers: { cookie, origin } }), msgs: any[] = []; ws.on('message', (m) => { msgs.push(JSON.parse(String(m))); if (msgs.length === 1) ok({ ws, msgs }); }); ws.on('error', () => ok({ msgs })); });
    expect((await open('')).ws).toBeUndefined();
    expect((await open(u.cookie, 'https://evil.example')).ws).toBeUndefined();
    const c = await open(u.cookie);
    app.get(RedisBus).publish({ type: 'order', accountId: 'someone-else' });
    app.get(RedisBus).publish({ type: 'order', accountId: sim.id });
    await new Promise((r) => setTimeout(r, 200));
    expect(c.msgs.filter((m) => m.type === 'order').map((m) => m.accountId)).toEqual([sim.id]);
    c.ws!.close();
  });
  it('a security lock stops sending, mandates and every other session', async () => {
    const { u } = await person('VIEWER', [sim.id]);
    const r = await owner.post('/api/security/lock', { reason: 'اختبار' });
    expect(r.body.sessionsRevoked).toBeGreaterThan(0);
    expect((await u.get('/api/me')).status).toBe(401);
    expect((await owner.get('/api/halts')).body.state.full).toBe(true);
    expect((await owner.get('/api/audit/verify')).body.ok).toBe(true);
  });
  it('answers bad input cleanly and describes itself', async () => {
    expect((await owner.post('/api/orders/preview', { qty: -1 })).status).toBe(422);
    expect((await owner.get('/api/orders/none')).body).toMatchObject({ code: 'NOT_FOUND' });
    expect((await owner.get('/api/nothing')).status).toBe(404);
    for (const p of ['brokers', 'connections', 'exchanges', `quotes?ids=${aapl.id}`, `instruments/${aapl.id}/bars?tf=1h`, 'data-sources', 'fx', 'news', 'corporate-actions', 'watchlists', 'price-alerts', 'strategies', 'backtests', 'signals', 'ai/providers', 'ai/usage', 'agents', 'settings', 'features', 'onboarding', 'notifications', 'notification-channels', 'notification-templates', 'system', 'system/database', 'jobs', 'backups', 'reports', 'report-schedules', 'browser', 'modes', 'mandates', 'portfolios', 'users', 'invites', 'roles', 'security/logins', 'me/sessions', 'me/devices', 'me/logins', 'me/access', `accounts/${sim.id}/limits`, `accounts/${sim.id}/equity`, `accounts/${sim.id}/ledger`, `accounts/${sim.id}/reconciliations`, `accounts/${sim.id}/readiness`, 'settings/system.alerts/history', 'orders?q=AAPL', 'orders/export', 'audit/export']) {
      const r = await owner.get(`/api/${p}`); expect(r.status, `${p} ${JSON.stringify(r.body).slice(0, 200)}`).toBe(200);
    }
    expect(Object.keys(openapi(app).paths).length).toBeGreaterThan(100);
  });
});
