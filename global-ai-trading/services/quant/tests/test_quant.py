import os

os.environ.setdefault("INTERNAL_TOKEN", "t" * 32)
import math

import numpy as np
import pytest
from fastapi.testclient import TestClient

from gat_quant.app import app
from gat_quant.backtest import Dividend, Params, run, simulate
from gat_quant.rules import Bars, Operand, Rules, group, series

H = {"x-internal-token": os.environ["INTERNAL_TOKEN"]}
client = TestClient(app)


def bars(closes, vol=1e6):
    out, prev = [], closes[0]
    for i, c in enumerate(closes):
        out.append({"at": f"2026-{1 + i // 40000:02d}-{i:07d}", "open": prev, "high": max(prev, c) * 1.001, "low": min(prev, c) * 0.999, "close": c, "volume": vol})
        prev = c
    return out


def rules(**k):
    d = {"timeframe": "1d", "entry": {"mode": "all", "conditions": [{"left": {"ind": "sma", "period": 5}, "op": "crosses_above", "right": {"ind": "sma", "period": 20}}]},
         "exit": {"mode": "any", "conditions": [{"left": {"ind": "sma", "period": 5}, "op": "crosses_below", "right": {"ind": "sma", "period": 20}}]}, "sizing": {"type": "pct_equity", "value": 50}}
    return Rules.model_validate({**d, **k})


WAVE = [100 * math.exp(0.1 * math.sin(i / 12) + 0.0002 * i) for i in range(900)]


def test_indicators_known_values():
    b = Bars(bars([1, 2, 3, 4, 5, 6]))
    assert series(b, Operand(ind="sma", period=3))[-1] == 5
    assert math.isnan(series(b, Operand(ind="sma", period=3))[1])
    assert series(Bars(bars([float(i) for i in range(1, 40)])), Operand(ind="rsi", period=14))[-1] == 100


def test_no_future_information():
    """Changing only the future must not change any past decision."""
    b1 = Bars(bars(WAVE))
    future = WAVE[:500] + [x * 3 for x in WAVE[500:]]
    b2 = Bars(bars(future))
    for ind in ("sma", "ema", "rsi", "atr", "highest", "lowest", "roc", "macd", "macd_signal", "bb_upper", "bb_lower"):
        o = Operand(ind=ind, period=10)
        assert np.allclose(series(b1, o)[:500], series(b2, o)[:500], equal_nan=True), ind
    assert (group(b1, rules().entry)[:500] == group(b2, rules().entry)[:500]).all()


def test_executes_on_next_bar_open():
    r = simulate(Bars(bars(WAVE)), rules(), Params(slippageBps=0, halfSpreadBps=0, feePct=0), 30, 900)
    rows, sig = bars(WAVE), group(Bars(bars(WAVE)), rules().entry)
    t = r["_trades"][0]
    i = next(k for k, x in enumerate(rows) if x["at"] == t["entryAt"])
    assert sig[i - 1] and t["entry"] == pytest.approx(rows[i]["open"], abs=1e-5)


def test_costs_reduce_result_and_cash_is_conserved():
    free = run(bars(WAVE), rules(), Params(slippageBps=0, halfSpreadBps=0, feePct=0))
    paid = run(bars(WAVE), rules(), Params(slippageBps=20, feePct=0.2))
    assert paid["segments"]["test"]["netReturnPct"] < free["segments"]["test"]["netReturnPct"]
    r = simulate(Bars(bars(WAVE)), rules(), Params(), 30, 900)
    assert r["_curve"][-1] == pytest.approx(100_000 + sum(t["pnl"] for t in r["_trades"]), abs=0.1)


def test_segments_do_not_overlap_and_search_is_disclosed():
    out = run(bars(WAVE), rules(), Params(grid={"entry.conditions.0.left.period": [3, 5, 8]}))
    s = out["segments"]
    assert s["train"]["to"] < s["validate"]["from"] <= s["validate"]["to"] < s["test"]["from"]
    assert out["variantsTried"] == 3 and "PARAMETERS_SEARCHED" in out["warnings"]


def test_stop_gap_fills_at_open_not_at_stop():
    c = [100.0] * 25 + [101, 102, 103, 104, 105, 106] + [60.0] * 40
    rows = bars(c)
    for k in range(31, len(rows)):
        rows[k]["open"] = 60.0
        rows[k]["high"] = 60.1
    r = simulate(Bars(rows), rules(protection={"stopLossPct": 5}), Params(slippageBps=0, halfSpreadBps=0, feePct=0), 22, len(rows))
    t = r["_trades"][0]
    assert t["reason"] == "STOP_LOSS" and t["exit"] == pytest.approx(60, abs=0.01)


def test_liquidity_membership_dividends_fx():
    thin = simulate(Bars(bars(WAVE, vol=100)), rules(), Params(maxParticipationPct=5), 30, 900)
    assert max(t["qty"] for t in thin["_trades"]) <= 5 and thin["liquidityCapped"] > 0
    assert simulate(Bars(bars(WAVE)), rules(), Params(membership=[]), 30, 900)["trades"] == 0
    r0 = simulate(Bars(bars(WAVE)), rules(), Params(), 30, 900)
    at = r0["_trades"][0]["exitAt"]
    r1 = simulate(Bars(bars(WAVE)), rules(), Params(dividends=[Dividend(at=at, amount=1, withholdingPct=30)]), 30, 900)
    assert r1["dividends"] == pytest.approx(r0["_trades"][0]["qty"] * 0.7, rel=0.01)
    fx = simulate(Bars(bars(WAVE)), rules(), Params(fx=[1 + i / 900 for i in range(900)]), 30, 900)
    assert fx["netReturnPct"] > r0["netReturnPct"]


def test_bad_input_is_refused():
    rows = bars(WAVE)
    with pytest.raises(ValueError):
        Bars([rows[1], rows[0]])
    with pytest.raises(ValueError):
        rules(sizing={"type": "pct_equity", "value": 150})
    with pytest.raises(ValueError):
        rules(leverage=3)


def test_http_auth_and_flow():
    body = {"rules": rules().model_dump(), "bars": bars(WAVE)[:200]}
    assert client.post("/evaluate", json=body).status_code == 401
    r = client.post("/evaluate", json=body, headers=H)
    assert r.status_code == 200 and r.json()["signal"] in (None, "BUY") and r.json()["explain"]
    assert client.post("/evaluate", json={**body, "bars": body["bars"][:5]}, headers=H).status_code == 422
    assert client.post("/technical", json={"bars": body["bars"]}, headers=H).json()["trend"] in ("UP", "DOWN", "MIXED")


def test_arabic_pdf():
    r = client.post("/pdf", headers=H, json={"title": "تقرير الأداء", "banner": "محاكاة", "facts": [["صافي النتيجة", "1,250.00 USD"]], "tables": [{"title": "الأوامر", "headers": ["الرمز", "الكمية"], "rows": [["AAPL", "10"]]}]})
    assert r.status_code == 200 and r.content[:4] == b"%PDF"
