import { newState, equity, monitor, supervisor } from './agents.js';
import * as kraken from './market.js';

// One live pass: stops first, then a team review for every coin with a newly closed candle.
export async function runCycle(db, cfg, now = Date.now(), market = kraken) {
  // The lease stops two overlapping runs from trading the same state.
  const got = await db.prepare('UPDATE state SET lease = ? WHERE id = 1 AND lease < ?').bind(now + 120_000, now).run();
  if (!got.meta.changes) return { skipped: true };
  try {
    const row = await db.prepare('SELECT json, paused FROM state WHERE id = 1').first();
    const state = row.json ? JSON.parse(row.json) : newState(cfg);
    state.paused = !!row.paused;

    const live = await market.prices(cfg.symbols);
    Object.assign(state.prices, live);
    const quotes = Object.fromEntries(Object.entries(live).map(([s, p]) => [s, { open: p, low: p }]));
    const trades = monitor(state, quotes, now, cfg);
    const events = trades.map((x) => `${x.symbol}: بيع (${x.reason}) ${x.pnl.toFixed(2)} USD`);

    const expected = Math.floor(now / cfg.intervalMs) * cfg.intervalMs - cfg.intervalMs;
    const due = cfg.symbols.filter((s) => live[s] && (state.lastCandle[s] ?? 0) < expected);
    const fresh = {};
    const failed = cfg.symbols.filter((s) => !live[s]);
    for (const s of due) { // one at a time, to stay within the public rate limit
      const candles = await market.klines(s, cfg, { now }).catch((e) => console.warn(s, e.message));
      // Stale or missing data: leave the coin alone and try again on the next run.
      if (candles?.at(-1)?.t === expected) { fresh[s] = candles; state.lastCandle[s] = expected; } else failed.push(s);
    }
    if (Object.keys(fresh).length) {
      const r = supervisor(state, fresh, now, cfg);
      trades.push(...r.trades);
      events.push(...r.events);
      events.push(`المشرف: راجع ${Object.keys(fresh).length} عملات، المراكز المفتوحة ${Object.keys(state.positions).length}`);
    }

    const hour = Math.floor(now / 3600_000) * 3600_000;
    // D1 batches are transactional: money, trades and log are saved together or not at all.
    await db.batch([
      db.prepare('UPDATE state SET json = ?, lease = 0, last_ok = ?, last_error = ? WHERE id = 1')
        .bind(JSON.stringify(state), now, failed.length ? `بيانات ناقصة: ${failed.join(', ')}` : null),
      db.prepare('INSERT INTO equity (t, value) VALUES (?, ?) ON CONFLICT (t) DO UPDATE SET value = excluded.value').bind(hour, equity(state)),
      ...trades.map((x) => db.prepare('INSERT INTO trades (closed_at, json) VALUES (?, ?)').bind(now, JSON.stringify(x))),
      ...events.map((x) => db.prepare('INSERT INTO events (t, text) VALUES (?, ?)').bind(now, x)),
    ]);
    return { trades: trades.length, events };
  } catch (e) {
    await db.prepare('UPDATE state SET lease = 0, last_error = ? WHERE id = 1').bind(String(e.message ?? e)).run();
    throw e;
  }
}
