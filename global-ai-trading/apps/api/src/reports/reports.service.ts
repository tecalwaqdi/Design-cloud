import { Injectable } from '@nestjs/common';
import { Prisma, TradingEnv } from '@prisma/client';
import ExcelJS from 'exceljs';
import { Books } from '../accounting/books.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { addDays, localTime, periodStart, zoned } from '../domain/calendar.js';
import { D, Decimal, ZERO } from '../domain/decimal.js';
import { Fx } from '../markets/fx.service.js';
import { Notifier } from '../notify/notifier.service.js';
import { Sender } from '../notify/sender.service.js';
import { Settings } from '../settings/settings.service.js';
import { Quant } from '../strategies/quant.client.js';

export type Period = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM';
export interface Filters { accountIds?: string[]; env?: TradingEnv; brokerId?: string; mic?: string; currency?: string; instrumentId?: string; strategyId?: string }
const UNIT = { DAILY: 'DAY', WEEKLY: 'WEEK', MONTHLY: 'MONTH', QUARTERLY: 'QUARTER', YEARLY: 'YEAR' } as const;
const ENV_AR: Record<string, string> = { SIMULATION: 'محاكاة محلية — أموال افتراضية', PAPER: 'حساب تجريبي لدى الوسيط — أموال افتراضية', LIVE: 'حساب حقيقي' };
const ENV_EN: Record<string, string> = { SIMULATION: 'Local simulation — virtual money', PAPER: 'Broker paper account — virtual money', LIVE: 'Real account' };

/** The most recent complete period, in the owner's time zone. */
export function lastPeriod(p: Exclude<Period, 'CUSTOM'>, tz: string, now = new Date()) {
  const to = periodStart(now, tz, UNIT[p]);
  return { from: periodStart(new Date(to.getTime() - 3600_000), tz, UNIT[p]), to };
}
export function nextRun(p: Exclude<Period, 'CUSTOM'>, tz: string, now = new Date()) {
  let d = localTime(periodStart(now, tz, UNIT[p]), tz).date;
  const start = periodStart(now, tz, UNIT[p]).getTime();
  for (let i = 0; i < 370; i++) { d = addDays(d, 1); const s = periodStart(zoned(d, '12:00', tz), tz, UNIT[p]); if (s.getTime() > start) return new Date(s.getTime() + 3600_000); }
  return new Date(now.getTime() + 86400_000);
}
const cell = (v: unknown) => { const s = String(v ?? ''); return /^[=+@\t\r]|^-(?!\d)/.test(s) ? `'${s}` : s; };

@Injectable()
export class Reports {
  constructor(private db: Db, private books: Books, private fx: Fx, private quant: Quant, private settings: Settings, private audit: Audit, private sender: Sender, private notify: Notifier) {}

  async build(from: Date, to: Date, f: Filters, scope: '*' | string[]) {
    const prof = await this.settings.get('general.profile'), cur: string = prof.reportingCurrency;
    const accounts = await this.db.account.findMany({ where: { duplicateOfId: null, env: f.env, connection: f.brokerId ? { brokerId: f.brokerId } : undefined, AND: [f.accountIds?.length ? { id: { in: f.accountIds } } : {}, scope === '*' ? {} : { id: { in: scope } }] }, include: { connection: true } });
    const ids = accounts.map((a) => a.id);
    const orderWhere: Prisma.OrderWhereInput = { accountId: { in: ids }, instrumentId: f.instrumentId, instrument: { mic: f.mic, currency: f.currency }, ...(f.strategyId ? { mandate: { strategyVersion: { strategyId: f.strategyId } } } : {}) };
    const ex = await this.db.execution.findMany({ where: { at: { gte: from, lt: to }, order: orderWhere }, include: { order: { include: { instrument: true, mandate: { include: { strategyVersion: { include: { strategy: true } } } } } } }, orderBy: { at: 'asc' } });
    const rate = new Map<string, { rate: Decimal; source: string; status: string; at: Date }>();
    const conv = async (v: Decimal, c: string) => { if (!rate.has(c)) rate.set(c, await this.fx.rate(c, cur)); return v.mul(rate.get(c)!.rate); };
    const base = new Map(accounts.map((a) => [a.id, a]));
    type Sum = { trades: number; realized: Decimal; fxEffect: Decimal; commission: Decimal; turnover: Decimal; dividends: Decimal; aiCost?: number };
    const zero = (): Sum => ({ trades: 0, realized: ZERO, fxEffect: ZERO, commission: ZERO, turnover: ZERO, dividends: ZERO });
    // Simulated, paper and real results are never added together.
    const envs = new Map<TradingEnv, { sum: Sum; by: Record<string, Map<string, Sum>> }>();
    const bucket = (env: TradingEnv) => { if (!envs.has(env)) envs.set(env, { sum: zero(), by: { account: new Map(), broker: new Map(), market: new Map(), currency: new Map(), instrument: new Map(), strategy: new Map() } }); return envs.get(env)!; };
    const rows = [];
    for (const e of ex) {
      const a = base.get(e.accountId)!, i = e.order.instrument, b = bucket(a.env);
      const gross = D(e.qty).mul(D(e.price)).mul(D(i.multiplier)).mul(D(i.priceUnit));
      const v = { realized: await conv(D(e.realizedAsset), e.currency), fxEffect: await conv(D(e.realizedFxBase), a.baseCurrency), commission: await conv(D(e.commission), e.currency), turnover: await conv(gross, e.currency) };
      const strat = e.order.mandate?.strategyVersion.strategy.name ?? 'يدوي';
      const keys: Record<string, string> = { account: a.name, broker: a.connection.brokerId, market: i.mic, currency: e.currency, instrument: `${i.symbol}@${i.mic}`, strategy: strat };
      for (const s of [b.sum, ...Object.entries(keys).map(([k, n]) => { const m = b.by[k]; if (!m.has(n)) m.set(n, zero()); return m.get(n)!; })]) { s.trades++; s.realized = s.realized.plus(v.realized); s.fxEffect = s.fxEffect.plus(v.fxEffect); s.commission = s.commission.plus(v.commission); s.turnover = s.turnover.plus(v.turnover); }
      rows.push({ at: e.at, env: a.env, account: a.name, side: e.order.side, symbol: i.symbol, mic: i.mic, qty: D(e.qty).toString(), price: D(e.price).toString(), currency: e.currency, commission: D(e.commission).toFixed(2), realized: D(e.realizedAsset).toFixed(2), strategy: strat, orderId: e.orderId });
    }
    for (const l of await this.db.ledgerEntry.findMany({ where: { accountId: { in: ids }, kind: { in: ['DIVIDEND', 'WITHHOLDING'] }, at: { gte: from, lt: to }, instrumentId: f.instrumentId } })) { const a = base.get(l.accountId)!; const s = bucket(a.env).sum; s.dividends = s.dividends.plus(await conv(D(l.amount), l.currency)); }
    const show = (s: Sum) => ({ trades: s.trades, realized: s.realized.toFixed(2), fxEffect: s.fxEffect.toFixed(2), dividends: s.dividends.toFixed(2), commission: s.commission.toFixed(2), turnover: s.turnover.toFixed(2), net: s.realized.plus(s.fxEffect).plus(s.dividends).toFixed(2) });
    const equity = [];
    for (const a of accounts) {
      const [s0, s1] = [(await this.db.equitySnapshot.findFirst({ where: { accountId: a.id, at: { lte: from } }, orderBy: { at: 'desc' } })) ?? (await this.db.equitySnapshot.findFirst({ where: { accountId: a.id, at: { gte: from } }, orderBy: { at: 'asc' } })), await this.db.equitySnapshot.findFirst({ where: { accountId: a.id, at: { lt: to } }, orderBy: { at: 'desc' } })];
      let dep = ZERO;
      if (s0) for (const d of await this.db.ledgerEntry.groupBy({ by: ['currency'], where: { accountId: a.id, kind: { in: ['DEPOSIT', 'ADJUST'] }, at: { gt: s0.at, lt: to } }, _sum: { amount: true } })) dep = dep.plus(D(d._sum.amount).mul((await this.fx.rate(d.currency, a.baseCurrency)).rate));
      if (s0 && s1) equity.push({ account: a.name, env: a.env, currency: a.baseCurrency, start: D(s0.equity).toFixed(2), end: D(s1.equity).toFixed(2), netDeposits: dep.toFixed(2), change: D(s1.equity).minus(D(s0.equity)).minus(dep).toFixed(2), startAt: s0.at, endAt: s1.at });
    }
    const at = { gte: from, lt: to };
    const acc = { OR: [{ accountId: { in: ids } }, ...(scope === '*' ? [{ accountId: null }] : [])] };
    const [ai, statuses, halts, jobFails, audits] = await Promise.all([
      this.db.aiUsage.aggregate({ where: { at }, _sum: { costUsd: true, inputTokens: true, outputTokens: true }, _count: true }),
      this.db.order.groupBy({ by: ['env', 'status'], where: { ...orderWhere, createdAt: at }, _count: true }), this.db.halt.findMany({ where: { activatedAt: at } }),
      this.db.jobRun.count({ where: { startedAt: at, status: 'FAILED' } }),
      this.db.auditEvent.groupBy({ by: ['action'], where: { at, ...acc, action: { in: ['order.canceled', 'order.approved', 'order.unknown', 'order.resolved_not_at_broker', 'account.broker_record_adopted', 'account.read_only', 'mandate.grant', 'mandate.revoke', 'halt.activate', 'halt.release', 'role.granted', 'role.revoked', 'role.update', 'user.invited', 'user.status', 'risk.limits_updated', 'mode.set', 'account.live_enabled'] } }, _count: true })]);
    const count = (l: string[]) => audits.filter((x) => l.some((p) => x.action.startsWith(p))).map((x) => ({ action: x.action, count: x._count }));
    return {
      currency: cur, timezone: prof.timezone, from, to, generatedAt: new Date(), filters: f,
      results: [...envs].map(([env, b]) => ({ env, label: ENV_AR[env], labelEn: ENV_EN[env], total: show(b.sum), breakdown: Object.fromEntries(Object.entries(b.by).map(([k, m]) => [k, [...m].map(([name, s]) => ({ name, ...show(s) }))])) })),
      equity, trades: rows.slice(0, 5000), tradesTruncated: rows.length > 5000, orders: statuses.map((s) => ({ env: s.env, status: s.status, count: s._count })),
      ai: { calls: ai._count, costUsd: Number(ai._sum.costUsd ?? 0).toFixed(4), inputTokens: ai._sum.inputTokens ?? 0, outputTokens: ai._sum.outputTokens ?? 0 },
      incidents: { halts: halts.map((h) => ({ at: h.activatedAt, scope: h.scope, cause: h.cause, reason: h.reason, releasedAt: h.releasedAt })), failedJobs: jobFails, unknownOrders: audits.find((x) => x.action === 'order.unknown')?._count ?? 0 },
      interventions: count(['order.canceled', 'order.approved', 'order.resolved', 'account.broker', 'account.read', 'halt.', 'mandate.revoke']), permissions: count(['role.', 'user.', 'mandate.grant', 'risk.limits', 'mode.set', 'account.live']),
      fxRates: [...rate].filter(([c]) => c !== cur).map(([c, r]) => ({ pair: `${c}/${cur}`, rate: r.rate.toFixed(6), source: r.source, status: r.status, at: r.at })),
    };
  }

  async create(i: { period: Period; from?: Date; to?: Date; filters: Filters; title?: string }, scope: '*' | string[], actor: string, traceId: string) {
    const tz = (await this.settings.get('general.profile')).timezone;
    const span = i.period === 'CUSTOM' || (i.from && i.to) ? { from: i.from!, to: i.to! } : lastPeriod(i.period, tz);
    if (!span.from || !span.to || span.from >= span.to) throw new AppError('BAD_PERIOD', 422);
    const data = await this.build(span.from, span.to, i.filters, scope);
    const day = (d: Date) => localTime(d, tz).date;
    const r = await this.db.report.create({ data: { title: i.title || `تقرير من ${day(span.from)} إلى ${day(new Date(span.to.getTime() - 1))}`, period: i.period, ...span, filters: i.filters as any, data: JSON.parse(JSON.stringify(data)), createdBy: actor } });
    await this.audit.log({ traceId, actor, action: 'report.create', target: r.id });
    return r;
  }

  async render(id: string, format: 'XLSX' | 'CSV' | 'PDF', locale: 'ar' | 'en'): Promise<{ name: string; type: string; body: Buffer }> {
    const r = await this.db.report.findUnique({ where: { id } });
    if (!r) throw notFound('report');
    const d = r.data as any, ar = locale === 'ar', t = (a: string, e: string) => (ar ? a : e);
    const when = (x: string) => { const l = localTime(new Date(x), d.timezone); return `${l.date} ${l.time}`; };
    const name = `report-${localTime(r.from, d.timezone).date}-${r.id.slice(-5)}`;
    const H = [t('البند', 'Item'), t('صفقات', 'Trades'), t('ربح الأصل المحقق', 'Realized asset result'), t('أثر الصرف', 'FX effect'), t('توزيعات', 'Dividends'), t('الصافي', 'Net'), t('منها عمولات', 'Fees included'), t('التداول', 'Turnover')];
    const sumRow = (n: string, s: any) => [n, String(s.trades), s.realized, s.fxEffect, s.dividends, s.net, s.commission, s.turnover];
    const DIM: Record<string, string> = { account: t('حسب الحساب', 'By account'), broker: t('حسب الوسيط', 'By broker'), market: t('حسب السوق', 'By market'), currency: t('حسب العملة', 'By currency'), instrument: t('حسب الأداة', 'By instrument'), strategy: t('حسب الاستراتيجية', 'By strategy') };
    const label = (x: any) => (ar ? x.label : x.labelEn);
    const tables: { title: string; headers: string[]; rows: string[][] }[] = [];
    for (const x of d.results) { tables.push({ title: `${t('صافي الأداء', 'Net performance')}: ${label(x)}`, headers: H, rows: [sumRow(t('الإجمالي', 'Total'), x.total)] }); for (const [k, l] of Object.entries(x.breakdown) as [string, any[]][]) tables.push({ title: `${DIM[k]} — ${label(x)}`, headers: H, rows: l.map((s) => sumRow(s.name, s)) }); }
    tables.push({ title: t('تغير قيمة المحافظ', 'Change in account value'), headers: [t('الحساب', 'Account'), t('البيئة', 'Environment'), t('العملة', 'Currency'), t('البداية', 'Start'), t('النهاية', 'End'), t('إيداعات', 'Deposits'), t('التغير', 'Change')], rows: d.equity.map((e: any) => [e.account, e.env, e.currency, e.start, e.end, e.netDeposits, e.change]) });
    tables.push({ title: t('حالات الأوامر', 'Order states'), headers: [t('البيئة', 'Environment'), t('الحالة', 'State'), t('العدد', 'Count')], rows: d.orders.map((o: any) => [o.env, o.status, String(o.count)]) });
    tables.push({ title: t('الأعطال والإيقافات', 'Incidents and stops'), headers: [t('الوقت', 'Time'), t('النطاق', 'Scope'), t('السبب', 'Reason')], rows: [...d.incidents.halts.map((h: any) => [when(h.at), h.scope, h.reason]), ['—', t('مهام فشلت', 'Failed jobs'), String(d.incidents.failedJobs)], ['—', t('أوامر مجهولة', 'Unknown orders'), String(d.incidents.unknownOrders)]] });
    tables.push({ title: t('التدخلات والصلاحيات', 'Interventions and rights'), headers: [t('الإجراء', 'Action'), t('العدد', 'Count')], rows: [...d.interventions, ...d.permissions].map((x: any) => [x.action, String(x.count)]) });
    tables.push({ title: t('أسعار الصرف المستخدمة', 'Exchange rates used'), headers: [t('الزوج', 'Pair'), t('السعر', 'Rate'), t('المصدر', 'Source'), t('الوقت', 'Time')], rows: d.fxRates.map((x: any) => [x.pair, x.rate, `${x.source}/${x.status}`, when(x.at)]) });
    const TH = [t('الوقت', 'Time'), t('البيئة', 'Environment'), t('الحساب', 'Account'), t('العملية', 'Side'), t('الرمز', 'Symbol'), t('البورصة', 'Exchange'), t('الكمية', 'Quantity'), t('السعر', 'Price'), t('العملة', 'Currency'), t('العمولة', 'Fee'), t('المحقق', 'Realized'), t('الاستراتيجية', 'Strategy')];
    const trades: string[][] = d.trades.map((x: any) => [when(x.at), x.env, x.account, x.side === 'BUY' ? t('شراء', 'Buy') : t('بيع', 'Sell'), x.symbol, x.mic, x.qty, x.price, x.currency, x.commission, x.realized, x.strategy]);
    const virtual = d.results.length > 0 && d.results.every((x: any) => x.env !== 'LIVE');
    const banner = virtual ? t('نتائج افتراضية: لا أموال حقيقية', 'Virtual results: no real money') : '';

    if (format === 'CSV') {
      const line = (l: string[]) => l.map((v) => `"${cell(v).replace(/"/g, '""')}"`).join(',');
      return { name: `${name}.csv`, type: 'text/csv; charset=utf-8', body: Buffer.from('\uFEFF' + [line(TH), ...trades.map(line)].join('\r\n')) };
    }
    if (format === 'PDF') {
      const body = await this.quant.pdf({ title: r.title, subtitle: `${when(d.from)} – ${when(d.to)} (${d.timezone})`, banner, rtl: ar, footer: 'Global AI Trading',
        facts: [[t('عملة التقرير', 'Report currency'), d.currency], [t('كلفة الذكاء الاصطناعي بالدولار', 'AI cost in USD'), d.ai.costUsd], [t('عدد استدعاءات الذكاء الاصطناعي', 'AI calls'), String(d.ai.calls)]], tables: [...tables.filter((x) => x.rows.length), { title: t('آخر الصفقات', 'Latest trades'), headers: TH, rows: trades.slice(-60) }] });
      return { name: `${name}.pdf`, type: 'application/pdf', body };
    }
    const wb = new ExcelJS.Workbook();
    const add = (n: string, headers: string[], rows: string[][], w = 18) => {
      const s = wb.addWorksheet(n.replace(/[[\]*?:/\\]/g, ' ').slice(0, 31), { views: [{ rightToLeft: ar, state: 'frozen', ySplit: 1 }] });
      s.addRow(headers).font = { bold: true };
      for (const row of rows) s.addRow(row.map((v) => (/^-?\d{1,14}(\.\d+)?$/.test(v) && !/^0\d/.test(v) ? Number(v) : v)));
      headers.forEach((_h, k) => (s.getColumn(k + 1).width = w));
    };
    const sum = tables.flatMap((x) => [[x.title], x.headers, ...x.rows, []]);
    add(t('الملخص', 'Summary'), [r.title, `${when(d.from)} – ${when(d.to)}`, d.currency, banner], sum, 22);
    add(t('الصفقات', 'Trades'), TH, trades);
    return { name: `${name}.xlsx`, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', body: Buffer.from(await wb.xlsx.writeBuffer()) };
  }

  async runSchedules() {
    const tz = (await this.settings.get('general.profile')).timezone;
    let n = 0;
    for (const s of await this.db.reportSchedule.findMany({ where: { enabled: true, nextRunAt: { lte: new Date() } } })) {
      const claimed = await this.db.reportSchedule.updateMany({ where: { id: s.id, nextRunAt: s.nextRunAt }, data: { nextRunAt: nextRun(s.period as any, tz), lastRunAt: new Date() } });
      if (!claimed.count) continue;
      const r = await this.create({ period: s.period as Period, filters: s.filters as Filters, title: s.name }, '*', 'svc:scheduler', `report-${s.id}-${Date.now()}`);
      const file = await this.render(r.id, s.format as any, 'ar');
      await this.notify.emit('report.ready', { title: r.title }, { link: `/reports?id=${r.id}` });
      for (const c of await this.db.notificationChannel.findMany({ where: { id: { in: s.channelIds }, enabled: true, kind: 'EMAIL' } })) await this.sender.deliver(c, { title: r.title, body: 'التقرير مرفق.', titleEn: r.title, bodyEn: 'The report is attached.', link: `/reports?id=${r.id}` }, [{ filename: file.name, content: file.body }]);
      n++;
    }
    return n;
  }
}
