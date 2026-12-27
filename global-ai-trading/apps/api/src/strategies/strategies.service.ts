import { Injectable } from '@nestjs/common';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { canonical, sha256 } from '../domain/crypto.js';
import { MarketData } from '../markets/market-data.service.js';
import { Quant } from './quant.client.js';

@Injectable()
export class Strategies {
  constructor(private db: Db, private audit: Audit, private quant: Quant, private md: MarketData) {}

  async create(i: { name: string; description?: string; rules: any }, actor: string, traceId: string) {
    await this.quant.validate(i.rules);
    const s = await this.db.strategy.create({ data: { name: i.name, description: i.description ?? '', createdBy: actor, versions: { create: { version: 1, rules: i.rules, contentHash: sha256(canonical(i.rules)), createdBy: actor } } }, include: { versions: true } });
    await this.audit.log({ traceId, actor, action: 'strategy.create', target: s.id, data: { name: s.name } });
    return s;
  }
  /** Rules are never edited in place. A change makes a new draft that needs its own test and approval. */
  async addVersion(strategyId: string, rules: any, actor: string, traceId: string) {
    await this.quant.validate(rules);
    const contentHash = sha256(canonical(rules));
    return this.db.$transaction(async (tx) => {
      const last = await tx.strategyVersion.findFirst({ where: { strategyId }, orderBy: { version: 'desc' } });
      if (!last) throw notFound('strategy');
      if (last.contentHash === contentHash) return last;
      const v = await tx.strategyVersion.create({ data: { strategyId, version: last.version + 1, rules, contentHash, createdBy: actor } });
      await this.audit.log({ traceId, actor, action: 'strategy.version', target: v.id, data: { strategyId, version: v.version, contentHash } }, tx);
      return v;
    });
  }
  async copy(strategyId: string, name: string, actor: string, traceId: string) {
    const s = await this.db.strategy.findUnique({ where: { id: strategyId }, include: { versions: { orderBy: { version: 'desc' }, take: 1 } } });
    if (!s) throw notFound('strategy');
    return this.create({ name, description: s.description, rules: s.versions[0].rules }, actor, traceId);
  }
  async rollback(versionId: string, actor: string, traceId: string) {
    const v = await this.db.strategyVersion.findUniqueOrThrow({ where: { id: versionId } });
    return this.addVersion(v.strategyId, v.rules, actor, traceId);
  }

  async backtest(i: { versionId: string; instrumentId: string; bars?: number; source?: 'SIM' | 'CSV' | 'ALPACA'; benchmarkId?: string; reportCurrency?: string; params?: any }, actor: string, traceId: string) {
    const v = await this.db.strategyVersion.findUnique({ where: { id: i.versionId } });
    if (!v) throw notFound('version');
    const tf = (v.rules as any).timeframe, n = Math.min(i.bars ?? 1500, 20_000);
    const load = (id: string) => (i.source === 'CSV' ? this.md.bars(id, tf, n, 'SIMULATION', { source: 'CSV', adjusted: true }) : i.source === 'ALPACA' ? this.md.bars(id, tf, n, 'PAPER', { adjusted: true }) : this.md.bars(id, tf, n, 'SIMULATION'));
    const row = await this.db.backtest.create({ data: { strategyVersionId: v.id, contentHash: v.contentHash, instrumentId: i.instrumentId, params: { ...(i.params ?? {}), source: i.source ?? 'SIM', benchmarkId: i.benchmarkId, reportCurrency: i.reportCurrency } as any, status: 'RUNNING', createdBy: actor } });
    try {
      const data = await load(i.instrumentId);
      const divs = await this.db.corporateAction.findMany({ where: { instrumentId: i.instrumentId, kind: 'DIVIDEND' } });
      const fx = i.reportCurrency ? await this.fxSeries(i.instrumentId, i.reportCurrency, data.bars, load) : undefined;
      const iso = (l: any[]) => l.map((b) => ({ ...b, at: b.at.toISOString() }));
      const result = await this.quant.backtest({ rules: v.rules, bars: iso(data.bars), benchmark: i.benchmarkId ? iso((await load(i.benchmarkId)).bars) : undefined,
        params: { ...(i.params ?? {}), fx, dividends: data.adjusted ? [] : divs.map((d) => ({ at: d.exDate.toISOString(), amount: Number(d.amount), withholdingPct: Number(d.withholdingPct) })) } });
      result.assumptions = { ...result.assumptions, reportCurrency: i.reportCurrency ?? null, trainPct: i.params?.trainPct ?? 50, validatePct: i.params?.validatePct ?? 25 };
      result.data = { source: data.source, status: data.status, adjusted: data.adjusted, bars: data.bars.length };
      const done = await this.db.backtest.update({ where: { id: row.id }, data: { status: 'DONE', result } });
      if (v.status === 'DRAFT') await this.db.strategyVersion.updateMany({ where: { id: v.id, status: 'DRAFT' }, data: { status: 'TESTED', testedAt: new Date() } });
      await this.audit.log({ traceId, actor, action: 'strategy.backtest', target: v.id, data: { backtest: row.id, netOutOfSample: result.segments.test.netReturnPct, source: data.source } });
      return done;
    } catch (e: any) {
      await this.db.backtest.update({ where: { id: row.id }, data: { status: 'FAILED', error: String(e?.detail ?? e?.code ?? e?.message).slice(0, 500) } });
      throw e;
    }
  }
  /** One rate per bar, each known at the time of that bar. A single rate of today would hide the currency effect. */
  private async fxSeries(instrumentId: string, to: string, bars: { at: Date }[], load: (id: string) => Promise<{ bars: { at: Date; close: number }[] }>) {
    const from = (await this.db.instrument.findUniqueOrThrow({ where: { id: instrumentId } })).currency;
    if (from === to) return undefined;
    const l = await this.db.instrument.findMany({ where: { type: 'FX' } }), is = (a: string, b: string) => l.find((x) => (x.spec as any).base === a && (x.spec as any).quote === b);
    const direct = is(from, to), pair = direct ?? is(to, from), rates = pair ? (await load(pair.id).catch(() => ({ bars: [] }))).bars : [];
    let k = -1;
    const out = bars.map((b) => { while (k + 1 < rates.length && rates[k + 1].at <= b.at) k++; return k < 0 ? null : direct ? rates[k].close : 1 / rates[k].close; });
    if (out.includes(null)) throw new AppError('NO_FX_HISTORY', 409, { from, to });
    return out as number[];
  }
  async approve(versionId: string, actor: string, traceId: string) {
    const v = await this.db.strategyVersion.findUnique({ where: { id: versionId } });
    if (!v) throw notFound('version');
    if (v.status !== 'TESTED' || !(await this.db.backtest.count({ where: { strategyVersionId: v.id, contentHash: v.contentHash, status: 'DONE' } }))) throw new AppError('VERSION_NOT_TESTED', 409, { status: v.status });
    return this.db.$transaction(async (tx) => {
      const r = await tx.strategyVersion.update({ where: { id: versionId }, data: { status: 'APPROVED', approvedAt: new Date(), approvedBy: actor } });
      await this.audit.log({ traceId, actor, action: 'strategy.approve', target: versionId, data: { contentHash: v.contentHash } }, tx);
      return r;
    });
  }
  async retire(versionId: string, actor: string, traceId: string) {
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      const r = await tx.strategyVersion.update({ where: { id: versionId }, data: { status: 'RETIRED' } });
      await this.audit.log({ traceId, actor, action: 'strategy.retire', target: versionId }, tx);
      return r;
    });
  }
}
