"""Event driven, long only backtest. A signal from the close of bar i can only trade at the open of bar i+1."""
from __future__ import annotations

import itertools
import math
from bisect import bisect_right

import numpy as np
from pydantic import BaseModel, Field

from .rules import Bars, Rules, group


class Dividend(BaseModel):
    at: str
    amount: float
    withholdingPct: float = 0


class Params(BaseModel):
    initialCash: float = Field(default=100_000, gt=0)
    feePct: float = Field(default=0.05, ge=0)
    feePerOrder: float = Field(default=0, ge=0)
    feeMin: float = Field(default=0, ge=0)
    slippageBps: float = Field(default=5, ge=0)
    halfSpreadBps: float = Field(default=2, ge=0)
    maxParticipationPct: float = Field(default=5, gt=0, le=100)
    trainPct: float = Field(default=50, gt=0, lt=100)
    validatePct: float = Field(default=25, gt=0, lt=100)
    dividends: list[Dividend] = []
    fx: list[float] | None = None  # price currency to report currency, one value per bar
    membership: list[tuple[str, str | None]] | None = None  # periods in the index; no entry outside them
    grid: dict[str, list[float]] = {}
    lot: float = Field(default=1, gt=0)


def simulate(b: Bars, r: Rules, p: Params, lo: int, hi: int) -> dict:
    """Runs over bars [lo, hi). Indicators may look back before lo, never beyond the current bar."""
    entry, exit_ = group(b, r.entry), group(b, r.exit)
    fx = np.array(p.fx) if p.fx else np.ones(len(b))
    cash, qty, cost, held, fees, slip_cost, divs = p.initialCash, 0.0, 0.0, 0, 0.0, 0.0, 0.0
    slip = (p.slippageBps + p.halfSpreadBps) / 10_000
    curve, trades = [], []
    pending: str | None = None
    entry_at, entry_px, exposure, capped = None, 0.0, 0, 0
    div = sorted((d.at, d.amount * (1 - d.withholdingPct / 100)) for d in p.dividends)

    def member(t: str) -> bool:
        return p.membership is None or any(a <= t and (z is None or t < z) for a, z in p.membership)

    def fee(n: float) -> float:
        return max(p.feeMin, n * p.feePct / 100 + p.feePerOrder)

    def sell(px: float, i: int, why: str):
        nonlocal cash, qty, cost, fees, slip_cost, held
        fill = px * (1 - slip)
        f = fee(qty * fill)
        cash += qty * fill - f
        fees += f
        slip_cost += qty * (px - fill)
        trades.append({"entryAt": entry_at, "exitAt": b.t[i], "qty": qty, "entry": round(entry_px, 6), "exit": round(fill, 6), "pnl": round(qty * fill - f - cost, 4), "reason": why})
        qty, cost, held = 0.0, 0.0, 0

    for i in range(lo, hi):
        o = b.open[i]
        if qty and i > lo:
            for at, amt in div:
                if b.t[i - 1] < at <= b.t[i]:
                    cash += qty * amt
                    divs += qty * amt
        if pending == "BUY" and not qty and member(b.t[i]):
            px = o * (1 + slip)
            eq = cash
            want = {"pct_equity": eq * r.sizing.value / 100 / px, "fixed_cash": r.sizing.value / px, "fixed_qty": r.sizing.value}[r.sizing.type]
            # Volume of the previous, already completed bar limits the size.
            cap = b.volume[i - 1] * p.maxParticipationPct / 100 if i else 0
            if want > cap:
                capped += 1
            q = math.floor(min(want, cap, cash / (px * (1 + p.feePct / 100))) / p.lot) * p.lot
            f = fee(q * px)
            if q > 0 and q * px + f <= cash:
                cash -= q * px + f
                fees += f
                slip_cost += q * (px - o)
                qty, cost, entry_at, entry_px, held = q, q * px + f, b.t[i], px, 0
        elif pending == "SELL" and qty:
            sell(o, i, "EXIT_RULE")
        pending = None
        if qty:
            pr = r.protection
            stop = entry_px * (1 - pr.stopLossPct / 100) if pr.stopLossPct else None
            take = entry_px * (1 + pr.takeProfitPct / 100) if pr.takeProfitPct else None
            # If both levels are inside one bar the order is unknown, so the worse one is assumed.
            if stop and b.low[i] <= stop:
                sell(min(o, stop), i, "STOP_LOSS")
            elif take and b.high[i] >= take:
                sell(max(o, take), i, "TAKE_PROFIT")
        if qty:
            held += 1
            exposure += 1
        curve.append((cash + qty * b.close[i]) * fx[i] / fx[lo])
        if i + 1 < hi:
            if not qty and entry[i]:
                pending = "BUY"
            elif qty and (exit_[i] or (r.protection.maxHoldingBars and held >= r.protection.maxHoldingBars)):
                pending = "SELL"
    if qty:
        sell(b.close[hi - 1], hi - 1, "END_OF_TEST")
        curve[-1] = cash * fx[hi - 1] / fx[lo]
    c = np.array(curve)
    peak = np.maximum.accumulate(c)
    ret = np.diff(c) / c[:-1] if len(c) > 1 else np.array([0.0])
    bench = b.close[lo:hi] / b.close[lo] * fx[lo:hi] / fx[lo]
    wins = [t for t in trades if t["pnl"] > 0]
    return {
        "from": b.t[lo], "to": b.t[hi - 1], "bars": hi - lo, "netReturnPct": round((c[-1] / p.initialCash - 1) * 100, 4),
        "buyHoldPct": round((bench[-1] - 1) * 100, 4), "maxDrawdownPct": round(float(np.max((peak - c) / peak)) * 100, 4), "trades": len(trades), "winRatePct": round(len(wins) / len(trades) * 100, 2) if trades else None,
        "fees": round(fees, 4), "slippageCost": round(slip_cost, 4), "dividends": round(divs, 4), "exposurePct": round(exposure / (hi - lo) * 100, 2), "liquidityCapped": capped,
        "returnToRisk": round(float(np.mean(ret) / np.std(ret)) * math.sqrt(len(ret)), 3) if np.std(ret) > 0 else None, "_curve": c, "_bench": bench * p.initialCash, "_trades": trades,
    }


def _with(r: Rules, over: dict[str, float]) -> Rules:
    d = r.model_dump()
    for path, v in over.items():
        node, parts = d, path.split(".")
        for k in parts[:-1]:
            node = node[int(k)] if isinstance(node, list) else node[k]
        if parts[-1] not in node:
            raise ValueError(f"unknown rule path {path}")
        node[parts[-1]] = int(v) if parts[-1] == "period" else v
    return Rules.model_validate(d)


def run(rows: list[dict], rules: Rules, p: Params, benchmark: list[dict] | None = None) -> dict:
    b = Bars(rows)
    if p.trainPct + p.validatePct >= 100:
        raise ValueError("train and validation must leave bars for the out-of-sample test")
    if p.fx is not None and len(p.fx) != len(b):
        raise ValueError("fx needs one value per bar")
    combos = [dict(zip(p.grid, v)) for v in itertools.product(*p.grid.values())] if p.grid else [{}]
    if len(combos) > 200:
        raise ValueError("at most 200 combinations")
    variants = [(_with(rules, o), o) for o in combos]
    warm = max(v.warmup() for v, _ in variants)
    n = len(b) - warm
    if n < 60:
        raise ValueError(f"not enough bars: need at least {warm + 60}, got {len(b)}")
    t1, t2 = warm + int(n * p.trainPct / 100), warm + int(n * (p.trainPct + p.validatePct) / 100)
    seg = {"train": (warm, t1), "validate": (t1, t2), "test": (t2, len(b))}
    # Choose on training data, confirm on validation, and touch the test data only once at the end.
    scored = sorted(((simulate(b, v, p, *seg["train"])["netReturnPct"], i) for i, (v, _) in enumerate(variants)), reverse=True)
    short = [i for _, i in scored[:5]]
    best = max(short, key=lambda i: simulate(b, variants[i][0], p, *seg["validate"])["netReturnPct"])
    chosen, over = variants[best]
    full = {k: simulate(b, chosen, p, *s) for k, s in seg.items()}
    test = full["test"]
    step = max(1, len(test["_curve"]) // 300)
    idx = sorted({*range(0, len(test["_curve"]), step), len(test["_curve"]) - 1})
    bench_curve, bench_pct, bench_name = test["_bench"], test["buyHoldPct"], "BUY_AND_HOLD"
    if benchmark:
        m = Bars(benchmark)
        pos = [bisect_right(m.t, b.t[t2 + i]) - 1 for i in range(len(test["_curve"]))]
        if pos[0] >= 0:
            base = m.close[pos[0]]
            bench_curve = np.array([m.close[k] / base for k in pos]) * p.initialCash
            bench_pct, bench_name = round(float(bench_curve[-1] / p.initialCash - 1) * 100, 4), "INDEX"
    out = {k: {x: y for x, y in v.items() if not x.startswith("_")} for k, v in full.items()}
    warn = []
    if test["trades"] < 20:
        warn.append("FEW_TRADES")
    if len(variants) > 1:
        warn.append("PARAMETERS_SEARCHED")
    if p.membership is None:
        warn.append("NO_INDEX_MEMBERSHIP_DATA")
    if test["liquidityCapped"]:
        warn.append("LIQUIDITY_CAPPED")
    if out["train"]["netReturnPct"] > 0 >= out["test"]["netReturnPct"]:
        warn.append("DOES_NOT_HOLD_OUT_OF_SAMPLE")
    return {
        "segments": out, "chosen": over, "variantsTried": len(variants), "benchmark": {"name": bench_name, "returnPct": bench_pct}, "warnings": warn, "trades": test["_trades"][:200],
        "curve": [{"at": b.t[t2 + i], "strategy": round(float(test["_curve"][i]), 2), "benchmark": round(float(bench_curve[i]), 2)} for i in idx],
        "assumptions": {"execution": "NEXT_BAR_OPEN", "slippageBps": p.slippageBps, "halfSpreadBps": p.halfSpreadBps, "feePct": p.feePct, "feePerOrder": p.feePerOrder, "maxParticipationPct": p.maxParticipationPct, "initialCash": p.initialCash, "llmUsed": False},
    }
