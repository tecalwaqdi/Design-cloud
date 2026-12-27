import { describe, expect, it } from 'vitest';
import { BrokerAuthError, BrokerRejected, BrokerUncertain, PlaceRequest } from '../src/brokers/adapter.js';
import { AlpacaPaperAdapter } from '../src/brokers/adapters/alpaca.adapter.js';
import { IbkrAdapter, parseIbTime } from '../src/brokers/adapters/ibkr.adapter.js';
import { PendingAdapter } from '../src/brokers/adapters/pending.adapter.js';
import { FakeAlpaca, FakeGateway } from './fakes.js';

const req = (o: Partial<PlaceRequest> = {}): PlaceRequest => ({ clientOrderId: 'c-1', symbol: 'AAPL', externalInstrumentId: 'asset-AAPL', mic: 'XNAS', currency: 'USD', instrumentType: 'STOCK', side: 'BUY', type: 'MARKET', tif: 'DAY', qty: '10', ...o }) as PlaceRequest;

describe('Alpaca Paper contract', () => {
  const make = () => { const f = new FakeAlpaca(); return { f, a: new AlpacaPaperAdapter({ keyId: 'PKTEST', secretKey: 's' }, f.fetch, 500) }; };
  it('talks to the paper host only and refuses an account that is not paper', async () => {
    const { f, a } = make();
    await a.test(); await a.place('PA3TESTTEST', req({ type: 'STOP_LIMIT', limitPrice: '199.5', stopPrice: '199' })); await a.positions('PA3TESTTEST'); await a.search('aapl');
    expect(new Set(f.hits.map((h) => new URL(h.url).host))).toEqual(new Set(['paper-api.alpaca.markets']));
    expect(f.hits.find((h) => h.method === 'POST')!.body).toEqual({ symbol: 'AAPL', qty: '10', side: 'buy', type: 'stop_limit', time_in_force: 'day', client_order_id: 'c-1', limit_price: '199.5', stop_price: '199' });
    f.account.account_number = '123456789';
    await expect(a.accounts()).rejects.toMatchObject({ code: 'NOT_PAPER' });
  });
  it('tells a refusal from an unknown result', async () => {
    const { f, a } = make();
    f.mode = 'reject'; await expect(a.place('x', req())).rejects.toBeInstanceOf(BrokerRejected);
    f.mode = 'auth'; await expect(a.test()).rejects.toBeInstanceOf(BrokerAuthError);
    for (const m of ['down', 'garbage', 'drop'] as const) { f.mode = m; await expect(a.place('x', req({ clientOrderId: m })), m).rejects.toBeInstanceOf(BrokerUncertain); }
    f.mode = '';
    expect(await a.orderByClientId('x', 'drop')).toMatchObject({ status: 'FILLED', filledQty: '10' });
    expect(await a.orderByClientId('x', 'never')).toBeNull();
    // The id is already there, so an earlier attempt did arrive. That is not a refusal.
    await expect(a.place('x', req({ clientOrderId: 'drop' }))).rejects.toBeInstanceOf(BrokerUncertain);
    f.orders[0].status = 'some_new_status'; await expect(a.orderByClientId('x', 'drop')).rejects.toBeInstanceOf(BrokerUncertain);
  });
  it('reads money, positions and executions, and cancels', async () => {
    const { f, a } = make(); f.mode = 'partial';
    const o = await a.place('x', req());
    expect(o).toMatchObject({ status: 'PARTIALLY_FILLED', filledQty: '5' });
    expect(await a.balances('PA3TESTTEST')).toEqual([{ currency: 'USD', total: '99000', settled: '99000' }]);
    expect((await a.positions('x'))[0]).toMatchObject({ symbol: 'AAPL', mic: 'XNAS', qty: '5' });
    expect((await a.executions('x', new Date(0)))[0]).toMatchObject({ brokerOrderId: o.brokerOrderId, qty: '5', price: '200' });
    await a.cancel('x', o.brokerOrderId);
    await expect(a.cancel('x', o.brokerOrderId)).rejects.toMatchObject({ code: 'NOT_CANCELABLE' });
    await expect(a.balances('PA_OTHER')).rejects.toMatchObject({ code: 'ACCOUNT_MISMATCH' });
  });
});

describe('IBKR contract over the TWS API', () => {
  const make = (g = new FakeGateway(), env: 'PAPER' | 'LIVE' = 'PAPER', port = 4002) => ({ g, a: new IbkrAdapter({ host: 'h', port, clientId: 71, env }, () => g as any, 300) });
  it('keeps paper and real apart by port and by account type', async () => {
    expect(() => make(undefined, 'PAPER', 4001)).toThrow('not a PAPER port');
    expect(() => make(undefined, 'LIVE', 4002)).toThrow('not a LIVE port');
    const real = new FakeGateway(); real.accounts = 'U7654321';
    await expect(make(real).a.test()).rejects.toMatchObject({ code: 'ENV_MISMATCH' });
    await expect(make(new FakeGateway(), 'LIVE', 4001).a.test()).rejects.toMatchObject({ code: 'ENV_MISMATCH' });
  });
  it('places, reports a refusal, and calls silence uncertain', async () => {
    const { g, a } = make();
    expect(await a.place('DU111', req({ externalInstrumentId: '265598', type: 'LIMIT', limitPrice: '199.5' }))).toMatchObject({ brokerOrderId: '5', status: 'FILLED', filledQty: '10' });
    expect(g.placed[0]).toMatchObject({ contract: { conId: 265598, primaryExch: 'NASDAQ', currency: 'USD' }, order: { account: 'DU111', orderRef: 'c-1', orderType: 'LMT', lmtPrice: 199.5, outsideRth: false } });
    g.error = 201; await expect(a.place('DU111', req())).rejects.toMatchObject({ code: 'IB_201' });
    g.error = 2109; await expect(a.place('DU111', req())).rejects.toBeInstanceOf(BrokerUncertain);
    g.silent = true; await expect(a.positions('DU111')).rejects.toBeInstanceOf(BrokerUncertain);
    await expect(make(Object.assign(new FakeGateway(), { silent: true })).a.test()).rejects.toBeInstanceOf(BrokerUncertain);
  });
  it('reads only its own account', async () => {
    const { a } = make();
    expect(await a.accounts()).toMatchObject([{ externalId: 'DU111', env: 'PAPER', currency: 'USD' }]);
    expect(await a.balances('DU111')).toEqual([{ currency: 'USD', total: '900', settled: '900' }, { currency: 'EUR', total: '50', settled: '50' }]);
    expect(await a.positions('DU111')).toEqual([{ symbol: 'SAP', externalInstrumentId: '14204', mic: 'XETR', currency: 'EUR', qty: '3', avgCost: '120.5' }]);
    expect(await a.search('SAP')).toMatchObject([{ symbol: 'SAP', mic: 'XETR', externalId: '14204' }]);
  });
  it('finds a sent order among open, completed and executed ones', async () => {
    const { g, a } = make(), order = (ref: string) => ({ account: 'DU111', orderRef: ref });
    g.open = [{ id: 7, order: order('open'), status: 'Submitted' }]; g.done = [{ order: { ...order('done'), permId: 99, filledQuantity: 4 }, status: 'Filled' }];
    g.execs = [{ execId: 'e1', acctNumber: 'DU111', orderId: 8, orderRef: 'only-exec', shares: 2, price: 10, time: '20990101 10:00:00 US/Eastern' }, { execId: 'e2', acctNumber: 'DU999', orderId: 9, orderRef: 'x', shares: 2, price: 10, time: '' }];
    expect(await a.orderByClientId('DU111', 'open')).toMatchObject({ brokerOrderId: '7', status: 'ACCEPTED' });
    expect(await a.orderByClientId('DU111', 'done')).toMatchObject({ status: 'FILLED', filledQty: '4' });
    expect(await a.orderByClientId('DU111', 'only-exec')).toMatchObject({ filledQty: '2' });
    expect(await a.orderByClientId('DU111', 'nothing')).toBeNull();
    expect(await a.executions('DU111', new Date())).toMatchObject([{ execId: 'e1', commission: '1.25', clientOrderId: 'only-exec' }]);
    expect(parseIbTime('20260702 09:30:00 US/Eastern').toISOString()).toBe('2026-07-02T13:30:00.000Z');
    expect(parseIbTime('20260702-09:30:00').toISOString()).toBe('2026-07-02T09:30:00.000Z');
  });
});

it('a broker without a documented interface refuses to send and says why', async () => {
  await expect(new PendingAdapter('DERAYAH', 'لا توجد واجهة').place()).rejects.toThrow();
});
