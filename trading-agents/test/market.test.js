import test from 'node:test';
import assert from 'node:assert/strict';
import { config as cfg } from '../src/config.js';
import { klines, prices } from '../src/market.js';

const reply = (t, body) => t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(body)));

test('Kraken candles: legacy key, milliseconds, forming candle dropped', async (t) => {
  reply(t, { error: [], result: { XXBTZUSD: [[14400, '1', '3', '0.5', '2', '1', '9', 4], [28800, '2', '3', '1', '2.5', '2', '9', 4]], last: 14400 } });
  assert.deepEqual(await klines('BTC', cfg, { now: 28800_000 + 60_000 }), [{ t: 14400_000, o: 1, h: 3, l: 0.5, c: 2 }]);
});

test('Kraken prices: a missing coin is left out, an error inside HTTP 200 throws', async (t) => {
  const m = reply(t, { error: [], result: { XETHZUSD: { c: ['1591.36', '1'] }, SOLUSD: { c: ['60.39', '1'] } } });
  assert.deepEqual(await prices(['ETH', 'SOL', 'ADA']), { ETH: 1591.36, SOL: 60.39 });
  m.mock.mockImplementation(async () => new Response('{"error":["EGeneral:Too many requests"]}'));
  await assert.rejects(prices(['ETH']), /Too many requests/);
});
