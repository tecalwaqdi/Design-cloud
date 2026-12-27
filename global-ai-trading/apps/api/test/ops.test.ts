import { execFile, spawn, ChildProcess } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Audit } from '../src/core/audit.service.js';
import { Halts } from '../src/halt/halt.service.js';
import { OrderQueue } from '../src/orders/queue.service.js';
import { orderWorker } from '../src/ops/runtime.js';
import { TEST_DIR, TEST_ENV } from './constants.js';
import { App, boot, input, instrument, sendNow, simAccount, trace } from './helpers.js';

// These run the built programs, exactly as a server does. Run "pnpm build" first.
const root = resolve(__dirname, '..'), env = { ...process.env, ...TEST_ENV }, HALT = TEST_ENV.HALT_FILE;
const run = (args: string[], extra: Record<string, string> = {}, stdin = '') => new Promise<{ code: number; out: string }>((ok) => { const p = execFile('node', ['dist/cli.js', ...args], { cwd: root, env: { ...env, ...extra } }, (e: any, o, r) => ok({ code: e?.code ?? 0, out: o + r })); p.stdin!.end(stdin); });
const freePort = () => new Promise<number>((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = (s.address() as any).port; s.close(() => ok(p)); }); });
async function watchdog(extra: Record<string, string>) {
  const port = await freePort(), p = spawn('node', ['dist/watchdog.js'], { cwd: root, env: { ...env, PORT: String(await freePort()), WATCHDOG_PORT: String(port), ...extra }, stdio: 'ignore' }), url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) { if (await fetch(`${url}/health`).then(() => true, () => false)) break; await new Promise((r) => setTimeout(r, 100)); }
  kids.push(p); return url;
}
const kids: ChildProcess[] = [];
let a: App;
beforeAll(async () => { if (!existsSync(join(root, 'dist/cli.js'))) throw new Error('build the API first'); a = await boot(); });
afterAll(async () => { kids.forEach((k) => k.kill()); rmSync(HALT, { force: true }); await a.mod.close(); });
const clear = async () => { rmSync(HALT, { force: true }); await a.db.halt.updateMany({ data: { releasedAt: new Date() } }); };

describe('a way in from outside the panel (30)', () => {
  it('the watchdog stops every order with a token, and has no way to release', async () => {
    const url = await watchdog({}), acc = await simAccount(a), i = await instrument(a, 'AAPL'), waiting = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    expect((await fetch(`${url}/halt`, { method: 'POST' })).status).toBe(401);
    expect(existsSync(HALT)).toBe(false);
    expect(await (await fetch(`${url}/halt`, { method: 'POST', headers: { authorization: `Bearer ${TEST_ENV.EMERGENCY_TOKEN}` } })).json()).toMatchObject({ halted: true, file: true, database: true });
    expect(await a.exec.dispatch(waiting.id, 'SIMULATION')).toBe('BLOCKED');
    expect((await fetch(`${url}/release`, { method: 'POST' })).status).toBe(404);
    for (let i2 = 0; i2 < 12; i2++) await fetch(`${url}/halt`, { method: 'POST', headers: { authorization: 'Bearer wrong' } });
    expect((await fetch(`${url}/halt`, { method: 'POST' })).status).toBe(429);
    await clear();
  });
  it('the watchdog still stops trading when the database is gone', async () => {
    const url = await watchdog({ DATABASE_URL: 'postgresql://x:x@127.0.0.1:1/x_test' });
    expect(await (await fetch(`${url}/halt`, { method: 'POST', headers: { authorization: `Bearer ${TEST_ENV.EMERGENCY_TOKEN}` } })).json()).toMatchObject({ halted: true, database: false });
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    // Only the file stands in the way here: the database holds no stop.
    expect(await a.db.halt.count({ where: { releasedAt: null } })).toBe(0);
    expect((await sendNow(a, input(acc.id, i.id))).status).toBe('BLOCKED');
    expect((await fetch(`${url}/health`)).status).toBe(503);
    await clear();
  });
  it('the server command stops, reports, and needs a typed word to clear', async () => {
    expect((await run(['halt', 'test'])).out).toContain('Stopped');
    const s = JSON.parse((await run(['status'])).out);
    expect(s).toMatchObject({ haltFile: true, halts: [{ scope: 'ALL', reason: 'test' }] });
    expect((await run(['halt-file-clear'], {}, 'no\n')).out).toContain('Nothing changed'); expect(existsSync(HALT)).toBe(true);
    await run(['halt-file-clear'], {}, 'CLEAR\n'); expect(existsSync(HALT)).toBe(false);
    expect(await a.db.halt.count({ where: { releasedAt: null } })).toBe(1);
    expect((await run(['halt'], { DATABASE_URL: 'postgresql://x:x@127.0.0.1:1/x_test' })).out).toContain('Stopped');
    expect(existsSync(HALT)).toBe(true); await clear();
  });
  it('the server command proves the audit chain and finds a changed event', async () => {
    expect(await run(['audit-verify'])).toMatchObject({ code: 0 });
    const last = await a.db.auditEvent.findFirstOrThrow({ orderBy: { seq: 'desc' } });
    await a.db.$executeRawUnsafe('ALTER TABLE "AuditEvent" DISABLE TRIGGER USER');
    await a.db.$executeRawUnsafe(`UPDATE "AuditEvent" SET actor='someone' WHERE seq=${last.seq}`);
    expect(await run(['audit-verify'])).toMatchObject({ code: 2 });
    await a.db.$executeRawUnsafe(`UPDATE "AuditEvent" SET actor='${last.actor}' WHERE seq=${last.seq}`);
    await a.db.$executeRawUnsafe('ALTER TABLE "AuditEvent" ENABLE TRIGGER USER');
    expect((await a.get(Audit).verify()).ok).toBe(true);
  });
  it('the owner can be recovered from the server only, and secrets move to a new key', async () => {
    await run(['owner-recover'], {}, 'A-new-passw0rd-here!\n');
    expect((await a.db.user.findFirstOrThrow({ where: { isOwner: true } })).passwordHash).toMatch(/^\$argon2|^scrypt|:/);
    const f = join(TEST_DIR, 'new.key'); rmSync(f, { force: true });
    expect((await run(['rekey', f])).out).toContain('Done');
    expect(Buffer.from(await readFile(f, 'utf8'), 'base64')).toHaveLength(32);
    const file = join(TEST_DIR, 'openapi.json'); await run(['openapi', file]);
    expect(Object.keys(JSON.parse(readFileSync(file, 'utf8')).paths).length).toBeGreaterThan(100);
  });
});

describe('Redis away and back (32)', () => {
  it('keeps the order in the database and sends it exactly once later', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL'), q = new OrderQueue();
    const o = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    (q as any).get = () => ({ add: async () => { throw new Error('ECONNREFUSED'); } });
    expect(await q.push('SIMULATION', o.id)).toBe(false);
    const real = new OrderQueue(), w = orderWorker(a.mod, 'SIMULATION', 4);
    try {
      await a.db.$executeRaw`UPDATE "Order" SET "updatedAt" = now() - interval '1 minute' WHERE id = ${o.id}`;
      // Swept by two workers at once, and pushed again: still one send.
      await Promise.all([a.exec.sweep('SIMULATION', (id) => real.push('SIMULATION', id)), a.exec.sweep('SIMULATION', (id) => real.push('SIMULATION', id))]);
      for (let n = 0; n < 60 && (await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status !== 'FILLED'; n++) await new Promise((r) => setTimeout(r, 100));
      await real.push('SIMULATION', o.id); await new Promise((r) => setTimeout(r, 300));
      expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('FILLED');
      expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(1);
      const lim = await sendNow(a, input(acc.id, i.id, { type: 'LIMIT', limitPrice: '1' }));
      expect(await real.pushCancel('SIMULATION', lim.id, 'u', trace())).toBe(true);
      for (let n = 0; n < 40 && (await a.db.order.findUniqueOrThrow({ where: { id: lim.id } })).status !== 'CANCEL_REQUESTED'; n++) await new Promise((r) => setTimeout(r, 100));
      await a.exec.syncAccount(acc.id);
      expect((await a.db.order.findUniqueOrThrow({ where: { id: lim.id } })).status).toBe('CANCELED');
    } finally { await w.close(); await real.onModuleDestroy(); }
  });
  it('an order caught in the middle of sending becomes unknown, never sent again', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL'), o = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    await a.db.order.update({ where: { id: o.id }, data: { status: 'SENDING', sentAt: new Date(Date.now() - 120_000) } });
    await a.exec.sweep('SIMULATION', async () => { throw new Error('must not queue'); });
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('UNKNOWN');
    expect(await a.exec.dispatch(o.id, 'SIMULATION')).toBe('SKIPPED');
    expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(0);
  });
});

it('holds the total limit under a burst of concurrent orders', async () => {
  const acc = await simAccount(a), i = await instrument(a, 'AAPL');
  const t0 = Date.now(), burst = Promise.all(Array.from({ length: 60 }, () => a.orders.submit(input(acc.id, i.id, { qty: '2' }), a.owner, trace())));
  const all = await burst, ok = all.filter((o) => o.status === 'QUEUED');
  const lim = await a.db.riskLimits.findUniqueOrThrow({ where: { accountId: acc.id } });
  const held = (await a.db.riskReservation.findMany({ where: { accountId: acc.id } })).reduce((s, r) => s + Number(r.amount), 0);
  expect(ok.length).toBeGreaterThan(0); expect(ok.length).toBeLessThanOrEqual(lim.maxOpenOrders);
  expect(held).toBeLessThanOrEqual(Number(lim.maxPositionValue));
  expect(Date.now() - t0).toBeLessThan(20_000);
  await Promise.all(ok.map((o) => a.exec.dispatch(o.id, 'SIMULATION')));
  expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(ok.length);
}, 60_000);
it('a stop does not wait behind a burst of orders', async () => {
  const acc = await simAccount(a), i = await instrument(a, 'AAPL');
  let left = 80; const burst = Promise.all(Array.from({ length: left }, () => a.orders.submit(input(acc.id, i.id, { qty: '1' }), a.owner, trace()).finally(() => { left--; })));
  await new Promise((r) => setTimeout(r, 150));
  await a.get(Halts).activate({ scope: 'ALL', reason: 'burst', cause: 'TEST' }, a.owner.id, trace());
  const stillWaiting = left; await burst;
  expect(stillWaiting).toBeGreaterThan(20);
  expect(await a.db.order.count({ where: { accountId: acc.id, status: 'QUEUED' } })).toBe(0);
  await clear();
}, 60_000);
it('restores a backup from the server, keeps the old database and sends nothing again', async () => {
  const acc = await simAccount(a), i = await instrument(a, 'AAPL'), o = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
  await run(['owner-recover'], {}, 'A-new-passw0rd-here!\n');
  const file = (await run(['backup'])).out.trim().split(/\s/)[0];
  expect((await run(['restore', file], {}, 'A-new-passw0rd-here!\n')).code).toBe(1); // one answer is missing
  expect((await run(['restore', file], {}, 'wrong\nRESTORE\n')).out).toContain('Wrong password');
  await a.db.user.updateMany({ data: { name: 'after the backup' } });
  const r = await run(['restore', file], {}, 'A-new-passw0rd-here!\nRESTORE\n');
  expect(r.out).toContain('Restored. Not sent again: 1');
  const keep = /kept as (\S+)\./.exec(r.out)![1];
  await a.db.$disconnect();
  expect((await a.db.user.findFirstOrThrow()).name).toBe('Owner');
  expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('BLOCKED');
  expect(existsSync(HALT)).toBe(true); expect(await a.db.halt.count({ where: { releasedAt: null } })).toBeGreaterThan(0);
  await a.db.$executeRawUnsafe(`DROP DATABASE "${keep}" WITH (FORCE)`);
}, 90_000);
