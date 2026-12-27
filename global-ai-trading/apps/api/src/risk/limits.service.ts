import { Injectable } from '@nestjs/common';
import { Books } from '../accounting/books.service.js';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Mode, MODES } from '../domain/modes.js';
import { D } from '../domain/decimal.js';
import { Halts } from '../halt/halt.service.js';
import { Notifier } from '../notify/notifier.service.js';

export interface LimitsInput {
  resetTimezone: string; capital: string; maxOrderValue: string; maxPositionValue: string; maxGrossExposure: string; maxConcentrationPct: string; maxOpenOrders: number; maxOrdersPerDay: number;
  maxDailyLoss: string; maxWeeklyLoss: string; maxMonthlyLoss: string; maxDrawdownPct: string; maxSpreadBps: number; maxSlippageBps: number; allowInstruments: string[]; blockInstruments: string[];
  tradeFrom: string | null; tradeTo: string | null; allowShort: boolean; allowMargin: boolean;
}
const HIGHER_IS_LOOSER = ['capital', 'maxOrderValue', 'maxPositionValue', 'maxGrossExposure', 'maxConcentrationPct', 'maxOpenOrders', 'maxOrdersPerDay', 'maxDailyLoss', 'maxWeeklyLoss', 'maxMonthlyLoss', 'maxDrawdownPct', 'maxSpreadBps', 'maxSlippageBps'] as const;

@Injectable()
export class RiskLimitsService {
  constructor(private db: Db, private audit: Audit) {}

  /** Which changes let the account take more risk. Those need a fresh sign-in from the owner. */
  loosened(cur: any, next: LimitsInput): string[] {
    const out: string[] = HIGHER_IS_LOOSER.filter((k) => D((next as any)[k]).gt(D(cur[k])));
    if (next.allowShort && !cur.allowShort) out.push('allowShort');
    if (next.allowMargin && !cur.allowMargin) out.push('allowMargin');
    if (cur.blockInstruments.some((x: string) => !next.blockInstruments.includes(x))) out.push('blockInstruments');
    if (cur.allowInstruments.length && (!next.allowInstruments.length || next.allowInstruments.some((x) => !cur.allowInstruments.includes(x)))) out.push('allowInstruments');
    if (cur.tradeFrom !== next.tradeFrom || cur.tradeTo !== next.tradeTo) out.push('tradeWindow');
    // Moving the reset zone moves the start of the day, which could clear a loss that was already counted.
    if (cur.resetTimezone !== next.resetTimezone) out.push('resetTimezone');
    return out;
  }
  async update(accountId: string, next: LimitsInput, steppedUp: boolean, actor: string, traceId: string) {
    const a = await this.db.account.findUnique({ where: { id: accountId }, include: { limits: true } });
    if (!a?.limits) throw notFound('limits');
    // No connected path has tested shorting or margin, so the switch exists but cannot be turned on.
    if (next.allowShort || next.allowMargin) throw new AppError('SHORT_AND_MARGIN_UNAVAILABLE', 422);
    if (!!next.tradeFrom !== !!next.tradeTo) throw new AppError('TRADE_WINDOW_INCOMPLETE', 422);
    const up = this.loosened(a.limits, next);
    if (up.length && !steppedUp) throw new AppError('STEP_UP_REQUIRED', 401, { loosened: up });
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      const r = await tx.riskLimits.update({ where: { accountId }, data: { ...next, version: { increment: 1 }, approvedBy: actor } });
      await this.audit.log({ traceId, actor, action: 'risk.limits_updated', target: accountId, accountId, env: a.env, data: { before: a.limits, after: next, loosened: up } }, tx);
      return r;
    });
  }
}

@Injectable()
export class ModesService {
  constructor(private db: Db, private audit: Audit) {}
  list() { return this.db.operatingMode.findMany({ orderBy: { updatedAt: 'desc' } }); }
  /** Manual control: a cap over everything, so no automatic order is sent until it is lifted. It can only make things stricter. */
  async manualOn(actor: string, traceId: string) {
    const all = { accountId: '*', mic: '*', strategyId: '*' };
    const cur = await this.db.operatingMode.findUnique({ where: { accountId_mic_strategyId: all } });
    if (cur && MODES.indexOf(cur.mode as Mode) <= MODES.indexOf('MANUAL')) return cur;
    return this.set({ ...all, mode: 'MANUAL' }, actor, traceId);
  }
  async manualOff(actor: string, traceId: string) {
    const cur = await this.db.operatingMode.findUnique({ where: { accountId_mic_strategyId: { accountId: '*', mic: '*', strategyId: '*' } } });
    if (cur?.mode === 'MANUAL') await this.remove(cur.id, actor, traceId);
    return { ok: true };
  }
  /** The strictest matching row wins, so a wide AUTO row never overrides a narrow restriction. */
  async set(i: { accountId: string; mic: string; strategyId: string; mode: Mode }, actor: string, traceId: string) {
    if (!MODES.includes(i.mode)) throw new AppError('BAD_MODE', 422);
    const key = { accountId: i.accountId, mic: i.mic, strategyId: i.strategyId };
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      const before = await tx.operatingMode.findUnique({ where: { accountId_mic_strategyId: key } });
      const r = await tx.operatingMode.upsert({ where: { accountId_mic_strategyId: key }, create: { ...i, updatedBy: actor }, update: { mode: i.mode, updatedBy: actor } });
      await this.audit.log({ traceId, actor, action: 'mode.set', target: r.id, accountId: i.accountId === '*' ? null : i.accountId, data: { ...i, before: before?.mode ?? null } }, tx);
      return r;
    });
  }
  async remove(id: string, actor: string, traceId: string) {
    return this.db.$transaction(async (tx) => {
      await this.db.gateExclusive(tx);
      const r = await tx.operatingMode.delete({ where: { id } });
      await this.audit.log({ traceId, actor, action: 'mode.removed', target: id, data: r }, tx);
      return r;
    });
  }
}

/** Watches every account that may trade. A reached limit stops new risk but never closes a position by itself. */
@Injectable()
export class RiskMonitor {
  constructor(private db: Db, private books: Books, private halts: Halts, private notify: Notifier) {}
  async run() {
    let breaches = 0;
    for (const a of await this.db.account.findMany({ where: { archivedAt: null, duplicateOfId: null }, include: { limits: true } })) {
      try {
        const v = await this.books.valuation(a.id);
        const last = await this.db.equitySnapshot.findFirst({ where: { accountId: a.id }, orderBy: { at: 'desc' } });
        if (!last || Date.now() - last.at.getTime() > 300_000) await this.books.snapshot(a.id);
        if (!a.limits || a.readOnly) continue;
        const l = await this.books.losses(a.id, a.limits.resetTimezone, D(v.equity));
        const hit = ([['MAX_DAILY_LOSS', l.day, a.limits.maxDailyLoss], ['MAX_WEEKLY_LOSS', l.week, a.limits.maxWeeklyLoss], ['MAX_MONTHLY_LOSS', l.month, a.limits.maxMonthlyLoss], ['MAX_DRAWDOWN_PCT', l.drawdownPct, a.limits.maxDrawdownPct]] as const).find(([, x, m]) => x.gte(D(m)));
        if (!hit) continue;
        breaches++;
        if (await this.db.halt.count({ where: { scope: 'ACCOUNT', targetId: a.id, cause: 'LOSS_LIMIT', releasedAt: null } })) continue;
        const [limit, actual, max] = hit;
        await this.halts.activate({ scope: 'ACCOUNT', targetId: a.id, kind: 'REDUCE_ONLY', reason: `${limit}: ${actual.toFixed(2)} / ${D(max).toFixed(2)}`, cause: 'LOSS_LIMIT' }, 'svc:risk-monitor', `risk-${a.id}-${Date.now()}`);
        await this.notify.emit('risk.loss_limit', { limit, actual: actual.toFixed(2), max: D(max).toFixed(2), currency: limit === 'MAX_DRAWDOWN_PCT' ? '%' : a.baseCurrency, account: a.name }, { accountId: a.id, link: '/risk' });
      } catch (e: any) { console.error('risk monitor', a.id, e?.code ?? e?.message); }
    }
    return breaches;
  }
}
