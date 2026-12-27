import { ema, rsi, atr } from './indicators.js';

export function newState(cfg) {
  return { cash: cfg.startCash, positions: {}, prices: {}, lastCandle: {}, paused: false, analysis: {}, realized: 0 };
}

export function equity(state) {
  return Object.entries(state.positions).reduce(
    (sum, [s, p]) => sum + p.qty * (state.prices[s] ?? p.entry), state.cash);
}

// Analyst: reads closed candles only and says buy / hold / avoid, with the reason.
export function analyst(candles, cfg) {
  if (candles.length < cfg.emaSlow + 1) return { signal: 'avoid', reason: 'بيانات غير كافية' };
  const closes = candles.map((k) => k.c);
  const last = closes.at(-1);
  const out = {
    close: last,
    emaFast: ema(closes, cfg.emaFast),
    emaSlow: ema(closes, cfg.emaSlow),
    rsi: rsi(closes),
    atr: atr(candles, cfg.atrPeriod),
    high: Math.max(...candles.slice(-cfg.breakout - 1, -1).map((k) => k.h)),
  };
  if (!(last > out.emaSlow && out.emaFast > out.emaSlow)) return { ...out, signal: 'avoid', reason: 'الاتجاه العام هابط' };
  if (last <= out.high) return { ...out, signal: 'hold', reason: 'صاعد، بانتظار اختراق القمة' };
  if (out.rsi > cfg.rsiMax) return { ...out, signal: 'hold', reason: 'اختراق لكن السعر متضخم (RSI)' };
  return { ...out, signal: 'buy', reason: 'اختراق قمة ضمن اتجاه صاعد' };
}

// Risk manager: sizes the order so that hitting the stop, costs included, loses riskPerTrade.
// Never spends more than the cash available, so there is no leverage.
export function riskManager(state, price, atrValue, cfg) {
  const stop = price - cfg.atrStop * atrValue;
  if (!(stop > 0) || !(atrValue > 0)) return { ok: false, reason: 'وقف خسارة غير صالح' };
  const cost = price * (1 + cfg.slippage) * (1 + cfg.fee);
  const back = stop * (1 - cfg.slippage) * (1 - cfg.fee);
  const qty = Math.min((equity(state) * cfg.riskPerTrade) / (cost - back), state.cash / cost);
  if (qty * price < cfg.minOrder) return { ok: false, reason: 'لا يوجد رصيد كافٍ' };
  return { ok: true, qty, stop };
}

// Executor (paper): the only agent that moves money.
export const executor = {
  buy(state, symbol, price, order, atrValue, t, cfg) {
    const entry = price * (1 + cfg.slippage);
    const cost = order.qty * entry * (1 + cfg.fee);
    state.cash = Math.max(0, state.cash - cost);
    state.prices[symbol] = price;
    state.positions[symbol] = { qty: order.qty, entry, cost, stop: order.stop, atr: atrValue, openedAt: t };
  },
  sell(state, symbol, price, reason, t, cfg) {
    const p = state.positions[symbol];
    const exit = price * (1 - cfg.slippage);
    const proceeds = p.qty * exit * (1 - cfg.fee);
    state.cash += proceeds;
    state.realized += proceeds - p.cost;
    delete state.positions[symbol];
    return { symbol, qty: p.qty, entry: p.entry, exit, pnl: proceeds - p.cost, pnlPct: proceeds / p.cost - 1, openedAt: p.openedAt, closedAt: t, reason };
  },
};

// Position monitor: sells whatever has touched its stop. In live use low === open === current price.
export function monitor(state, quotes, t, cfg) {
  const trades = [];
  for (const [s, p] of Object.entries(state.positions)) {
    const q = quotes[s];
    if (!q || q.low > p.stop) continue;
    // A gap below the stop fills at the worse price, not at the stop.
    trades.push(executor.sell(state, s, Math.min(q.open, p.stop), p.stop > p.entry ? 'وقف متحرك' : 'وقف خسارة', t, cfg));
  }
  return trades;
}

// Supervisor: runs the team once per newly closed candle.
export function supervisor(state, candlesBySymbol, t, cfg) {
  const trades = [];
  const events = [];
  const candidates = [];
  for (const s of cfg.symbols) {
    const candles = candlesBySymbol[s];
    if (!candles?.length) continue;
    const a = analyst(candles, cfg);
    state.analysis[s] = a;
    const pos = state.positions[s];
    if (pos) {
      if (a.emaSlow && a.close < a.emaSlow) {
        trades.push(executor.sell(state, s, state.prices[s] ?? a.close, 'انعكاس الاتجاه', t, cfg));
      } else if (a.atr) {
        pos.stop = Math.max(pos.stop, a.close - cfg.atrStop * a.atr); // only ever moves up
      }
    } else if (a.signal === 'buy') candidates.push([s, a]);
  }
  // Strongest breakout first, in case cash runs out.
  candidates.sort((x, y) => (y[1].close - y[1].high) / y[1].atr - (x[1].close - x[1].high) / x[1].atr);
  for (const [s, a] of candidates) {
    if (state.paused) { events.push(`${s}: إشارة شراء متجاهلة، النظام موقوف`); continue; }
    const price = state.prices[s] ?? a.close;
    const order = riskManager(state, price, a.atr, cfg);
    if (!order.ok) { events.push(`${s}: رفض مدير المخاطر، ${order.reason}`); continue; }
    executor.buy(state, s, price, order, a.atr, t, cfg);
    events.push(`${s}: شراء بقيمة ${(order.qty * price).toFixed(0)} USDT، الوقف ${order.stop.toPrecision(6)}`);
  }
  for (const x of trades) events.push(`${x.symbol}: بيع (${x.reason}) ${x.pnl.toFixed(2)} USDT`);
  return { trades, events };
}
