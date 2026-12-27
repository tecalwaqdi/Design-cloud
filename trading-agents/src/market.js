// Live prices from Kraken's public API (USD pairs, no account or key).
const BASE = 'https://api.kraken.com/0/public';
const PAIR = { BTC: 'XBTUSD', ETH: 'ETHUSD', XRP: 'XRPUSD' };
const KEY = { BTC: 'XXBTZUSD', ETH: 'XETHZUSD', XRP: 'XXRPZUSD' }; // Kraken answers under its old names
const pair = (coin) => PAIR[coin] ?? `${coin}USD`;
const key = (coin) => KEY[coin] ?? `${coin}USD`;

async function get(path) {
  const r = await fetch(BASE + path, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Kraken: HTTP ${r.status}`);
  const body = await r.json();
  if (body.error?.length) throw new Error(`Kraken: ${body.error.join(', ')}`); // errors arrive with HTTP 200
  return body.result;
}

export async function klines(coin, cfg, { now = Date.now() } = {}) {
  const rows = (await get(`/OHLC?pair=${pair(coin)}&interval=${cfg.intervalMs / 60_000}`))[key(coin)];
  if (!rows) throw new Error(`Kraken: no candles for ${coin}`);
  return rows
    .map((k) => ({ t: k[0] * 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4] }))
    .filter((k) => k.t + cfg.intervalMs <= now) // drop the candle still forming
    .slice(-cfg.history);
}

export async function prices(coins) {
  const r = await get(`/Ticker?pair=${coins.map(pair).join(',')}`);
  return Object.fromEntries(coins.filter((c) => +r[key(c)]?.c[0] > 0).map((c) => [c, +r[key(c)].c[0]]));
}
