import { EventName } from '@stoqey/ib';
import { EventEmitter } from 'node:events';
import type { Fetch } from '../src/brokers/adapters/alpaca.adapter.js';

/** An in-memory stand-in that answers in Alpaca's documented format. It proves our side of the contract, not Alpaca's. */
export class FakeAlpaca {
  account = { account_number: 'PA3TESTTEST', status: 'ACTIVE', currency: 'USD', cash: '100000', trading_blocked: false, account_blocked: false };
  price = 200; orders: any[] = []; fills: any[] = []; pos = new Map<string, { qty: number; avg: number }>(); hits: { url: string; method: string; key: string; body?: any }[] = [];
  /** 'drop' = the order arrives but the answer is lost. 'hold' = accepted and left open. 'partial' = half is filled. */
  mode: '' | 'drop' | 'down' | 'auth' | 'hold' | 'partial' | 'reject' | 'garbage' = '';
  private n = 0;
  private fill(o: any, qty: number) {
    const s = o.side === 'buy' ? 1 : -1, p = this.pos.get(o.symbol) ?? { qty: 0, avg: this.price };
    this.fills.push({ id: `20270101::${String(++this.n).padStart(6, '0')}`, order_id: o.id, qty: String(qty), price: String(this.price), transaction_time: new Date().toISOString(), symbol: o.symbol });
    p.qty += s * qty; this.pos.set(o.symbol, p); this.account.cash = String(Number(this.account.cash) - s * qty * this.price);
    o.filled_qty = String(Number(o.filled_qty) + qty); o.status = Number(o.filled_qty) >= Number(o.qty) ? 'filled' : 'partially_filled';
  }
  finish(id: string) { const o = this.orders.find((x) => x.id === id); this.fill(o, Number(o.qty) - Number(o.filled_qty)); }
  fetch: Fetch = async (url, init) => {
    const u = new URL(url), body = init.body ? JSON.parse(init.body) : undefined, r = (status: number, j: unknown) => ({ status, text: async () => (typeof j === 'string' ? j : JSON.stringify(j)) });
    this.hits.push({ url, method: init.method, key: init.headers['APCA-API-KEY-ID'], body });
    if (this.mode === 'down') throw new TypeError('fetch failed');
    if (this.mode === 'auth') return r(401, { message: 'unauthorized.' });
    if (u.host === 'data.alpaca.markets') return r(200, Object.fromEntries(u.searchParams.get('symbols')!.split(',').map((s) => [s, { latestTrade: { t: new Date().toISOString(), p: this.price }, latestQuote: { t: new Date().toISOString(), ap: this.price + 0.01, bp: this.price - 0.01 } }])));
    if (this.mode === 'garbage') return r(200, '<html>');
    const p = u.pathname;
    if (p === '/v2/account') return r(200, this.account);
    if (p === '/v2/positions') return r(200, [...this.pos].filter(([, x]) => x.qty).map(([symbol, x]) => ({ asset_id: `asset-${symbol}`, symbol, exchange: 'NASDAQ', qty: String(x.qty), avg_entry_price: String(x.avg), side: x.qty > 0 ? 'long' : 'short' })));
    if (p === '/v2/orders' && init.method === 'GET') return r(200, this.orders.filter((o) => ['new', 'partially_filled'].includes(o.status)));
    if (p === '/v2/orders:by_client_order_id') { const o = this.orders.find((x) => x.client_order_id === u.searchParams.get('client_order_id')); return o ? r(200, o) : r(404, { code: 40410000, message: 'order not found' }); }
    if (p === '/v2/account/activities/FILL') return r(200, this.fills);
    if (p.startsWith('/v2/assets/')) return p.endsWith('/AAPL') ? r(200, { id: 'asset-AAPL', symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', tradable: true, status: 'active' }) : r(404, { message: 'asset not found' });
    if (p === '/v2/orders') {
      if (this.mode === 'reject') return r(403, { code: 40310000, message: 'insufficient buying power' });
      if (this.orders.some((o) => o.client_order_id === body.client_order_id)) return r(422, { message: 'client_order_id must be unique' });
      const o = { id: `ord-${this.orders.length + 1}`, filled_qty: '0', status: 'new', ...body }; this.orders.push(o);
      if (this.mode === 'partial') this.fill(o, Number(o.qty) / 2); else if (this.mode !== 'hold') this.fill(o, Number(o.qty));
      if (this.mode === 'drop') throw new TypeError('socket hang up');
      return r(200, o);
    }
    if (init.method === 'DELETE') { const o = this.orders.find((x) => p.endsWith(x.id)); if (!o || !['new', 'partially_filled'].includes(o.status)) return r(422, { message: 'order is not cancelable' }); o.status = 'canceled'; return r(204, ''); }
    return r(404, { message: `no route ${p}` });
  };
}

/** A stand-in for the TWS API client: the same methods and events, driven by hand. */
export class FakeGateway extends EventEmitter {
  accounts = 'DU111'; silent = false; status = 'Filled'; error?: number; placed: any[] = []; canceled: number[] = []; open: any[] = []; done: any[] = []; execs: any[] = [];
  private say(...a: any[]) { setImmediate(() => { if (!this.silent) this.emit(a[0], ...a.slice(1)); }); }
  connect() { this.say(EventName.nextValidId, 5); this.say(EventName.managedAccounts, this.accounts); return this; }
  disconnect() { return this; }
  reqManagedAccts() { return this; } reqIds() { return this; } reqCurrentTime() { return this; } cancelPositions() { return this; } cancelAccountSummary() { return this; }
  placeOrder(id: number, contract: any, order: any) {
    this.placed.push({ id, contract, order });
    if (this.error) this.say(EventName.error, new Error('refused'), this.error, id); else { this.say(EventName.orderStatus, id, 'PendingSubmit', 0); this.say(EventName.orderStatus, id, this.status, this.status === 'Filled' ? order.totalQuantity : 0); }
    return this;
  }
  cancelOrder(id: number) { this.canceled.push(id); return this; }
  reqAccountSummary(id: number, _g: string, tags: string) {
    if (tags.startsWith('$LEDGER')) for (const [c, v] of [['USD', '900'], ['EUR', '50'], ['BASE', '955']]) this.say(EventName.accountSummary, id, this.accounts.split(',')[0], 'CashBalance', v, c);
    else this.say(EventName.accountSummary, id, this.accounts.split(',')[0], 'NetLiquidation', '955', 'USD');
    this.say(EventName.accountSummaryEnd, id); return this;
  }
  reqPositions() { this.say(EventName.position, 'DU111', { symbol: 'SAP', conId: 14204, primaryExch: 'IBIS', currency: 'EUR' }, 3, 120.5); this.say(EventName.position, 'DU999', { symbol: 'X', conId: 1, currency: 'USD' }, 9, 1); this.say(EventName.positionEnd); return this; }
  reqAllOpenOrders() { for (const o of this.open) this.say(EventName.openOrder, o.id, {}, o.order, { status: o.status }); this.say(EventName.openOrderEnd); return this; }
  reqCompletedOrders() { for (const o of this.done) this.say(EventName.completedOrder, {}, o.order, { status: o.status }); this.say(EventName.completedOrdersEnd); return this; }
  reqExecutions(id: number) { for (const e of this.execs) { this.say(EventName.execDetails, id, {}, e); this.say(EventName.commissionReport, { execId: e.execId, commission: 1.25 }); } this.say(EventName.execDetailsEnd, id); return this; }
  reqMatchingSymbols(id: number) { this.say(EventName.symbolSamples, id, [{ contract: { secType: 'STK', symbol: 'SAP', primaryExch: 'IBIS', currency: 'EUR', conId: 14204 } }, { contract: { secType: 'OPT', symbol: 'SAP' } }]); return this; }
}
