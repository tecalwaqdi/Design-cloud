import { EventName, IBApi, OrderAction, SecType, type Contract, type Order as IbOrder } from '@stoqey/ib';
import type { EventEmitter } from 'node:events';
import type { TradingEnv } from '@prisma/client';
import { BrokerAdapter, BrokerExecution, BrokerOrder, BrokerRejected, BrokerUncertain, Capabilities, InstrumentHit, PlaceRequest } from '../adapter.js';
import { zoned } from '../../domain/calendar.js';

/**
 * Interactive Brokers through the TWS API and IB Gateway. The user signs in to the gateway; this system never
 * sees the IBKR password. Reference: https://www.interactivebrokers.com/docs/tws-api
 */
export interface IbkrConfig { host: string; port: number; clientId: number; env: Exclude<TradingEnv, 'SIMULATION'> }
export const IB_PORTS = { PAPER: [4002, 7497], LIVE: [4001, 7496] } as const;
export const IB_EXCHANGE: Record<string, string> = { XNAS: 'NASDAQ', XNYS: 'NYSE', ARCX: 'ARCA', XLON: 'LSE', XETR: 'IBIS', XPAR: 'SBF', XAMS: 'AEB', XTKS: 'TSEJ', XHKG: 'SEHK', XTSE: 'TSE', XASX: 'ASX' };
const MIC_BY_IB = Object.fromEntries(Object.entries(IB_EXCHANGE).map(([m, x]) => [x, m]));
type Api = Pick<IBApi, 'connect' | 'disconnect' | 'reqManagedAccts' | 'reqIds' | 'placeOrder' | 'cancelOrder' | 'reqPositions' | 'cancelPositions' | 'reqAllOpenOrders' | 'reqCompletedOrders' | 'reqExecutions' | 'reqAccountSummary' | 'cancelAccountSummary' | 'reqMatchingSymbols' | 'reqCurrentTime'> & EventEmitter;

const STATUS: Record<string, BrokerOrder['status']> = { ApiPending: 'ACCEPTED', PendingSubmit: 'ACCEPTED', PreSubmitted: 'ACCEPTED', Submitted: 'ACCEPTED', PendingCancel: 'ACCEPTED', Filled: 'FILLED', Cancelled: 'CANCELED', ApiCancelled: 'CANCELED', Inactive: 'REJECTED' };
/** Order errors that definitively mean "not working". Anything else on an order stays uncertain. */
const REJECT_CODES = new Set([103, 104, 105, 106, 107, 109, 110, 111, 113, 116, 119, 121, 131, 132, 133, 134, 135, 140, 141, 144, 147, 148, 152, 157, 160, 163, 164, 200, 201, 203, 321, 387, 388, 434]);

export class IbkrAdapter implements BrokerAdapter {
  readonly key = 'IBKR';
  readonly cancelOnlyFromSender = true;
  private api?: Api;
  private ready?: Promise<void>;
  private accountsList: string[] = [];
  private nextId = 0;
  private reqId = 9000;
  constructor(private cfg: IbkrConfig, private factory: (c: IbkrConfig) => Api = (c) => new IBApi({ host: c.host, port: c.port }) as unknown as Api, private timeoutMs = 10_000) {
    if (!(IB_PORTS[cfg.env] as readonly number[]).includes(cfg.port)) throw new BrokerRejected(`port ${cfg.port} is not a ${cfg.env} port`, 'PORT_ENV_MISMATCH');
  }

  private connect(): Promise<void> {
    if (this.ready) return this.ready;
    const api = (this.api = this.factory(this.cfg));
    api.setMaxListeners(200);
    this.ready = new Promise<void>((ok, no) => {
      const t = setTimeout(() => no(new BrokerUncertain('IB Gateway did not answer. Is it running and signed in?')), this.timeoutMs);
      let ids = false, accts = false;
      const done = () => {
        if (!ids || !accts) return;
        clearTimeout(t);
        // Paper accounts have a D prefix (DU, DF...). The account type is checked as well as the port.
        const wrong = this.accountsList.filter((a) => a.startsWith('D') !== (this.cfg.env === 'PAPER'));
        if (wrong.length || !this.accountsList.length) no(new BrokerRejected('gateway account type does not match this environment', 'ENV_MISMATCH'));
        else ok();
      };
      api.on(EventName.nextValidId, (id: number) => { this.nextId = Math.max(this.nextId, id); ids = true; done(); });
      api.on(EventName.managedAccounts, (l: string) => { this.accountsList = l.split(',').map((s) => s.trim()).filter(Boolean); accts = true; done(); });
      api.on(EventName.disconnected, () => { this.ready = undefined; });
      api.on(EventName.error, (e: Error, code: number, id: number) => { if (id === -1 && [502, 504, 326].includes(Number(code))) { clearTimeout(t); no(new BrokerUncertain(e.message)); } });
      api.connect(this.cfg.clientId);
    });
    this.ready.catch(() => { this.close(); });
    return this.ready;
  }
  close() { try { this.api?.disconnect(); } catch { /* already closed */ } this.api = undefined; this.ready = undefined; }

  /** Runs one request and collects events until its end marker. A timeout is always uncertain, never empty. */
  private async collect<T>(start: (api: Api, id: number) => void, data: [string, (...a: any[]) => T | undefined][], end: string, stop?: (api: Api, id: number) => void): Promise<T[]> {
    await this.connect();
    const api = this.api!, id = ++this.reqId, out: T[] = [];
    return new Promise<T[]>((ok, no) => {
      const hs: [string, (...a: any[]) => void][] = data.map(([ev, f]) => [ev, (...a: any[]) => { const v = f(id, ...a); if (v !== undefined) out.push(v); }]);
      const fin = (e?: Error) => { clearTimeout(t); hs.forEach(([ev, h]) => api.off(ev, h)); api.off(end, onEnd); stop?.(api, id); if (e) no(e); else ok(out); };
      const onEnd = () => fin();
      const t = setTimeout(() => fin(new BrokerUncertain('IB Gateway request timed out')), this.timeoutMs);
      hs.forEach(([ev, h]) => api.on(ev, h));
      api.on(end, onEnd);
      start(api, id);
    });
  }

  async capabilities(): Promise<Capabilities> {
    return { read: true, trade: true, cancel: true, nativeReplace: false, streaming: true, orderTypes: ['MARKET', 'LIMIT', 'STOP', 'STOP_LIMIT'], tifs: ['DAY', 'GTC', 'IOC', 'FOK'], instrumentTypes: ['STOCK', 'ETF'], mics: Object.keys(IB_EXCHANGE), brokerHeldProtection: true, fractional: false,
      notes: ['يتطلب IB Gateway أو TWS قيد التشغيل ومسجّل الدخول', 'صلاحيات الأسواق تُضبط لدى الوسيط وقد تختلف حسب الحساب'] };
  }
  async test() {
    const t = Date.now();
    await this.connect();
    return { ok: true, detail: `IBKR ${this.cfg.env}: ${this.accountsList.length} حساب`, latencyMs: Date.now() - t };
  }
  async accounts() {
    await this.connect();
    return Promise.all(this.accountsList.map(async (a) => ({ externalId: a, name: `IBKR ${a}`, env: this.cfg.env, tradingBlocked: false, currency: (await this.summary(a, 'NetLiquidation'))[0]?.currency ?? 'USD' })));
  }
  private summary(ext: string, tags: string) {
    return this.collect<{ tag: string; value: string; currency: string }>((api, id) => api.reqAccountSummary(id, 'All', tags),
      [[EventName.accountSummary, (id, rid, account, tag, value, currency) => (rid === id && account === ext ? { tag, value, currency } : undefined)]], EventName.accountSummaryEnd, (api, id) => api.cancelAccountSummary(id));
  }
  async balances(ext: string) {
    const rows = await this.summary(ext, '$LEDGER:ALL');
    const cash = rows.filter((r) => /CashBalance$/.test(r.tag) && r.currency !== 'BASE');
    return cash.map((r) => ({ currency: r.currency, total: r.value, settled: r.value }));
  }
  async positions(ext: string) {
    return this.collect((api) => api.reqPositions(), [[EventName.position, (_id, account: string, c: Contract, pos: number, avg?: number) =>
      account === ext && pos ? { symbol: c.symbol!, externalInstrumentId: String(c.conId), mic: MIC_BY_IB[c.primaryExch ?? c.exchange ?? ''], currency: String(c.currency), qty: String(pos), avgCost: String(avg ?? '') } : undefined]], EventName.positionEnd, (api) => api.cancelPositions());
  }
  private orderRow = (id: number, o: IbOrder, status?: string): BrokerOrder | undefined => {
    if (!o.orderRef) return undefined;
    const st = STATUS[String(status)];
    if (!st) throw new BrokerUncertain(`unknown IBKR status ${status}`);
    const filled = Number((o as any).filledQuantity ?? 0);
    return { brokerOrderId: String(id), clientOrderId: o.orderRef, status: st === 'ACCEPTED' && filled > 0 && filled < Number.MAX_VALUE / 2 ? 'PARTIALLY_FILLED' : st, filledQty: filled < Number.MAX_VALUE / 2 ? String(filled) : '0' };
  };
  async openOrders(ext: string) {
    return this.collect((api) => api.reqAllOpenOrders(), [[EventName.openOrder, (_i, id: number, _c: Contract, o: IbOrder, s: any) => (o.account === ext ? this.orderRow(id, o, s?.status) : undefined)]], EventName.openOrderEnd);
  }
  async orderByClientId(ext: string, ref: string) {
    const open = (await this.openOrders(ext)).find((o) => o.clientOrderId === ref);
    if (open) return open;
    const done = (await this.collect((api) => api.reqCompletedOrders(true), [[EventName.completedOrder, (_i, _c: Contract, o: IbOrder, s: any) => (o.account === ext ? this.orderRow(Number((o as any).permId ?? 0), o, s?.status) : undefined)]], EventName.completedOrdersEnd)).find((o) => o.clientOrderId === ref);
    if (done) return done;
    const ex = (await this.executions(ext, new Date(Date.now() - 86400_000))).filter((e) => e.clientOrderId === ref);
    // Executions prove the order existed even when it is no longer listed.
    if (ex.length) return { brokerOrderId: ex[0].brokerOrderId, clientOrderId: ref, status: 'PARTIALLY_FILLED' as const, filledQty: String(ex.reduce((a, e) => a + Number(e.qty), 0)) };
    return null;
  }
  async executions(ext: string, since: Date): Promise<BrokerExecution[]> {
    const fees = new Map<string, string>();
    const rows = await this.collect((api, id) => api.reqExecutions(id, { acctCode: ext }), [
      [EventName.execDetails, (id, rid: number, _c: Contract, e: any) => (rid === id && e.acctNumber === ext ? e : undefined)],
      [EventName.commissionReport, (_id, c: any) => { fees.set(c.execId, String(c.commission)); return undefined; }],
    ], EventName.execDetailsEnd);
    await new Promise((r) => setTimeout(r, 250)); // commission reports follow the executions
    return rows.map((e: any) => ({ execId: e.execId, brokerOrderId: String(e.orderId), clientOrderId: e.orderRef || undefined, qty: String(e.shares), price: String(e.price), commission: fees.get(e.execId) ?? '0', at: parseIbTime(e.time) })).filter((e) => e.at >= since);
  }
  async place(ext: string, r: PlaceRequest): Promise<BrokerOrder> {
    await this.connect();
    const api = this.api!, id = this.nextId++;
    const contract: Contract = { conId: /^\d+$/.test(r.externalInstrumentId) ? Number(r.externalInstrumentId) : undefined, symbol: r.symbol, secType: SecType.STK, exchange: 'SMART', primaryExch: IB_EXCHANGE[r.mic], currency: r.currency };
    const order = { orderId: id, account: ext, action: r.side === 'BUY' ? OrderAction.BUY : OrderAction.SELL, totalQuantity: Number(r.qty), orderType: { MARKET: 'MKT', LIMIT: 'LMT', STOP: 'STP', STOP_LIMIT: 'STP LMT' }[r.type], tif: r.tif, lmtPrice: r.limitPrice ? Number(r.limitPrice) : undefined, auxPrice: r.stopPrice ? Number(r.stopPrice) : undefined, orderRef: r.clientOrderId, transmit: true, outsideRth: false } as unknown as IbOrder;
    return new Promise<BrokerOrder>((ok, no) => {
      const fin = (f: () => void) => { clearTimeout(t); api.off(EventName.orderStatus, onStatus); api.off(EventName.error, onErr); f(); };
      const onStatus = (oid: number, status: string, filled: number) => {
        if (oid !== id || status === 'PendingSubmit' || status === 'ApiPending') return;
        const st = STATUS[status];
        if (!st) return fin(() => no(new BrokerUncertain(`unknown IBKR status ${status}`)));
        if (st === 'REJECTED') return fin(() => no(new BrokerRejected('IBKR marked the order inactive')));
        fin(() => ok({ brokerOrderId: String(id), clientOrderId: r.clientOrderId, status: st === 'ACCEPTED' && filled > 0 ? 'PARTIALLY_FILLED' : st, filledQty: String(filled) }));
      };
      const onErr = (e: Error, code: number, oid: number) => { if (oid === id && REJECT_CODES.has(Number(code))) fin(() => no(new BrokerRejected(e.message, `IB_${code}`))); };
      const t = setTimeout(() => fin(() => no(new BrokerUncertain('no order status from IB Gateway'))), this.timeoutMs);
      api.on(EventName.orderStatus, onStatus);
      api.on(EventName.error, onErr);
      try { api.placeOrder(id, contract, order); } catch (e: any) { fin(() => no(new BrokerUncertain(e.message))); }
    });
  }
  async cancel(_ext: string, id: string) { await this.connect(); this.api!.cancelOrder(Number(id)); }
  async search(q: string): Promise<InstrumentHit[]> {
    const rows = await this.collect<any[]>((api, id) => api.reqMatchingSymbols(id, q), [[EventName.symbolSamples, (id, rid: number, l: any[]) => (rid === id ? l : undefined)]], EventName.symbolSamples);
    return rows.flat().filter((d) => d.contract?.secType === 'STK').slice(0, 20).map((d) => ({ symbol: d.contract.symbol, name: d.contract.description ?? d.contract.symbol, exchange: d.contract.primaryExch, mic: MIC_BY_IB[d.contract.primaryExch] ?? null, currency: d.contract.currency, type: 'STOCK', externalId: String(d.contract.conId), tradable: true }));
  }
}
/** "20261227 15:30:01 US/Eastern" or "20261227-15:30:01" (UTC). */
export function parseIbTime(s: string): Date {
  const m = /^(\d{4})(\d{2})(\d{2})[- ]+(\d{2}:\d{2}):(\d{2})\s*(.*)$/.exec(s);
  if (!m) return new Date();
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  if (!m[6]) return new Date(`${iso}T${m[4]}:${m[5]}Z`);
  return new Date(zoned(iso, m[4], m[6]).getTime() + Number(m[5]) * 1000);
}
