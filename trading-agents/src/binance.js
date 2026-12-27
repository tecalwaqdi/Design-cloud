// History for the backtest only: Binance refuses requests from Cloudflare Workers (HTTP 403).
export async function klines(coin, cfg, { limit, startTime, now }) {
  const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${coin}USDT&interval=4h&limit=${limit}&startTime=${startTime}`, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`Binance: HTTP ${r.status}`);
  return (await r.json()).filter((k) => k[6] < now).map((k) => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4] }));
}
