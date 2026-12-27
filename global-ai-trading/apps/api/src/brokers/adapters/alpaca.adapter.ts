import { z } from 'zod';
import { BrokerAdapter, BrokerAuthError, BrokerExecution, BrokerOrder, BrokerRejected, BrokerUncertain, Capabilities, InstrumentHit, PlaceRequest } from '../adapter.js';

/**
 * Alpaca, PAPER ONLY. The host is a constant: there is no setting, variable or parameter that can point this
 * class at the live trading host. Reference: https://docs.alpaca.markets/docs/working-with-orders
 */
const PAPER_HOST = 'https://paper-api.alpaca.markets';
export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<{ status: number; text(): Promise<string> }>;

const zOrder = z.object({ id: z.string(), client_order_id: z.string(), status: z.string(), filled_qty: z.string().nullish(), symbol: z.string() }).loose();
const zAccount = z.object({ account_number: z.string(), status: z.string(), currency: z.string(), cash: z.string(), trading_blocked: z.boolean(), account_blocked: z.boolean() }).loose();
const zPosition = z.object({ asset_id: z.string(), symbol: z.string(), exchange: z.string().optional(), qty: z.string(), avg_entry_price: z.string(), side: z.string() }).loose();
const zFill = z.object({ id: z.string(), order_id: z.string(), qty: z.string(), price: z.string(), transaction_time: z.string() }).loose();
const zAsset = z.object({ id: z.string(), symbol: z.string(), name: z.string().nullish(), exchange: z.string(), tradable: z.boolean(), status: z.string() }).loose();

const STATUS: Record<string, BrokerOrder['status']> = {
  new: 'ACCEPTED', accepted: 'ACCEPTED', pending_new: 'ACCEPTED', accepted_for_bidding: 'ACCEPTED', held: 'ACCEPTED', stopped: 'ACCEPTED', calculated: 'ACCEPTED', suspended: 'ACCEPTED',
  pending_cancel: 'ACCEPTED', pending_replace: 'ACCEPTED', done_for_day: 'ACCEPTED',
  partially_filled: 'PARTIALLY_FILLED', filled: 'FILLED', canceled: 'CANCELED', replaced: 'CANCELED', expired: 'EXPIRED', rejected: 'REJECTED',
};
export const ALPACA_MIC: Record<string, string> = { NASDAQ: 'XNAS', NYSE: 'XNYS', ARCA: 'ARCX', AMEX: 'XASE', BATS: 'BATS' };

export class AlpacaPaperAdapter implements BrokerAdapter {
  readonly key = 'ALPACA';
  constructor(private creds: { keyId: string; secretKey: string }, private fetcher: Fetch = fetch as unknown as Fetch, private timeoutMs = 10_000) {}

  private async call<T>(method: string, path: string, schema: z.ZodType<T> | null, body?: unknown): Promise<{ status: number; data: T; text: string }> {
    let status: number, text: string;
    try {
      const r = await this.fetcher(PAPER_HOST + path, { method, signal: AbortSignal.timeout(this.timeoutMs), body: body === undefined ? undefined : JSON.stringify(body),
        headers: { 'APCA-API-KEY-ID': this.creds.keyId, 'APCA-API-SECRET-KEY': this.creds.secretKey, 'content-type': 'application/json', accept: 'application/json' } });
      status = r.status;
      text = await r.text();
    } catch (e: any) {
      throw new BrokerUncertain(`no response from Alpaca Paper (${e?.name ?? 'network error'})`);
    }
    if (status === 401) throw new BrokerAuthError('Alpaca Paper refused the credentials');
    if (status >= 500) throw new BrokerUncertain(`Alpaca Paper returned ${status}`);
    let json: any = null;
    try { json = text ? JSON.parse(text) : null; } catch { throw new BrokerUncertain(`unreadable response (${status})`); }
    if (status >= 400) return { status, data: json, text: String(json?.message ?? `HTTP ${status}`) };
    if (!schema) return { status, data: json, text };
    const p = schema.safeParse(json);
    // An accepted request whose answer we cannot read is uncertain, not failed.
    if (!p.success) throw new BrokerUncertain('Alpaca Paper response did not match its documented format');
    return { status, data: p.data, text };
  }
  private ok<T>(r: { status: number; data: T; text: string }): T {
    if (r.status >= 400) throw new BrokerRejected(r.text, `HTTP_${r.status}`);
    return r.data;
  }
  private map(o: z.infer<typeof zOrder>): BrokerOrder {
    const status = STATUS[o.status];
    if (!status) throw new BrokerUncertain(`unknown Alpaca order status "${o.status}"`);
    return { brokerOrderId: o.id, clientOrderId: o.client_order_id, filledQty: o.filled_qty ?? '0', status: status === 'ACCEPTED' && Number(o.filled_qty ?? 0) > 0 ? 'PARTIALLY_FILLED' : status };
  }

  async capabilities(): Promise<Capabilities> {
    return { read: true, trade: true, cancel: true, nativeReplace: false, streaming: false, orderTypes: ['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT'], tifs: ['DAY', 'GTC', 'IOC', 'FOK'], instrumentTypes: ['STOCK', 'ETF'], mics: Object.values(ALPACA_MIC), brokerHeldProtection: true, fractional: false,
      notes: ['حساب Paper فقط: عنوان الاتصال ثابت في الكود', 'الكسور غير مفعّلة في هذا الموصل'] };
  }
  async test() {
    const t = Date.now();
    const a = (await this.accounts())[0];
    return { ok: true, detail: `Alpaca Paper ${a.externalId.slice(0, 2)}…${a.externalId.slice(-3)}${a.tradingBlocked ? ' (التداول محظور لدى الوسيط)' : ''}`, latencyMs: Date.now() - t };
  }
  private async account() {
    const a = this.ok(await this.call('GET', '/v2/account', zAccount));
    // Second, independent check that this really is a paper account.
    if (!a.account_number.startsWith('PA')) throw new BrokerRejected('the account is not a paper account', 'NOT_PAPER');
    return a;
  }
  async accounts() {
    const a = await this.account();
    return [{ externalId: a.account_number, name: 'Alpaca Paper', currency: a.currency, env: 'PAPER' as const, tradingBlocked: a.trading_blocked || a.account_blocked || a.status !== 'ACTIVE' }];
  }
  private async same(ext: string) {
    const a = await this.account();
    if (a.account_number !== ext) throw new BrokerRejected('the key belongs to a different account', 'ACCOUNT_MISMATCH');
    return a;
  }
  async balances(ext: string) {
    const a = await this.same(ext);
    return [{ currency: a.currency, total: a.cash, settled: typeof a.cash_withdrawable === 'string' && Number(a.cash_withdrawable) > 0 ? a.cash_withdrawable : a.cash }];
  }
  async positions(_ext: string) {
    return this.ok(await this.call('GET', '/v2/positions', z.array(zPosition))).map((p) => ({ symbol: p.symbol, externalInstrumentId: p.asset_id, mic: ALPACA_MIC[p.exchange ?? ''], currency: 'USD', qty: p.side === 'short' && !p.qty.startsWith('-') ? `-${p.qty}` : p.qty, avgCost: p.avg_entry_price }));
  }
  async openOrders(_ext: string) {
    return this.ok(await this.call('GET', '/v2/orders?status=open&limit=500', z.array(zOrder))).map((o) => this.map(o));
  }
  async orderByClientId(_ext: string, id: string) {
    const r = await this.call('GET', `/v2/orders:by_client_order_id?client_order_id=${encodeURIComponent(id)}`, zOrder);
    if (r.status === 404) return null;
    return this.map(this.ok(r));
  }
  async executions(_ext: string, since: Date): Promise<BrokerExecution[]> {
    const out: BrokerExecution[] = [];
    let token = '';
    for (let page = 0; page < 20; page++) {
      const rows = this.ok(await this.call('GET', `/v2/account/activities/FILL?direction=asc&page_size=100&after=${encodeURIComponent(since.toISOString())}${token ? `&page_token=${encodeURIComponent(token)}` : ''}`, z.array(zFill)));
      out.push(...rows.map((f) => ({ execId: f.id, brokerOrderId: f.order_id, qty: f.qty, price: f.price, commission: '0', at: new Date(f.transaction_time) })));
      if (rows.length < 100) break;
      token = rows[rows.length - 1].id;
    }
    return out;
  }
  async place(_ext: string, r: PlaceRequest) {
    const res = await this.call('POST', '/v2/orders', zOrder, {
      symbol: r.symbol, qty: r.qty, side: r.side.toLowerCase(), type: r.type.toLowerCase(), time_in_force: r.tif.toLowerCase(), client_order_id: r.clientOrderId,
      ...(r.limitPrice ? { limit_price: r.limitPrice } : {}), ...(r.stopPrice ? { stop_price: r.stopPrice } : {}),
    });
    // A duplicate id means an earlier attempt did arrive: look it up instead of calling it a rejection.
    if (res.status === 422 && /client_order_id/i.test(res.text)) throw new BrokerUncertain('client order id already exists at Alpaca');
    return this.map(this.ok(res));
  }
  async cancel(_ext: string, id: string) {
    const r = await this.call('DELETE', `/v2/orders/${encodeURIComponent(id)}`, null);
    if (r.status >= 400) throw new BrokerRejected(r.text, 'NOT_CANCELABLE');
  }
  async search(q: string): Promise<InstrumentHit[]> {
    // The asset list has no text search, so an exact symbol lookup is used.
    const r = await this.call('GET', `/v2/assets/${encodeURIComponent(q.trim().toUpperCase())}`, zAsset);
    if (r.status >= 400) return [];
    const a = r.data;
    return [{ symbol: a.symbol, name: a.name ?? a.symbol, exchange: a.exchange, mic: ALPACA_MIC[a.exchange] ?? null, currency: 'USD', type: /\b(ETF|FUND|TRUST)\b/i.test(a.name ?? '') ? 'ETF' : 'STOCK', externalId: a.id, tradable: a.tradable && a.status === 'active' }];
  }
}
