import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { XMLParser } from 'fast-xml-parser';
import { Brokers } from '../brokers/registry.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { session } from '../domain/calendar.js';
import { D } from '../domain/decimal.js';
import { TIMEFRAMES } from '../domain/sim-price.js';
import { cleanUntrusted, scanUntrusted } from '../domain/untrusted.js';
import { Notifier } from '../notify/notifier.service.js';
import { Settings } from '../settings/settings.service.js';
import { Books } from '../accounting/books.service.js';
import { MarketData, QuoteInfo, toCal, US_MICS } from './market-data.service.js';
import { assertPublicUrl } from './safe-url.js';

const showQuote = (q: QuoteInfo | null) => q && { ...q, price: q.price.toString(), bid: q.bid?.toString() ?? null, ask: q.ask?.toString() ?? null };

@Injectable()
export class Catalog {
  constructor(private db: Db, private md: MarketData, private brokers: Brokers, private audit: Audit, private notify: Notifier, private settings: Settings, private books: Books) {}

  async exchanges(tz: string) {
    const now = new Date();
    return (await this.db.exchange.findMany({ orderBy: [{ region: 'asc' }, { mic: 'asc' }] })).map((e) => {
      const s = session(toCal(e), now);
      return { ...e, session: s, nextOpenUser: s.nextOpen ? new Intl.DateTimeFormat('en-GB', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' }).format(s.nextOpen) : null };
    });
  }
  async search(q: { q?: string; mic?: string; type?: string; ids?: string[]; take?: number }) {
    const like = (s: string) => ({ contains: s, mode: 'insensitive' as const });
    const where: Prisma.InstrumentWhereInput = { mic: q.mic || undefined, type: q.type || undefined, id: q.ids ? { in: q.ids } : undefined, ...(q.q ? { OR: [{ symbol: like(q.q) }, { name: like(q.q) }, { nameAr: like(q.q) }, { isin: like(q.q) }] } : {}) };
    const rows = await this.db.instrument.findMany({ where, include: { exchange: { select: { name: true, nameAr: true, code: true, timezone: true, country: true } } }, orderBy: [{ tradable: 'desc' }, { symbol: 'asc' }], take: Math.min(q.take ?? 50, 200) });
    // The same symbol on two exchanges is two different products; the list says so.
    const same = new Set((await this.db.instrument.groupBy({ by: ['symbol'], where: { symbol: { in: rows.map((r) => r.symbol) } }, _count: true, having: { symbol: { _count: { gt: 1 } } } })).map((g) => g.symbol));
    return rows.map((r) => ({ ...r, ambiguousSymbol: same.has(r.symbol) }));
  }
  async quotes(ids: string[], env: 'SIMULATION' | 'PAPER' | 'LIVE') {
    return Promise.all(ids.slice(0, 60).map(async (id) => {
      try { const q = await this.md.quote(id, env); return { instrumentId: id, quote: showQuote(q), problems: await this.md.problems(q, env, true) }; }
      catch (e: any) { return { instrumentId: id, quote: null, problems: [e?.code ?? 'NO_PRICE'] }; }
    }));
  }

  // ── Products from a broker ──
  async brokerSearch(connectionId: string, q: string) {
    const c = await this.db.brokerConnection.findUnique({ where: { id: connectionId } });
    if (!c) throw notFound('connection');
    try { return await (await this.brokers.adapter(c, 'read', c.env)).search(q); }
    catch (e: any) { if (e instanceof AppError) throw e; throw new AppError('BROKER_UNREACHABLE', 502, String(e?.message).slice(0, 200)); }
  }
  async addFromBroker(connectionId: string, externalId: string, q: string, actor: string, traceId: string) {
    const hit = (await this.brokerSearch(connectionId, q)).find((h) => h.externalId === externalId);
    if (!hit) throw notFound('instrument');
    if (!hit.mic) throw new AppError('EXCHANGE_NOT_MAPPED', 422, hit.exchange);
    const c = await this.db.brokerConnection.findUniqueOrThrow({ where: { id: connectionId } });
    const ex = await this.db.exchange.findUnique({ where: { mic: hit.mic } });
    if (!ex) throw new AppError('EXCHANGE_NOT_MAPPED', 422, hit.mic);
    const i = await this.db.instrument.upsert({ where: { mic_symbol_type: { mic: hit.mic, symbol: hit.symbol, type: hit.type } }, update: {}, create: { mic: hit.mic, symbol: hit.symbol, name: hit.name, type: hit.type, currency: hit.currency, tradable: hit.tradable, blockReason: hit.tradable ? null : 'غير متاح للتداول لدى الوسيط' } });
    await this.db.brokerInstrument.upsert({ where: { brokerId_instrumentId: { brokerId: c.brokerId, instrumentId: i.id } }, create: { brokerId: c.brokerId, instrumentId: i.id, externalId }, update: { externalId } });
    await this.audit.log({ traceId, actor, action: 'instrument.mapped', target: i.id, data: hit });
    return i;
  }

  // ── Historical files ──
  /** Imports licensed bars: date,open,high,low,close,volume[,adj_close]. The whole file is refused if one row is wrong. */
  async importCsv(i: { instrumentId: string; timeframe: string; csv: string; license: string }, actor: string, traceId: string) {
    if (!TIMEFRAMES[i.timeframe]) throw new AppError('BAD_TIMEFRAME', 422);
    if (!(await this.db.instrument.findUnique({ where: { id: i.instrumentId } }))) throw notFound('instrument');
    const lines = i.csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
    const head = (lines.shift() ?? '').toLowerCase().split(',').map((x) => x.trim());
    const col = (n: string[]) => head.findIndex((h) => n.includes(h));
    const at = col(['date', 'time', 'at', 'timestamp']), [o, h, l, c, v] = ['open', 'high', 'low', 'close', 'volume'].map((n) => col([n])), adj = col(['adj_close', 'adj close', 'adjclose']);
    if ([at, o, h, l, c, v].some((x) => x < 0)) throw new AppError('CSV_COLUMNS', 422, 'date,open,high,low,close,volume');
    if (!lines.length || lines.length > 200_000) throw new AppError('CSV_SIZE', 422);
    let prev = 0;
    const rows = lines.map((line, n) => {
      const f = line.split(',').map((x) => x.trim()), t = new Date(/^\d{4}-\d{2}-\d{2}$/.test(f[at]) ? `${f[at]}T00:00:00Z` : f[at]).getTime();
      const num = [o, h, l, c, v].map((k) => Number(f[k]));
      const bad = !Number.isFinite(t) ? 'date' : num.some((x) => !Number.isFinite(x) || x < 0) || num[3] <= 0 ? 'number' : num[1] < Math.max(num[0], num[3]) || num[2] > Math.min(num[0], num[3]) ? 'high/low' : t <= prev ? 'order' : t > Date.now() ? 'future' : null;
      if (bad) throw new AppError('CSV_ROW', 422, { row: n + 2, problem: bad });
      prev = t;
      return { instrumentId: i.instrumentId, sourceId: 'CSV', timeframe: i.timeframe, at: new Date(t), open: f[o], high: f[h], low: f[l], close: f[c], volume: f[v], adjClose: adj >= 0 && f[adj] ? f[adj] : null, license: i.license };
    });
    await this.db.$transaction(async (tx) => {
      await tx.bar.deleteMany({ where: { instrumentId: i.instrumentId, sourceId: 'CSV', timeframe: i.timeframe, at: { gte: rows[0].at, lte: rows[rows.length - 1].at } } });
      for (let k = 0; k < rows.length; k += 5000) await tx.bar.createMany({ data: rows.slice(k, k + 5000) });
    }, { timeout: 120_000 });
    await this.audit.log({ traceId, actor, action: 'bars.import', target: i.instrumentId, data: { rows: rows.length, timeframe: i.timeframe, license: i.license } });
    return { rows: rows.length, from: rows[0].at, to: rows[rows.length - 1].at };
  }

  // ── Alerts and quotes job ──
  async tick() {
    const env = 'SIMULATION' as const;
    const held = await this.db.position.findMany({ where: { qty: { not: 0 } }, select: { instrumentId: true, account: { select: { env: true } } } });
    const alerts = await this.db.priceAlert.findMany({ where: { triggeredAt: null } });
    const watch = (await this.db.watchlist.findMany()).flatMap((w) => w.instrumentIds);
    const mandated = (await this.db.mandate.findMany({ where: { status: 'ACTIVE', env: { not: env } }, select: { instrumentIds: true } })).flatMap((m) => m.instrumentIds);
    const live = await this.db.instrument.findMany({ where: { mic: { in: US_MICS }, type: { in: ['STOCK', 'ETF'] }, id: { in: [...new Set([...held.filter((h) => h.account.env !== env).map((h) => h.instrumentId), ...watch, ...alerts.map((a) => a.instrumentId), ...mandated])] } }, take: 200 });
    if (live.length) await this.md.refreshAlpaca(live);
    const real = !!(await this.md.alpaca().catch(() => null));
    let fired = 0;
    for (const a of alerts) {
      const q = await this.md.quote(a.instrumentId, real ? 'PAPER' : env).catch(() => this.md.quote(a.instrumentId, env).catch(() => null));
      if (!q || q.ageSec > 300 || !(a.op === 'ABOVE' ? q.price.gte(D(a.price)) : q.price.lte(D(a.price)))) continue;
      const r = await this.db.priceAlert.updateMany({ where: { id: a.id, triggeredAt: null }, data: { triggeredAt: new Date() } });
      if (!r.count) continue;
      fired++;
      const i = await this.db.instrument.findUnique({ where: { id: a.instrumentId } });
      await this.notify.emit('price.alert', { symbol: `${i?.symbol}@${i?.mic}`, price: `${q.price} (${q.source}/${q.status})` }, { link: `/markets?id=${a.instrumentId}` });
    }
    return { refreshed: live.length, fired };
  }

  // ── Exchange rates and corporate actions ──
  async setFx(i: { base: string; quote: string; rate: string; source: string }, actor: string, traceId: string) {
    if (i.base === i.quote || !D(i.rate).gt(0)) throw new AppError('BAD_RATE', 422);
    const inverse = await this.db.fxRate.findUnique({ where: { base_quote: { base: i.quote, quote: i.base } } });
    const [base, quote, rate] = inverse ? [i.quote, i.base, D(1).div(D(i.rate)).toFixed(10)] : [i.base, i.quote, i.rate];
    const data = { rate, source: i.source, status: 'OWNER_ENTERED', at: new Date() };
    const r = await this.db.fxRate.upsert({ where: { base_quote: { base, quote } }, create: { base, quote, ...data }, update: data });
    await this.audit.log({ traceId, actor, action: 'fx.set', target: `${base}${quote}`, data: i });
    return r;
  }
  async addCorporateAction(i: { instrumentId: string; kind: 'SPLIT' | 'DIVIDEND'; ratio?: string; amount?: string; withholdingPct?: string; exDate: string; source: string }, actor: string, traceId: string) {
    if (i.kind === 'SPLIT' ? !D(i.ratio).gt(0) : !D(i.amount).gt(0)) throw new AppError('BAD_CORPORATE_ACTION', 422);
    const r = await this.db.corporateAction.create({ data: { instrumentId: i.instrumentId, kind: i.kind, ratio: i.ratio, amount: i.amount, withholdingPct: i.withholdingPct ?? '0', exDate: new Date(i.exDate), source: i.source } });
    await this.audit.log({ traceId, actor, action: 'corporate_action.add', target: r.id, data: i });
    return r;
  }
  async applyDueActions() {
    let n = 0;
    for (const a of await this.db.corporateAction.findMany({ where: { appliedAt: null, exDate: { lte: new Date() } } })) n += await this.books.applyCorporateAction(a.id);
    return n;
  }

  // ── News ──
  /** Stored as untrusted text, marked when it looks like an instruction to a machine. */
  async addNews(i: { source: string; title: string; body: string; url?: string | null; symbols: string[]; publishedAt: Date }) {
    const flags = scanUntrusted(`${i.title}\n${i.body}`);
    const title = cleanUntrusted(i.title, 300);
    if (await this.db.newsItem.count({ where: { source: i.source, title, publishedAt: i.publishedAt } })) return null;
    return this.db.newsItem.create({ data: { source: i.source, title, body: cleanUntrusted(i.body, 4000), url: i.url && /^https?:\/\//.test(i.url) ? i.url.slice(0, 500) : null, symbols: i.symbols, publishedAt: i.publishedAt, suspicious: flags.length > 0, flags } });
  }
  async fetchFeeds(fetcher: typeof fetch = fetch) {
    const { feeds } = await this.settings.get('news.feeds');
    const known = (await this.db.instrument.findMany({ select: { symbol: true }, distinct: ['symbol'] })).map((x) => x.symbol).filter((s) => /^[A-Z]{3,5}$/.test(s));
    let added = 0;
    const errors: string[] = [];
    for (const f of feeds as { name: string; url: string }[]) {
      try {
        await assertPublicUrl(f.url);
        const r = await fetcher(f.url, { redirect: 'error', signal: AbortSignal.timeout(15_000), headers: { accept: 'application/rss+xml, application/atom+xml, text/xml' } });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const xml = (await r.text()).slice(0, 2_000_000);
        const doc = new XMLParser({ ignoreAttributes: false, processEntities: false }).parse(xml);
        const items = [doc?.rss?.channel?.item ?? doc?.feed?.entry ?? []].flat().slice(0, 50);
        const text = (v: any) => String(typeof v === 'object' ? (v?.['#text'] ?? '') : (v ?? ''));
        for (const it of items) {
          const title = text(it.title), body = text(it.description ?? it.summary ?? it.content), at = new Date(text(it.pubDate ?? it.updated ?? it.published));
          if (!title || Number.isNaN(at.getTime())) continue;
          const words = new Set(`${title} ${body}`.match(/\b[A-Z]{3,5}\b/g) ?? []);
          if (await this.addNews({ source: f.name, title, body, url: text(it.link?.['@_href'] ?? it.link), symbols: known.filter((s) => words.has(s)), publishedAt: at })) added++;
        }
      } catch (e: any) { errors.push(`${f.name}: ${e?.code ?? e?.message}`); }
    }
    if (errors.length && errors.length === feeds.length) throw new AppError('FEEDS_FAILED', 502, errors);
    return { added, errors };
  }
}
