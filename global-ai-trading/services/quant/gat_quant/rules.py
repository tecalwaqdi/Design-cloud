"""Strategy rules. The same code decides live signals and backtests, so a tested rule is the rule that runs."""
from __future__ import annotations

from typing import Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field, model_validator

Ind = Literal["value", "close", "open", "high", "low", "volume", "sma", "ema", "rsi", "atr", "highest", "lowest", "roc", "macd", "macd_signal", "bb_upper", "bb_lower"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Operand(Strict):
    ind: Ind
    period: int = Field(default=14, ge=1, le=400)
    value: float = 0.0


class Condition(Strict):
    left: Operand
    op: Literal["gt", "lt", "gte", "lte", "crosses_above", "crosses_below"]
    right: Operand


class Group(Strict):
    mode: Literal["all", "any"] = "all"
    conditions: list[Condition] = Field(min_length=1, max_length=20)


class Sizing(Strict):
    type: Literal["pct_equity", "fixed_cash", "fixed_qty"]
    value: float = Field(gt=0)

    @model_validator(mode="after")
    def _pct(self):
        if self.type == "pct_equity" and self.value > 100:
            raise ValueError("pct_equity cannot exceed 100")
        return self


class Protection(Strict):
    stopLossPct: float | None = Field(default=None, gt=0, lt=100)
    takeProfitPct: float | None = Field(default=None, gt=0, lt=1000)
    maxHoldingBars: int | None = Field(default=None, ge=1)


class OrderSpec(Strict):
    type: Literal["MARKET", "LIMIT"] = "MARKET"
    limitOffsetBps: float = Field(default=0, ge=0, le=500)


class Schedule(Strict):
    fromTime: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    toTime: str | None = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    days: list[int] = Field(default_factory=list)


class Rules(Strict):
    timeframe: Literal["1m", "5m", "15m", "1h", "1d"]
    entry: Group
    exit: Group
    sizing: Sizing
    protection: Protection = Protection()
    order: OrderSpec = OrderSpec()
    schedule: Schedule = Schedule()

    def warmup(self) -> int:
        n = 1
        for g in (self.entry, self.exit):
            for c in g.conditions:
                for o in (c.left, c.right):
                    n = max(n, {"value": 1, "macd": 60, "macd_signal": 80, "ema": o.period * 4, "rsi": o.period * 4, "atr": o.period * 4}.get(o.ind, o.period))
        return n + 2


class Bars:
    """Column arrays, oldest first. Timestamps must strictly increase."""

    def __init__(self, rows: list[dict]):
        self.t = [r["at"] for r in rows]
        if any(a >= b for a, b in zip(self.t, self.t[1:])):
            raise ValueError("bars must be in strictly increasing time order")
        for k in ("open", "high", "low", "close", "volume"):
            setattr(self, k, np.array([float(r[k]) for r in rows]))
        if len(rows) and (np.any(self.close <= 0) or np.any(self.low > self.high)):
            raise ValueError("invalid prices")

    def __len__(self):
        return len(self.t)


def _roll(x: np.ndarray, n: int, f) -> np.ndarray:
    out = np.full(len(x), np.nan)
    if len(x) >= n:
        out[n - 1:] = f(np.lib.stride_tricks.sliding_window_view(x, n), axis=1)
    return out


def ema(x: np.ndarray, n: int, start: int = 0) -> np.ndarray:
    out = np.full(len(x), np.nan)
    if len(x) < start + n:
        return out
    a = 2 / (n + 1)
    v = float(np.mean(x[start:start + n]))
    out[start + n - 1] = v
    for i in range(start + n, len(x)):
        v = a * x[i] + (1 - a) * v
        out[i] = v
    return out


def _wilder(x: np.ndarray, n: int) -> np.ndarray:
    out = np.full(len(x), np.nan)
    if len(x) < n + 1:
        return out
    v = float(np.mean(x[1:n + 1]))
    out[n] = v
    for i in range(n + 1, len(x)):
        v = (v * (n - 1) + x[i]) / n
        out[i] = v
    return out


def series(b: Bars, o: Operand) -> np.ndarray:
    c, n = b.close, o.period
    match o.ind:
        case "value":
            return np.full(len(b), o.value)
        case "close" | "open" | "high" | "low" | "volume":
            return getattr(b, o.ind)
        case "sma":
            return _roll(c, n, np.mean)
        case "ema":
            return ema(c, n)
        case "highest":  # of the PREVIOUS n bars, so a breakout can be compared with the current close
            return np.concatenate([[np.nan], _roll(b.high, n, np.max)[:-1]])
        case "lowest":
            return np.concatenate([[np.nan], _roll(b.low, n, np.min)[:-1]])
        case "roc":
            out = np.full(len(c), np.nan)
            out[n:] = (c[n:] / c[:-n] - 1) * 100
            return out
        case "rsi":
            d = np.diff(c, prepend=c[0])
            up, dn = _wilder(np.maximum(d, 0), n), _wilder(np.maximum(-d, 0), n)
            with np.errstate(divide="ignore", invalid="ignore"):
                r = 100 - 100 / (1 + up / dn)
            return np.where(dn == 0, np.where(up == 0, 50.0, 100.0), r) * np.where(np.isnan(dn), np.nan, 1)
        case "atr":
            prev = np.concatenate([[c[0]], c[:-1]])
            return _wilder(np.maximum(b.high - b.low, np.maximum(abs(b.high - prev), abs(b.low - prev))), n)
        case "macd":
            return ema(c, 12) - ema(c, 26)
        case "macd_signal":
            return ema(ema(c, 12) - ema(c, 26), 9, 25) if len(c) >= 35 else np.full(len(c), np.nan)
        case "bb_upper":
            return _roll(c, n, np.mean) + 2 * _roll(c, n, np.std)
        case "bb_lower":
            return _roll(c, n, np.mean) - 2 * _roll(c, n, np.std)
    raise ValueError(o.ind)


def condition(b: Bars, c: Condition) -> np.ndarray:
    l, r = series(b, c.left), series(b, c.right)
    with np.errstate(invalid="ignore"):
        match c.op:
            case "gt":
                x = l > r
            case "lt":
                x = l < r
            case "gte":
                x = l >= r
            case "lte":
                x = l <= r
            case _:
                pl, pr = np.roll(l, 1), np.roll(r, 1)
                x = ((pl <= pr) & (l > r)) if c.op == "crosses_above" else ((pl >= pr) & (l < r))
                if len(x):
                    x[0] = False
                x &= ~(np.isnan(pl) | np.isnan(pr))
    return x & ~(np.isnan(l) | np.isnan(r))


def group(b: Bars, g: Group) -> np.ndarray:
    m = np.array([condition(b, c) for c in g.conditions])
    return m.all(axis=0) if g.mode == "all" else m.any(axis=0)


def explain(b: Bars, g: Group) -> list[dict]:
    out = []
    for c in g.conditions:
        l, r = series(b, c.left)[-1], series(b, c.right)[-1]
        out.append({"condition": c.model_dump(), "left": None if np.isnan(l) else round(float(l), 6), "right": None if np.isnan(r) else round(float(r), 6), "met": bool(condition(b, c)[-1])})
    return out
