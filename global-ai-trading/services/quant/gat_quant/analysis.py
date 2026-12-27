"""Calculated market summary, used by agents that work without any AI key."""
from __future__ import annotations

import numpy as np

from .rules import Bars, Operand, series


def technical(rows: list[dict]) -> dict:
    b = Bars(rows)
    if len(b) < 60:
        raise ValueError("at least 60 bars are required")

    def last(ind: str, n: int = 14) -> float:
        return round(float(series(b, Operand(ind=ind, period=n))[-1]), 4)

    c = float(b.close[-1])
    sma20, sma50, rsi, atr = last("sma", 20), last("sma", 50), last("rsi"), last("atr")
    trend = "UP" if c > sma20 > sma50 else "DOWN" if c < sma20 < sma50 else "MIXED"
    r = np.diff(np.log(b.close[-60:]))
    ev = [{"metric": k, "value": v, "at": b.t[-1]} for k, v in (("close", round(c, 4)), ("sma20", sma20), ("sma50", sma50), ("rsi14", rsi), ("atr14", atr))]
    return {"trend": trend, "momentum": "OVERBOUGHT" if rsi > 70 else "OVERSOLD" if rsi < 30 else "NEUTRAL", "volatilityPctPerBar": round(float(np.std(r)) * 100, 4), "support": round(float(np.min(b.low[-20:])), 4), "resistance": round(float(np.max(b.high[-20:])), 4), "evidence": ev}
