const BASE = 'https://data-api.binance.vision/api/v3';

async function get(path) {
  const r = await fetch(BASE + path, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`market data: HTTP ${r.status}`);
  return r.json();
}

export async function klines(symbol, cfg, { limit = cfg.history + 1, startTime, now = Date.now() } = {}) {
  const rows = await get(`/klines?symbol=${symbol}&interval=${cfg.interval}&limit=${limit}${startTime ? `&startTime=${startTime}` : ''}`);
  // Drop the candle that is still forming.
  return rows.filter((r) => r[6] < now).map((r) => ({ t: r[0], o: +r[1], h: +r[2], l: +r[3], c: +r[4] }));
}

export async function prices(symbols) {
  const rows = await get(`/ticker/price?symbols=${encodeURIComponent(JSON.stringify(symbols))}`);
  return Object.fromEntries(rows.map((r) => [r.symbol, +r.price]));
}
