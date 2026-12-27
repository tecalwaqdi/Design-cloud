// Candle: { t: openTime, o, h, l, c }
export function ema(values, period) {
  if (values.length < period) return null;
  let e = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  const k = 2 / (period + 1);
  for (let i = period; i < values.length; i++) e += k * (values[i] - e);
  return e;
}

// Wilder smoothing, shared by RSI and ATR.
function wilder(values, period) {
  if (values.length < period) return null;
  let a = values.slice(0, period).reduce((x, y) => x + y, 0) / period;
  for (let i = period; i < values.length; i++) a = (a * (period - 1) + values[i]) / period;
  return a;
}

export function rsi(closes, period = 14) {
  const d = closes.slice(1).map((c, i) => c - closes[i]);
  const up = wilder(d.map((x) => Math.max(x, 0)), period);
  const down = wilder(d.map((x) => Math.max(-x, 0)), period);
  if (up === null) return null;
  if (up + down === 0) return 50;
  return (100 * up) / (up + down);
}

export function atr(candles, period = 14) {
  const tr = candles.slice(1).map((k, i) => {
    const prev = candles[i].c;
    return Math.max(k.h - k.l, Math.abs(k.h - prev), Math.abs(k.l - prev));
  });
  return wilder(tr, period);
}
