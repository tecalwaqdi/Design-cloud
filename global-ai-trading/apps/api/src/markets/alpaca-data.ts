import { z } from 'zod';
import type { Fetch } from '../brokers/adapters/alpaca.adapter.js';
import { AppError } from '../core/errors.js';
/** Alpaca market data. The free IEX feed shows one venue only, so prices can differ from the consolidated tape. */
const HOST = 'https://data.alpaca.markets';
const zSnap = z.object({ latestTrade: z.object({ t: z.string(), p: z.number() }).nullish(), latestQuote: z.object({ t: z.string(), ap: z.number(), bp: z.number() }).nullish() }).loose();
const zBars = z.object({ bars: z.record(z.string(), z.array(z.object({ t: z.string(), o: z.number(), h: z.number(), l: z.number(), c: z.number(), v: z.number() }).loose())).nullish(), next_page_token: z.string().nullish() });
export class AlpacaData {
  constructor(private creds: { keyId: string; secretKey: string }, private fetcher: Fetch = fetch as unknown as Fetch) {}
  private async get(path: string) {
    let r;
    try { r = await this.fetcher(HOST + path, { method: 'GET', signal: AbortSignal.timeout(10_000), headers: { 'APCA-API-KEY-ID': this.creds.keyId, 'APCA-API-SECRET-KEY': this.creds.secretKey } }); }
    catch { throw new AppError('DATA_SOURCE_DOWN', 503); }
    if (r.status !== 200) throw new AppError(r.status === 401 || r.status === 403 ? 'DATA_SOURCE_AUTH' : 'DATA_SOURCE_DOWN', 503, { status: r.status });
    return JSON.parse(await r.text());
  }
  async snapshots(symbols: string[]) {
    const j = z.record(z.string(), zSnap.nullable()).parse(await this.get(`/v2/stocks/snapshots?feed=iex&symbols=${encodeURIComponent(symbols.join(','))}`));
    return Object.entries(j).flatMap(([symbol, s]) => {
      if (!s?.latestTrade) return [];
      const q = s.latestQuote, two = !!q && q.ap > 0 && q.bp > 0;
      // The older of trade and quote would hide staleness, so the newest real observation is used and labelled.
      const at = new Date(two && q!.t > s.latestTrade.t ? q!.t : s.latestTrade.t);
      return [{ symbol, price: two && q!.t > s.latestTrade.t ? (q!.ap + q!.bp) / 2 : s.latestTrade.p, bid: two ? q!.bp : null, ask: two ? q!.ap : null, at }];
    });
  }
  async bars(symbol: string, tf: string, start: Date, adjusted: boolean) {
    const frame = { '1m': '1Min', '5m': '5Min', '15m': '15Min', '1h': '1Hour', '1d': '1Day' }[tf];
    const out: { at: Date; open: number; high: number; low: number; close: number; volume: number }[] = [];
    let token = '';
    for (let i = 0; i < 10; i++) {
      const j = zBars.parse(await this.get(`/v2/stocks/bars?feed=iex&symbols=${encodeURIComponent(symbol)}&timeframe=${frame}&limit=10000&start=${start.toISOString()}&adjustment=${adjusted ? 'all' : 'raw'}${token ? `&page_token=${encodeURIComponent(token)}` : ''}`));
      out.push(...(j.bars?.[symbol] ?? []).map((b) => ({ at: new Date(b.t), open: b.o, high: b.h, low: b.l, close: b.c, volume: b.v })));
      if (!j.next_page_token) break;
      token = j.next_page_token;
    }
    return out;
  }
}
