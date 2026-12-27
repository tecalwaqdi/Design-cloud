import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../src/config.js';
import { runCycle } from '../src/cycle.js';

// Minimal D1 stand-in on real SQLite.
function d1() {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prepare = (sql) => ({
    args: [],
    bind(...a) { this.args = a; return this; },
    async run() { return { meta: { changes: Number(raw.prepare(sql).run(...this.args).changes) } }; },
    async first() { return raw.prepare(sql).get(...this.args); },
  });
  return { raw, prepare, async batch(list) { raw.exec('BEGIN'); try { for (const s of list) await s.run(); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; } } };
}

const cfg = { ...config, symbols: ['BTCUSDT', 'ETHUSDT'] };
const H4 = cfg.intervalMs, now = 1000 * H4 + 60_000;
const candles = (lastT) => Array.from({ length: 300 }, (_, i) => {
  const c = i === 299 ? 136 : 100 + i * 0.1 + 3 * Math.sin(i / 3);
  return { t: lastT - (299 - i) * H4, o: c, h: c + 1, l: c - 1, c };
});
const market = (p, k = async () => candles(999 * H4)) => ({ prices: async () => ({ BTCUSDT: p, ETHUSDT: p }), klines: k });
const read = (db) => JSON.parse(db.raw.prepare('SELECT json FROM state').get().json);

test('buys once per candle, then sells at the stop and records it', async () => {
  const db = d1();
  await runCycle(db, cfg, now, market(136));
  assert.equal(Object.keys(read(db).positions).length, 2);
  const cash = read(db).cash;
  await runCycle(db, cfg, now + 300_000, market(136));
  assert.equal(read(db).cash, cash);
  await runCycle(db, cfg, now + 600_000, market(100));
  assert.equal(Object.keys(read(db).positions).length, 0);
  assert.equal(db.raw.prepare('SELECT count(*) n FROM trades').get().n, 2);
});

test('stale candles are not traded and are retried', async () => {
  const db = d1();
  await runCycle(db, cfg, now, market(136, async () => candles(998 * H4)));
  assert.deepEqual(read(db).positions, {});
  assert.match(db.raw.prepare('SELECT last_error e FROM state').get().e, /BTCUSDT/);
  await runCycle(db, cfg, now + 300_000, market(136));
  assert.equal(Object.keys(read(db).positions).length, 2);
});

test('overlapping run is skipped; a failure releases the lease; pause blocks buying', async () => {
  const db = d1();
  db.raw.exec(`UPDATE state SET lease = ${now + 1000}`);
  assert.deepEqual(await runCycle(db, cfg, now, market(136)), { skipped: true });
  db.raw.exec('UPDATE state SET lease = 0, paused = 1');
  await assert.rejects(runCycle(db, cfg, now, { prices: async () => { throw new Error('down'); } }));
  assert.equal(db.raw.prepare('SELECT lease l FROM state').get().l, 0);
  await runCycle(db, cfg, now, market(136));
  assert.deepEqual(read(db).positions, {});
});
