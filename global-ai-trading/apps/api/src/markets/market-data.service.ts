import { Injectable } from '@nestjs/common';
import { Exchange, Instrument, TradingEnv } from '@prisma/client';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { ExchangeCal } from '../domain/calendar.js';
import { D, Decimal } from '../domain/decimal.js';
import { simBars, simPrice, TIMEFRAMES } from '../domain/sim-price.js';
import { Settings } from '../settings/settings.service.js';
import { AlpacaData } from './alpaca-data.js';

export interface QuoteInfo { price: Decimal; bid: Decimal | null; ask: Decimal | null; source: string; status: string; at: Date; ageSec: number; spreadBps: number | null; conflict: boolean; adjusted: false }
export const US_MICS = ['XNAS', 'XNYS', 'ARCX', 'XASE', 'BATS'];
export const toCal = (e: Exchange): ExchangeCal => ({ mic: e.mic, timezone: e.timezone, open: e.open, close: e.close, breaks: e.breaks as any, weekend: e.weekend, holidays: e.holidays as any });

@Injectable()
export class MarketData {
  constructor(private db: Db, private vault: Vault, private settings: Settings) {}

  /** Built through a method so tests can replace the outside service. */
  async alpaca(): Promise<AlpacaData | null> {
    const s = await this.db.dataSource.findUnique({ where: { id: 'ALPACA_IEX' } });
    if (!s?.enabled || !s.connectionId) return null;
    const c = await this.db.brokerConnection.findUnique({ where: { id: s.connectionId } });
    if (!c || ['DELETED', 'DISABLED'].includes(c.status)) return null;
    const v = await this.vault.use(c.readSecretId ?? c.tradeSecretId, 'broker-sync', c.env);
    return new AlpacaData({ keyId: v.keyId, secretKey: v.secretKey });
  }

  private info(q: { price: any; bid: any; ask: any; sourceId: string; status: string; at: Date }, conflict = false): QuoteInfo {
    const bid = q.bid ? D(q.bid) : null, ask = q.ask ? D(q.ask) : null;
    return { price: D(q.price), bid, ask, source: q.sourceId, status: q.status, at: q.at, ageSec: Math.max(0, Math.round((Date.now() - q.at.getTime()) / 1000)), conflict, adjusted: false,
      spreadBps: bid && ask && bid.gt(0) ? Math.round(ask.minus(bid).div(ask.plus(bid).div(2)).mul(10_000).toNumber()) : null };
  }

  simQuote(i: Pick<Instrument, 'mic' | 'symbol' | 'simBase' | 'tickSize'>, now = Date.now()): QuoteInfo {
    if (!i.simBase) throw new AppError('NO_PRICE', 409, { source: 'SIM' });
    const mid = D(simPrice(`${i.mic}:${i.symbol}`, i.simBase, now).toFixed(8)), half = mid.mul(2).div(10_000);
    return { price: mid.toDecimalPlaces(4), bid: mid.minus(half).toDecimalPlaces(4), ask: mid.plus(half).toDecimalPlaces(4), source: 'SIM', status: 'SIMULATED', at: new Date(now), ageSec: 0, spreadBps: 4, conflict: false, adjusted: false };
  }

  /** Latest executable price for an environment. Simulated prices can never serve a paper or live account. */
  async quote(instrumentId: string, env: TradingEnv): Promise<QuoteInfo> {
    const i = await this.db.instrument.findUnique({ where: { id: instrumentId } });
    if (!i) throw notFound('instrument');
    if (env === 'SIMULATION') return this.simQuote(i);
    if (US_MICS.includes(i.mic)) await this.refreshAlpaca([i]);
    const rows = (await this.db.quote.findMany({ where: { instrumentId, status: { in: ['REALTIME', 'DELAYED'] } } })).filter((r) => r.sourceId !== 'SIM');
    if (!rows.length) throw new AppError('NO_PRICE', 409, { env });
    const order = new Map((await this.db.dataSource.findMany({ where: { enabled: true } })).map((s) => [s.id, s.priority]));
    const live = rows.filter((r) => order.has(r.sourceId)).sort((a, b) => order.get(a.sourceId)! - order.get(b.sourceId)!);
    if (!live.length) throw new AppError('NO_PRICE', 409, { env });
    const { autoMaxAgeSec, maxDivergencePct } = await this.settings.get('market.freshness');
    const fresh = live.filter((r) => Date.now() - r.at.getTime() < autoMaxAgeSec * 1000);
    const best = fresh[0] ?? live[0];
    const conflict = fresh.some((r) => D(r.price).minus(D(best.price)).abs().div(D(best.price)).mul(100).gt(maxDivergencePct));
    return this.info(best, conflict);
  }
  async refreshAlpaca(list: Instrument[]) {
    const src = await this.db.dataSource.findUnique({ where: { id: 'ALPACA_IEX' } });
    if (!src?.enabled || !src.connectionId) return;
    try {
      const api = await this.alpaca();
      if (!api) return;
      const by = new Map(list.map((i) => [i.symbol, i]));
      for (const s of await api.snapshots([...by.keys()])) {
        const data = { price: s.price, bid: s.bid, ask: s.ask, status: 'REALTIME', at: s.at, receivedAt: new Date() };
        const instrumentId = by.get(s.symbol)!.id;
        await this.db.quote.upsert({ where: { instrumentId_sourceId: { instrumentId, sourceId: 'ALPACA_IEX' } }, create: { instrumentId, sourceId: 'ALPACA_IEX', ...data }, update: data });
      }
      await this.db.dataSource.update({ where: { id: 'ALPACA_IEX' }, data: { lastOkAt: new Date(), lastError: null } });
    } catch (e: any) {
      await this.db.dataSource.update({ where: { id: 'ALPACA_IEX' }, data: { lastError: String(e?.code ?? e?.message).slice(0, 200) } });
    }
  }
  /** Reasons a price may not be used for an order. An empty list means usable. */
  async problems(q: QuoteInfo, env: TradingEnv, automated: boolean): Promise<string[]> {
    const p = await this.settings.get('market.freshness');
    const out: string[] = [];
    if (q.ageSec > (automated ? p.autoMaxAgeSec : p.manualMaxAgeSec)) out.push('STALE_PRICE');
    if (env === 'SIMULATION' ? q.status !== 'SIMULATED' : q.status !== 'REALTIME') out.push('PRICE_STATUS_NOT_EXECUTABLE');
    if (q.conflict) out.push('PRICE_CONFLICT');
    return out;
  }
  async bars(instrumentId: string, tf: string, count: number, env: TradingEnv, o: { adjusted?: boolean; source?: string } = {}) {
    if (!TIMEFRAMES[tf]) throw new AppError('BAD_TIMEFRAME', 422);
    const i = await this.db.instrument.findUnique({ where: { id: instrumentId } });
    if (!i) throw notFound('instrument');
    if (o.source === 'CSV') {
      const rows = await this.db.bar.findMany({ where: { instrumentId, sourceId: 'CSV', timeframe: tf }, orderBy: { at: 'desc' }, take: count });
      return { source: 'CSV', status: 'HISTORICAL', adjusted: !!o.adjusted, bars: rows.reverse().map((b) => { const k = o.adjusted && b.adjClose ? D(b.adjClose).div(D(b.close)).toNumber() : 1; return { at: b.at, open: +b.open * k, high: +b.high * k, low: +b.low * k, close: +b.close * k, volume: +b.volume }; }) };
    }
    if (env === 'SIMULATION') {
      if (!i.simBase) throw new AppError('NO_PRICE', 409);
      return { source: 'SIM', status: 'SIMULATED', adjusted: false, bars: simBars(`${i.mic}:${i.symbol}`, i.simBase, tf, count) };
    }
    const api = US_MICS.includes(i.mic) ? await this.alpaca() : null;
    if (!api) throw new AppError('NO_PRICE', 409, { env });
    const span = TIMEFRAMES[tf] * count * (tf === '1d' ? 1.6 : 5);
    const end = Date.now();
    const bars = (await api.bars(i.symbol, tf, new Date(end - span), !!o.adjusted)).filter((b) => b.at.getTime() + TIMEFRAMES[tf] <= end).slice(-count);
    return { source: 'ALPACA_IEX', status: 'REALTIME', adjusted: !!o.adjusted, bars };
  }
}
