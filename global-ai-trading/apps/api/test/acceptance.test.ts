import { WebSocketServer } from 'ws';
import { BrokerStreams } from '../src/brokers/streams.service.js';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Books } from '../src/accounting/books.service.js';
import { Reconciler } from '../src/accounting/reconcile.service.js';
import { Connections } from '../src/brokers/connections.service.js';
import { Brokers } from '../src/brokers/registry.service.js';
import { Vault } from '../src/core/vault.service.js';
import { D } from '../src/domain/decimal.js';
import { session } from '../src/domain/calendar.js';
import { toCal } from '../src/markets/market-data.service.js';
import { OrderQueue } from '../src/orders/queue.service.js';
import { Orders } from '../src/orders/orders.service.js';
import { ModesService } from '../src/risk/limits.service.js';
import { FakeAlpaca } from './fakes.js';
import { App, boot, faults, input, instrument, sendNow, simAccount, trace } from './helpers.js';

let a: App; const realFetch = globalThis.fetch, fake = new FakeAlpaca();
beforeAll(async () => {
  a = await boot();
  globalThis.fetch = (async (u: any, i: any) => { const url = String(u); if (!url.includes('alpaca.markets')) return realFetch(u, i); const r = await fake.fetch(url, i); return new Response(r.status === 204 ? null : await r.text(), { status: r.status }); }) as typeof fetch;
});
afterEach(() => { fake.mode = ''; });
afterAll(async () => { globalThis.fetch = realFetch; await a.mod.close(); });

describe('world markets (31)', () => {
  it('runs two accounts in two currencies and never mixes one symbol on two exchanges', async () => {
    const us = await simAccount(a), uk = await simAccount(a, { currency: 'GBP', cash: { GBP: '50000' }, capital: '50000' });
    const [x, y] = [await instrument(a, 'ABC', 'XNAS'), await instrument(a, 'ABC', 'XLON')];
    expect([x.currency, y.currency]).toEqual(['USD', 'GBP']);
    expect([(await sendNow(a, input(us.id, x.id))).status, (await sendNow(a, input(uk.id, y.id))).status]).toEqual(['FILLED', 'FILLED']);
    const [p, q] = [await a.db.position.findMany({ where: { accountId: us.id } }), await a.db.position.findMany({ where: { accountId: uk.id } })];
    expect([p.map((r) => r.instrumentId), q.map((r) => r.instrumentId)]).toEqual([[x.id], [y.id]]);
    // The first account holds no pounds, so it cannot buy the London listing, and nothing is converted by itself.
    const no = await sendNow(a, input(us.id, y.id));
    expect(no.status).toBe('BLOCKED');
    expect(await a.db.cashBalance.count({ where: { accountId: us.id } })).toBe(1);
  });
  it('one exchange can rest while another trades, and a clock change moves only its own hours', async () => {
    const [us, uk, sa] = await Promise.all(['XNAS', 'XLON', 'XSAU'].map((mic) => a.db.exchange.findUniqueOrThrow({ where: { mic } }))), at = (e: any, t: string) => session(toCal(e), new Date(t)).state;
    expect([at(us, '2026-12-25T15:00:00Z'), at(us, '2026-12-28T15:00:00Z')]).toEqual(['HOLIDAY', 'OPEN']);
    // 14:00 UTC: before 8 March 2026 New York is still closed, after it is open. London has not changed yet.
    expect([at(us, '2026-03-06T14:00:00Z'), at(us, '2026-03-09T14:00:00Z')]).toEqual(['CLOSED', 'OPEN']);
    expect([at(uk, '2026-03-06T08:05:00Z'), at(uk, '2026-03-09T08:05:00Z'), at(uk, '2026-03-30T07:05:00Z')]).toEqual(['OPEN', 'OPEN', 'OPEN']);
    expect([at(sa, '2026-03-08T08:00:00Z'), at(us, '2026-03-08T15:00:00Z')]).toEqual(['OPEN', 'WEEKEND']);
  });
  it('an account that follows exchange hours is refused on a holiday', async () => {
    const acc = await simAccount(a, { tradingHours: 'EXCHANGE' }), i = await instrument(a, 'AAPL'), e = await a.db.exchange.findUniqueOrThrow({ where: { mic: 'XNAS' } });
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: e.timezone }).format(new Date());
    await a.db.exchange.update({ where: { mic: 'XNAS' }, data: { weekend: [], open: '00:00', close: '24:00', holidays: [{ date: today, name: 'Test holiday' }] } });
    expect((await sendNow(a, input(acc.id, i.id))).statusReason).toBe('MARKET_CLOSED');
    await a.db.exchange.update({ where: { mic: 'XNAS' }, data: { holidays: [] } });
    expect((await sendNow(a, input(acc.id, i.id))).status).toBe('FILLED');
  });
});

describe('Alpaca Paper through the whole platform (local stand-in, no outside connection)', () => {
  let acc: any, aapl: any;
  it('connects from the vault, imports read only, then trades after the owner allows it', async () => {
    const v = a.get(Vault), c = a.get(Connections), values = { keyId: 'PKTEST', secretKey: 'very-secret-value' };
    const read = await v.create({ name: 'r', kind: 'BROKER_READ', env: 'PAPER', values }, a.owner.id, trace()), trade = await v.create({ name: 't', kind: 'BROKER_TRADE', env: 'PAPER', values }, a.owner.id, trace());
    await expect(c.create({ brokerId: 'ALPACA', name: 'x', env: 'LIVE', method: 'REST' }, a.owner.id, trace())).rejects.toMatchObject({ code: 'ENV_NOT_SUPPORTED' });
    const k = await c.create({ brokerId: 'ALPACA', name: 'Paper', env: 'PAPER', method: 'REST', readSecretId: read!.id, tradeSecretId: trade!.id }, a.owner.id, trace());
    expect(await c.test(k.id, a.owner.id, trace())).toMatchObject({ ok: true });
    [acc] = await c.importAccounts(k.id, a.owner.id, trace()); aapl = await instrument(a, 'AAPL');
    expect(acc).toMatchObject({ env: 'PAPER', readOnly: true, lastReconcileOk: true });
    expect((await sendNow(a, input(acc.id, aapl.id))).statusReason).toBe('ACCOUNT_READ_ONLY');
    await c.enableTrading(acc.id, '100000', a.owner.id, trace());
    expect((await sendNow(a, input(acc.id, aapl.id))).status).toBe('FILLED');
    expect((await sendNow(a, input(acc.id, aapl.id, { side: 'SELL', qty: '4' }))).status).toBe('FILLED');
    expect((await a.get(Reconciler).run(acc.id, 'test', trace())).ok).toBe(true);
    expect((await a.get(Books).valuation(acc.id)).positions).toMatchObject([{ qty: '6' }]);
    expect(JSON.stringify((await a.db.auditEvent.findMany()).map((e) => e.data))).not.toContain('very-secret-value');
  });
  it('the broker stream only wakes a check over REST, and false news changes nothing', async () => {
    const srv = new WebSocketServer({ port: 0, host: '127.0.0.1' }), seen: any[] = [], socks: any[] = [];
    srv.on('connection', (w) => { socks.push(w); w.on('message', (m) => { const x = JSON.parse(String(m)); seen.push(x); if (x.action === 'auth') w.send(JSON.stringify({ stream: 'authorization', data: { action: 'authenticate', status: x.key ? 'authorized' : 'unauthorized' } })); }); });
    await new Promise((ok) => srv.once('listening', ok));
    const streams = a.get(BrokerStreams), until = async (f: () => unknown) => { for (let n = 0; n < 60 && !(await f()); n++) await new Promise((ok) => setTimeout(ok, 50)); return f(); };
    let asked = 0; await streams.start(async (id) => { asked++; await a.exec.syncAccount(id); }, `ws://127.0.0.1:${(srv.address() as any).port}`, 200);
    await until(() => seen.some((x) => x.action === 'listen'));
    expect(Object.values(streams.status())).toEqual(['LIVE']);
    fake.mode = 'partial'; const o = await sendNow(a, input(acc.id, aapl.id, { qty: '4' })); fake.finish(o.brokerOrderId!); fake.mode = '';
    for (let n = 0; n < 5; n++) socks[0].send(Buffer.from(JSON.stringify({ stream: 'trade_updates', data: { event: 'fill', order: { id: o.brokerOrderId } } })));
    expect(await until(async () => (await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status === 'FILLED')).toBe(true);
    expect(asked).toBe(1);
    const before = await a.db.execution.count(); socks[0].send(JSON.stringify({ stream: 'trade_updates', data: { event: 'fill', qty: '999999', order: { id: 'made-up' } } }));
    await until(() => asked === 2); expect(await a.db.execution.count()).toBe(before);
    socks[0].terminate(); await until(() => Object.values(streams.status())[0] === 'DOWN'); expect(Object.values(streams.status())).toEqual(['DOWN']);
    streams.onModuleDestroy(); srv.close();
    await sendNow(a, input(acc.id, aapl.id, { side: 'SELL', qty: '4' }));
  });
  it('an answer lost after sending is settled from the broker and sent once', async () => {
    fake.mode = 'drop'; const n = fake.hits.filter((h) => h.method === 'POST').length;
    const o = await sendNow(a, input(acc.id, aapl.id, { qty: '2' }));
    expect(o.status).toBe('UNKNOWN');
    expect((await sendNow(a, input(acc.id, aapl.id))).statusReason).toContain('ACCOUNT_FROZEN');
    fake.mode = ''; await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('FILLED');
    expect(fake.hits.filter((h) => h.method === 'POST').length).toBe(n + 1);
  });
  it('follows a partial fill to its end, and an open order to its cancel', async () => {
    fake.mode = 'partial'; const o = await sendNow(a, input(acc.id, aapl.id, { qty: '4' }));
    expect(o).toMatchObject({ status: 'PARTIALLY_FILLED' }); expect(D(o.filledQty).toString()).toBe('2');
    fake.finish(o.brokerOrderId!); await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('FILLED');
    fake.mode = 'hold'; const h = await sendNow(a, input(acc.id, aapl.id, { type: 'LIMIT', limitPrice: '150', qty: '1' }));
    expect(h.status).toBe('ACCEPTED');
    expect((await a.orders.cancel(h.id, a.owner.id, trace())).status).toBe('CANCEL_REQUESTED');
    await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: h.id } })).status).toBe('CANCELED');
  });
  it('an expired sign-in with an open position suspends only that connection, and a renewal needs a reconciliation', async () => {
    const sim = await simAccount(a), msft = await instrument(a, 'MSFT');
    fake.mode = 'auth'; await a.get(Reconciler).run(acc.id, 'test', trace()).catch(() => undefined);
    const o = await sendNow(a, input(acc.id, aapl.id, { qty: '1' }));
    expect(['BLOCKED', 'REJECTED']).toContain(o.status);
    expect((await a.db.brokerConnection.findUniqueOrThrow({ where: { id: acc.connectionId } })).status).toBe('AUTH_EXPIRED');
    expect((await a.db.position.findFirstOrThrow({ where: { accountId: acc.id } })).qty.toString()).toBe('12');
    expect((await sendNow(a, input(sim.id, msft.id))).status).toBe('FILLED');
    expect(await a.db.order.count({ where: { accountId: sim.id } })).toBe(1);
    fake.mode = ''; expect(await a.get(Connections).renew(acc.connectionId, {}, a.owner.id, trace())).toMatchObject({ ok: true });
    expect((await a.get(Reconciler).run(acc.id, 'test', trace())).ok).toBe(true);
    expect((await sendNow(a, input(acc.id, aapl.id, { qty: '1' }))).status).toBe('FILLED');
  });
  it('practice keys, orders and jobs can never reach a real account', async () => {
    const c = await a.db.brokerConnection.findUniqueOrThrow({ where: { id: acc.connectionId } }), b = a.get(Brokers);
    await expect(b.adapter({ ...c, env: 'LIVE' }, 'trade', 'LIVE')).rejects.toMatchObject({ code: 'ENV_NOT_SUPPORTED' });
    await expect(b.adapter(c, 'trade', 'LIVE')).rejects.toMatchObject({ code: 'ENV_MISMATCH' });
    await expect(a.get(Vault).use(c.tradeSecretId, 'executor', 'LIVE')).rejects.toMatchObject({ code: 'SECRET_ENV_MISMATCH' });
    const o = await a.orders.submit(input(acc.id, aapl.id, { qty: '1' }), a.owner, trace());
    for (const env of ['LIVE', 'SIMULATION'] as const) expect(await a.exec.dispatch(o.id, env)).toBe('SKIPPED');
    await expect(a.db.order.update({ where: { id: o.id }, data: { env: 'LIVE' } })).rejects.toThrow();
    expect(fake.hits.every((h) => ['paper-api.alpaca.markets', 'data.alpaca.markets'].includes(new URL(h.url).host))).toBe(true);
    await a.orders.cancel(o.id, a.owner.id, trace());
  });
});

describe('controls', () => {
  it('manual control holds automatic orders only, and can be lifted without loosening anything stricter', async () => {
    const m = a.get(ModesService), all = { accountId_mic_strategyId: { accountId: '*', mic: '*', strategyId: '*' } };
    await m.manualOn(a.owner.id, trace());
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    expect((await sendNow(a, input(acc.id, i.id))).status).toBe('FILLED');
    expect((await sendNow(a, input(acc.id, i.id, { origin: 'STRATEGY' as any }))).status).toBe('BLOCKED');
    await m.manualOff(a.owner.id, trace()); expect(await a.db.operatingMode.findUnique({ where: all })).toBeNull();
    await m.set({ accountId: '*', mic: '*', strategyId: '*', mode: 'MONITOR' }, a.owner.id, trace());
    await m.manualOn(a.owner.id, trace()); await m.manualOff(a.owner.id, trace());
    expect((await a.db.operatingMode.findUnique({ where: all }))!.mode).toBe('MONITOR');
    await a.db.operatingMode.deleteMany();
  });
  it('a broker that accepts a cancel only from the sending connection gets it from the worker', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL'), o = await sendNow(a, input(acc.id, i.id, { type: 'LIMIT', limitPrice: '1' }));
    const b = a.get(Brokers), q = a.get(OrderQueue), forAccount = b.forAccount.bind(b), jobs: any[] = [];
    b.forAccount = async (...x) => { const r = await forAccount(...x); Object.defineProperty(r.adapter, 'cancelOnlyFromSender', { value: true }); return r; };
    q.pushCancel = async (...x) => { jobs.push(x); return true; };
    try {
      expect((await a.orders.cancel(o.id, 'u', trace())).status).toBe('CANCEL_REQUESTED');
      expect(jobs[0].slice(0, 2)).toEqual(['SIMULATION', o.id]);
      expect(await a.db.simOrder.findFirstOrThrow({ where: { clientOrderId: o.clientOrderId } })).not.toMatchObject({ status: 'CANCELED' });
      process.env.GAT_PROCESS = 'worker'; await a.get(Orders).cancel(o.id, 'u', trace()); await a.exec.syncAccount(acc.id);
      expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('CANCELED');
      delete process.env.GAT_PROCESS; q.pushCancel = async () => false;
      const o2 = await sendNow(a, input(acc.id, i.id, { type: 'LIMIT', limitPrice: '1' }));
      await expect(a.orders.cancel(o2.id, 'u', trace())).rejects.toMatchObject({ code: 'CANCEL_UNCONFIRMED' });
    } finally { b.forAccount = forAccount; delete process.env.GAT_PROCESS; }
  });
  it('a stopped broker does not move its orders to another account', async () => {
    const [x, y] = [await simAccount(a), await simAccount(a)], i = await instrument(a, 'AAPL');
    await faults(a, x.externalId, { down: true });
    const o = await sendNow(a, input(x.id, i.id));
    expect(['UNKNOWN', 'BLOCKED']).toContain(o.status);
    expect((await sendNow(a, input(y.id, i.id))).status).toBe('FILLED');
    expect(await a.db.order.count({ where: { accountId: y.id } })).toBe(1);
  });
});
