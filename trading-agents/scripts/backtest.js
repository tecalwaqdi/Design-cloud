// Replays the live agents over real candles. Usage: node scripts/backtest.js [years]
// The coins were picked today, so the result is flattered by survivorship.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { config as cfg } from '../src/config.js';
import { klines } from '../src/market.js';
import { newState, equity, monitor, supervisor } from '../src/agents.js';

const years = Number(process.argv[2] ?? 4);
const now = Date.now();
const start = Math.floor((now - years * 365 * 86400_000) / 86400_000) * 86400_000;
const cache = new URL('../.cache/', import.meta.url);
mkdirSync(cache, { recursive: true });

async function load(s) {
  const f = new URL(`${s}-${cfg.interval}-${start}.json`, cache);
  if (existsSync(f)) return JSON.parse(readFileSync(f));
  const out = [];
  let from = start - cfg.history * cfg.intervalMs;
  while (from < now) {
    const batch = await klines(s, cfg, { limit: 1000, startTime: from, now });
    if (!batch.length) break;
    out.push(...batch);
    from = batch.at(-1).t + cfg.intervalMs;
  }
  writeFileSync(f, JSON.stringify(out));
  return out;
}

const data = {};
for (const s of cfg.symbols) data[s] = await load(s);
const index = Object.fromEntries(cfg.symbols.map((s) => [s, new Map(data[s].map((k, i) => [k.t, i]))]));

function run(from, to, c) {
  const state = newState(c);
  const trades = [];
  let peak = c.startCash, maxDD = 0;
  for (let t = from; t < to; t += c.intervalMs) {
    const quotes = {}, windows = {};
    for (const s of c.symbols) {
      const i = index[s].get(t);
      if (i === undefined) continue;
      const k = data[s][i];
      quotes[s] = { open: k.o, low: k.l };
      windows[s] = data[s].slice(Math.max(0, i + 1 - c.history), i + 1);
      state.prices[s] = k.c;
    }
    trades.push(...monitor(state, quotes, t, c));
    trades.push(...supervisor(state, windows, t + c.intervalMs, c).trades);
    const e = equity(state);
    peak = Math.max(peak, e);
    maxDD = Math.max(maxDD, 1 - e / peak);
  }
  const wins = trades.filter((x) => x.pnl > 0), losses = trades.filter((x) => x.pnl <= 0);
  const sum = (a) => a.reduce((n, x) => n + x.pnl, 0);
  return { ret: equity(state) / c.startCash - 1, maxDD, n: trades.length, win: wins.length / trades.length, pf: sum(wins) / -sum(losses), worst: Math.min(...trades.map((x) => x.pnlPct)) };
}

function hold(from, to, symbols) {
  const curves = symbols.map((s) => {
    const ks = data[s].filter((k) => k.t >= from && k.t < to);
    return ks.map((k) => k.c / ks[0].o);
  });
  let peak = 1, maxDD = 0, last = 1;
  for (let i = 0; i < Math.min(...curves.map((c) => c.length)); i++) {
    last = curves.reduce((n, c) => n + c[i], 0) / curves.length;
    peak = Math.max(peak, last);
    maxDD = Math.max(maxDD, 1 - last / peak);
  }
  return { ret: last - 1, maxDD };
}

const pct = (x) => `${(x * 100).toFixed(1)}%`;
const end = Math.max(...cfg.symbols.map((s) => data[s].at(-1).t)) + cfg.intervalMs;
const periods = [['full', start, end]];
for (let y = 0; y < years; y++) {
  const a = start + y * 365 * 86400_000;
  periods.push([new Date(a).toISOString().slice(0, 10) + ' +1y', a, Math.min(end, a + 365 * 86400_000)]);
}
const rows = [];
for (const [name, a, b] of periods) {
  const r = run(a, b, cfg), h = hold(a, b, cfg.symbols), btc = hold(a, b, ['BTCUSDT']);
  rows.push({ period: name, agents: pct(r.ret), maxDD: pct(r.maxDD), trades: r.n, win: pct(r.win), PF: r.pf.toFixed(2), holdBasket: pct(h.ret), basketDD: pct(h.maxDD), holdBTC: pct(btc.ret), btcDD: pct(btc.maxDD) });
}
console.table(rows);
const stress = run(start, end, { ...cfg, slippage: 0.002 });
console.log(`full period with 4x slippage: ${pct(stress.ret)}, maxDD ${pct(stress.maxDD)}`);
