export const config = {
  symbols: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT', 'ADAUSDT', 'LINKUSDT', 'AVAXUSDT'],
  interval: '4h',
  intervalMs: 4 * 3600_000,
  history: 500, // closed candles the analyst looks at

  startCash: 10_000, // virtual USDT
  riskPerTrade: 0.01, // planned loss at the stop, as a share of equity
  minOrder: 10,
  fee: 0.001, // per side
  slippage: 0.0005, // per side

  breakout: 20,
  emaFast: 50,
  emaSlow: 200,
  rsiMax: 80,
  atrPeriod: 14,
  atrStop: 3,
};
