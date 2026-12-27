import test from 'node:test';
import assert from 'node:assert/strict';
import { config as cfg } from '../src/config.js';
import { rsi, atr, ema } from '../src/indicators.js';
import { newState, equity, analyst, riskManager, executor, monitor, supervisor } from '../src/agents.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
const candles = (n, f) => Array.from({ length: n }, (_, i) => { const c = f(i); return { t: i, o: c, h: c + 1, l: c - 1, c }; });
// Gentle uptrend with pullbacks, then a breakout on the last candle.
const breakout = () => { const k = candles(300, (i) => 100 + i * 0.1 + 3 * Math.sin(i / 3)); k.push({ t: 300, o: 130, h: 137, l: 130, c: 136 }); return k; };

test('indicators', () => {
  near(ema([1, 2, 3, 4], 3), 3);
  assert.equal(rsi(Array(30).fill(5)), 50);
  assert.equal(rsi(Array.from({ length: 30 }, (_, i) => i)), 100);
  near(atr(candles(30, () => 10)), 2);
});

test('a stop hit loses exactly 1% of equity, costs included', () => {
  const s = newState(cfg);
  const o = riskManager(s, 100, 5, cfg);
  executor.buy(s, 'BTCUSDT', 100, o, 5, 0, cfg);
  const [trade] = monitor(s, { BTCUSDT: { open: 95, low: 80 } }, 1, cfg);
  near(trade.pnl, -100);
  near(equity(s), 9900);
  near(s.realized, -100);
});

test('a gap fills below the stop', () => {
  const s = newState(cfg);
  executor.buy(s, 'BTCUSDT', 100, riskManager(s, 100, 5, cfg), 5, 0, cfg);
  const [trade] = monitor(s, { BTCUSDT: { open: 70, low: 65 } }, 1, cfg);
  near(trade.exit, 70 * (1 - cfg.slippage));
});

test('never spends more than cash', () => {
  const s = newState(cfg);
  executor.buy(s, 'BTCUSDT', 100, riskManager(s, 100, 0.01, cfg), 0.01, 0, cfg);
  assert.ok(s.cash >= 0 && s.cash < 1e-6);
  assert.equal(riskManager(s, 100, 5, cfg).ok, false);
});

test('supervisor buys a breakout, trails the stop up only, and respects pause', () => {
  const k = breakout();
  assert.equal(analyst(k, cfg).signal, 'buy');
  const paused = { ...newState(cfg), paused: true };
  supervisor(paused, { BTCUSDT: k }, 1, cfg);
  assert.deepEqual(paused.positions, {});
  const s = newState(cfg);
  supervisor(s, { BTCUSDT: k }, 1, cfg);
  const first = s.positions.BTCUSDT.stop;
  supervisor(s, { BTCUSDT: [...k, { t: 301, o: 136, h: 137, l: 131, c: 132 }] }, 2, cfg);
  assert.equal(s.positions.BTCUSDT.stop, first);
  supervisor(s, { BTCUSDT: [...k, { t: 301, o: 136, h: 151, l: 136, c: 150 }] }, 3, cfg);
  assert.ok(s.positions.BTCUSDT.stop > first);
});

test('stays out of a downtrend', () => {
  assert.equal(analyst(candles(300, (i) => 500 - i), cfg).signal, 'avoid');
});
