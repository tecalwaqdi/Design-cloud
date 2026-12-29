import { MarketData } from '../src/markets/market-data.service.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Books } from '../src/accounting/books.service.js';
import { Reconciler } from '../src/accounting/reconcile.service.js';
import { Halts } from '../src/halt/halt.service.js';
import { Audit } from '../src/core/audit.service.js';
import { Mandates } from '../src/strategies/mandates.service.js';
import { Strategies } from '../src/strategies/strategies.service.js';
import { StrategyRunner } from '../src/strategies/runner.service.js';
import { D } from '../src/domain/decimal.js';
import { App, boot, faults, input, instrument, sendNow, simAccount, trace } from './helpers.js';

let a: App;
beforeAll(async () => { a = await boot(); });
afterAll(async () => { await a.mod.close(); });
const reconcile = (id: string) => a.get(Reconciler).run(id, 'test', trace());

async function grant(accountId: string, instrumentIds: string[], mic = 'XNAS') {
  const st = a.get(Strategies), v = (await a.db.strategy.findFirstOrThrow({ where: { educational: true }, include: { versions: true } })).versions[0];
  if (v.status !== 'APPROVED') { await st.backtest({ versionId: v.id, instrumentId: instrumentIds[0], bars: 600 }, a.owner.id, trace()); await st.approve(v.id, a.owner.id, trace()); }
  return a.get(Mandates).grant({ accountId, mic, instrumentIds, strategyVersionId: v.id, budget: '20000', maxOrderValue: '5000', maxOrdersPerDay: 50, allowedSides: ['BUY', 'SELL'] }, a.owner, trace());
}

describe('virtual trading path', () => {
  it('buys, sells and shows the net result after commissions', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    const buy = await sendNow(a, input(acc.id, i.id));
    expect(buy.status).toBe('FILLED');
    const mid = await a.get(Books).valuation(acc.id);
    expect(mid.positions[0].qty).toBe('10');
    const sell = await sendNow(a, input(acc.id, i.id, { side: 'SELL' }));
    expect(sell.status).toBe('FILLED');
    const v = await a.get(Books).valuation(acc.id);
    expect(v.positions).toHaveLength(0);
    expect(D(v.commissionsBase).gte(2)).toBe(true);
    const gross = D(sell.avgFillPrice).minus(D(buy.avgFillPrice)).mul(10);
    expect(D(v.netResultBase).minus(gross.minus(D(v.commissionsBase))).abs().lte(0.02)).toBe(true);
    expect((await reconcile(acc.id)).ok).toBe(true);
  });

  it('treats a repeated request as one order', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'MSFT'), req = input(acc.id, i.id, { requestId: 'same' });
    const [x, y] = await Promise.all([a.orders.submit(req, a.owner, trace()), a.orders.submit(req, a.owner, trace())]);
    expect(x.id).toBe(y.id);
    expect(await a.db.order.count({ where: { accountId: acc.id } })).toBe(1);
  });

  it('refuses short sales, oversized orders and a read-only account on the server', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    expect((await sendNow(a, input(acc.id, i.id, { side: 'SELL' }))).statusReason).toBe('NO_SHORT');
    expect((await sendNow(a, input(acc.id, i.id, { qty: '1000' }))).statusReason).toBe('MAX_ORDER_VALUE');
    const queued = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    await a.db.account.update({ where: { id: acc.id }, data: { readOnly: true } });
    // Even a direct call to the executor is refused.
    expect(await a.exec.dispatch(queued.id, 'SIMULATION')).toBe('BLOCKED');
    expect((await sendNow(a, input(acc.id, i.id))).statusReason).toBe('ACCOUNT_READ_ONLY');
    expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(0);
  });

  it('lets only one of two concurrent orders through when both together exceed the limit', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await a.db.riskLimits.update({ where: { accountId: acc.id }, data: { maxPositionValue: '3000' } });
    const r = await Promise.all(Array.from({ length: 6 }, () => a.orders.submit(input(acc.id, i.id), a.owner, trace())));
    expect(r.filter((o) => o.status === 'QUEUED')).toHaveLength(1);
    expect(r.filter((o) => o.status === 'BLOCKED').every((o) => o.statusReason === 'MAX_POSITION_VALUE')).toBe(true);
  });
});

describe('faults', () => {
  it('never resends after the connection drops behind a sent order, and settles it from the broker record', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await faults(a, acc.externalId, { timeoutAfterSend: 1 });
    const o = await sendNow(a, input(acc.id, i.id));
    expect(o.status).toBe('UNKNOWN');
    expect((await a.db.account.findUniqueOrThrow({ where: { id: acc.id } })).frozen).toBe(true);
    expect(await a.exec.dispatch(o.id, 'SIMULATION')).toBe('SKIPPED');
    expect((await sendNow(a, input(acc.id, i.id))).statusReason).toBe('ACCOUNT_FROZEN');
    await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('FILLED');
    expect((await a.db.account.findUniqueOrThrow({ where: { id: acc.id } })).frozen).toBe(false);
    expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(1);
  });
  it('keeps an order unknown when the broker never saw it, until the owner decides', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await faults(a, acc.externalId, { timeoutBeforeSend: 1 });
    const o = await sendNow(a, input(acc.id, i.id));
    await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('UNKNOWN');
    const r = await a.exec.resolveUnknown(o.id, a.owner.id, trace());
    expect(r.status).toBe('REJECTED');
    expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(0);
  });
  it('books a duplicated execution report once', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await faults(a, acc.externalId, { duplicateReports: true });
    await sendNow(a, input(acc.id, i.id));
    await a.exec.applyExecutions(acc.id, (await a.db.execution.findMany({ where: { accountId: acc.id }, include: { order: true } })).map((e) => ({ execId: e.brokerExecId, brokerOrderId: e.order.brokerOrderId!, qty: '10', price: '1', commission: '0', at: e.at })));
    expect((await a.get(Books).valuation(acc.id)).positions[0].qty).toBe('10');
    expect(await a.db.execution.count({ where: { accountId: acc.id } })).toBe(1);
  });
  it('follows partial fills to the end', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await faults(a, acc.externalId, { partialPct: 40 });
    const o = await sendNow(a, input(acc.id, i.id));
    expect(['PARTIALLY_FILLED', 'FILLED']).toContain(o.status);
    for (let n = 0; n < 5; n++) await a.exec.syncAccount(acc.id);
    const done = await a.db.order.findUniqueOrThrow({ where: { id: o.id }, include: { executions: true } });
    expect(done.status).toBe('FILLED');
    expect(done.executions.length).toBeGreaterThan(1);
    expect(await a.db.riskReservation.count({ where: { orderId: o.id } })).toBe(0);
  });
  it('records a broker rejection', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await faults(a, acc.externalId, { rejectNext: 1 });
    expect((await sendNow(a, input(acc.id, i.id))).status).toBe('REJECTED');
  });
  it('changes an order by canceling it first, and never has two working', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL'), q = await a.get(MarketData).quote(i.id, 'SIMULATION'), low = (f: number) => q.price.mul(f).toFixed(2);
    const o = await sendNow(a, input(acc.id, i.id, { type: 'LIMIT', limitPrice: low(0.8), tif: 'GTC' }));
    expect(o.status).toBe('ACCEPTED');
    await expect(a.orders.modify(o.id, { qty: '10', limitPrice: '0.123456' }, a.owner, trace())).rejects.toMatchObject({ code: 'PRICE_NOT_TICK_MULTIPLE' });
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('ACCEPTED'); // bad terms leave the old order alone
    await a.orders.modify(o.id, { qty: '7', limitPrice: low(0.82) }, a.owner, trace());
    await a.exec.syncAccount(acc.id); await a.exec.syncAccount(acc.id);
    const [old, next] = [await a.db.order.findUniqueOrThrow({ where: { id: o.id } }), await a.db.order.findFirstOrThrow({ where: { replacesId: o.id } })];
    expect([old.status, next.status, next.qty.toString(), next.limitPrice!.toFixed(2)]).toEqual(['CANCELED', 'QUEUED', '7', low(0.82)]);
    expect(await a.db.order.count({ where: { replacesId: o.id } })).toBe(1);
    expect(old.replacement).toBeNull();
    // Not sent yet: replaced at once.
    const r = await a.orders.modify(next.id, { qty: '5' }, a.owner, trace());
    expect([r.replacesId, r.qty.toString()]).toEqual([next.id, '5']);
  });
  it('drops a change when the broker does not confirm the cancel, or confirms it too late', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL'), q = await a.get(MarketData).quote(i.id, 'SIMULATION');
    const o = await sendNow(a, input(acc.id, i.id, { type: 'LIMIT', limitPrice: q.price.mul(0.8).toFixed(2), tif: 'GTC' }));
    await faults(a, acc.externalId, { down: true });
    await expect(a.orders.modify(o.id, { qty: '5' }, a.owner, trace())).rejects.toMatchObject({ code: 'CANCEL_UNCONFIRMED' });
    await faults(a, acc.externalId, {});
    await a.db.order.update({ where: { id: o.id }, data: { status: 'CANCEL_REQUESTED', replacement: { qty: '5', by: a.owner.id, at: new Date(Date.now() - 600_000).toISOString(), traceId: trace() } } });
    await a.db.simOrder.updateMany({ where: { clientOrderId: o.clientOrderId }, data: { status: 'CANCELED' } });
    await a.exec.syncAccount(acc.id);
    expect((await a.db.order.findUniqueOrThrow({ where: { id: o.id } })).status).toBe('CANCELED');
    expect(await a.db.order.count({ where: { replacesId: o.id } })).toBe(0);
  });
  it('one broken account does not stop another and its order is not moved', async () => {
    const [x, y] = [await simAccount(a), await simAccount(a)], i = await instrument(a, 'AAPL');
    await faults(a, x.externalId, { down: true });
    const [ox, oy] = [await sendNow(a, input(x.id, i.id)), await sendNow(a, input(y.id, i.id))];
    expect([ox.status, oy.status]).toEqual(['UNKNOWN', 'FILLED']);
    expect(await a.db.simOrder.count({ where: { simAccountId: y.externalId } })).toBe(1);
  });
  it('freezes the account when the broker record differs, and adopts it on the owner decision', async () => {
    const acc = await simAccount(a);
    await a.db.simAccount.update({ where: { id: acc.externalId }, data: { cash: { USD: '99000' } } });
    const r = await reconcile(acc.id);
    expect(r.ok).toBe(false);
    expect((await a.db.account.findUniqueOrThrow({ where: { id: acc.id } })).frozenReason).toBe('RECONCILE_DIFF');
    expect((await a.get(Reconciler).adopt(acc.id, a.owner.id, trace())).ok).toBe(true);
    expect((await a.db.account.findUniqueOrThrow({ where: { id: acc.id } })).frozen).toBe(false);
  });
});

describe('standing mandate', () => {
  it('runs an automatic buy and sell, then a withdrawal stops an order that is already queued', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'NVDA');
    const m = await grant(acc.id, [i.id]);
    await a.db.operatingMode.create({ data: { accountId: acc.id, mode: 'AUTO', updatedBy: a.owner.id } });
    const svc = { id: 'svc:strategy-runner', kind: 'SERVICE' as const, name: 's', isOwner: false, status: 'ACTIVE', grants: [{ id: 's', roleKey: 's', permissions: ['orders:draft', 'orders:execute'], accounts: ['*'], markets: ['*'], strategies: ['*'], agents: ['*'], expiresAt: null, revokedAt: null }] };
    const auto = (side: 'BUY' | 'SELL') => input(acc.id, i.id, { side, origin: 'AUTO', mandateId: m.id });
    expect((await sendNow(a, auto('BUY'), svc)).status).toBe('FILLED');
    expect((await sendNow(a, auto('SELL'), svc)).status).toBe('FILLED');
    const waiting = await a.orders.submit(auto('BUY'), svc, trace());
    expect(waiting.status).toBe('QUEUED');
    const before = await a.db.simOrder.count({ where: { simAccountId: acc.externalId } });
    const r = await a.get(Mandates).revoke({ id: m.id }, a.owner.id, 'test', trace());
    expect(r.blockedBeforeSending).toBe(1);
    expect(await a.exec.dispatch(waiting.id, 'SIMULATION')).toBe('SKIPPED');
    expect((await a.db.order.findUniqueOrThrow({ where: { id: waiting.id } })).statusReason).toBe('MANDATE_REVOKED');
    expect(await a.db.simOrder.count({ where: { simAccountId: acc.externalId } })).toBe(before);
    await expect(a.db.mandate.update({ where: { id: m.id }, data: { status: 'ACTIVE' } })).rejects.toThrow();
    expect((await sendNow(a, auto('BUY'), svc)).status).toBe('BLOCKED');
  });
  it('turns a signal from the approved rules into an order without asking', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'KO', 'XNYS');
    const st = a.get(Strategies);
    const always = { timeframe: '1m', entry: { mode: 'all', conditions: [{ left: { ind: 'close' }, op: 'gt', right: { ind: 'value', value: 0 } }] }, exit: { mode: 'all', conditions: [{ left: { ind: 'close' }, op: 'gt', right: { ind: 'value', value: 0 } }] }, sizing: { type: 'fixed_cash', value: 1000 } };
    const s = await st.create({ name: 'always', rules: always }, a.owner.id, trace());
    await expect(st.approve(s.versions[0].id, a.owner.id, trace())).rejects.toMatchObject({ code: 'VERSION_NOT_TESTED' });
    await st.backtest({ versionId: s.versions[0].id, instrumentId: i.id, bars: 400 }, a.owner.id, trace());
    await st.approve(s.versions[0].id, a.owner.id, trace());
    const m = await a.get(Mandates).grant({ accountId: acc.id, mic: 'XNYS', instrumentIds: [i.id], strategyVersionId: s.versions[0].id, budget: '5000', maxOrderValue: '2000', maxOrdersPerDay: 5, allowedSides: ['BUY', 'SELL'] }, a.owner, trace());
    const full = await a.db.mandate.findUniqueOrThrow({ where: { id: m.id }, include: { strategyVersion: true } });
    const run = a.get(StrategyRunner);
    // A new minute brings a new bar, which may rightly signal again. Stay inside one minute.
    const left = 60_000 - (Date.now() % 60_000); if (left < 10_000) await new Promise((ok) => setTimeout(ok, left + 200));
    expect((await run.runOne(full, i.id))?.outcome).toBe('RECORDED_ONLY'); // automatic mode is off by default
    await a.db.signal.deleteMany({ where: { mandateId: m.id } });
    await a.db.operatingMode.create({ data: { accountId: acc.id, mode: 'AUTO', updatedBy: a.owner.id } });
    const sig = await run.runOne(full, i.id);
    expect(sig?.outcome).toBe('ORDERED');
    await a.exec.dispatch(sig!.orderId!, 'SIMULATION');
    expect((await a.db.order.findUniqueOrThrow({ where: { id: sig!.orderId! } })).status).toBe('FILLED');
    const out = await run.runOne(full, i.id);
    expect(out?.side).toBe('SELL');
    await a.exec.dispatch(out!.orderId!, 'SIMULATION');
    expect((await a.get(Books).valuation(acc.id)).positions).toHaveLength(0);
    expect(await run.runOne(full, i.id)).toBeNull(); // the same bar never signals twice
    // A material change is a new version that is not covered by the mandate.
    const v2 = await st.addVersion(s.id, { ...always, sizing: { type: 'fixed_cash', value: 1500 } }, a.owner.id, trace());
    expect(v2.status).toBe('DRAFT');
  });
});

describe('halt and environments', () => {
  it('blocks queued and new orders, leaves positions open and survives a restart', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    await sendNow(a, input(acc.id, i.id));
    const waiting = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    const h = await a.get(Halts).activate({ scope: 'ACCOUNT', targetId: acc.id, reason: 'drill', cause: 'MANUAL' }, a.owner.id, trace());
    expect(h.result).toMatchObject({ blockedBeforeSending: 1, positionsClosed: 0 });
    expect(await a.exec.dispatch(waiting.id, 'SIMULATION')).toBe('SKIPPED');
    expect((await sendNow(a, input(acc.id, i.id))).statusReason).toBe('HALTED');
    const again = await boot();
    expect((await sendNow(again, input(acc.id, i.id))).statusReason).toBe('HALTED');
    await again.mod.close();
    await expect(a.get(Halts).release(h.id, a.owner.id, trace())).rejects.toMatchObject({ code: 'RECONCILE_FIRST' });
    await reconcile(acc.id);
    await a.get(Halts).release(h.id, a.owner.id, trace());
    expect((await sendNow(a, input(acc.id, i.id))).status).toBe('FILLED');
    expect((await a.get(Books).valuation(acc.id)).positions[0].qty).toBe('20');
  });
  it('a worker of another environment cannot touch a simulation order, and an order cannot change environment', async () => {
    const acc = await simAccount(a), i = await instrument(a, 'AAPL');
    const o = await a.orders.submit(input(acc.id, i.id), a.owner, trace());
    expect(await a.exec.dispatch(o.id, 'LIVE')).toBe('SKIPPED');
    expect(await a.exec.dispatch(o.id, 'PAPER')).toBe('SKIPPED');
    await expect(a.db.order.update({ where: { id: o.id }, data: { env: 'LIVE' } })).rejects.toThrow(/immutable/);
  });
  it('keeps an unbroken audit chain that nobody can edit', async () => {
    const r = await a.get(Audit).verify();
    expect(r.ok).toBe(true);
    expect(r.count).toBeGreaterThan(50);
    await expect(a.db.auditEvent.updateMany({ data: { actor: 'x' } })).rejects.toThrow(/append-only/);
    await expect(a.db.auditEvent.deleteMany({})).rejects.toThrow(/append-only/);
  });
});
