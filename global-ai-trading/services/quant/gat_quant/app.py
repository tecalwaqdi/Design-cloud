from __future__ import annotations

import hmac
import os

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from pydantic import BaseModel, Field

from . import analysis, backtest, pdf
from .rules import Bars, Rules, explain, group

TOKEN = os.environ.get("INTERNAL_TOKEN", "")
if len(TOKEN) < 16:
    raise RuntimeError("INTERNAL_TOKEN is required")


def auth(x_internal_token: str = Header(default="")):
    if not hmac.compare_digest(x_internal_token.encode(), TOKEN.encode()):
        raise HTTPException(401)


app = FastAPI(title="Global AI Trading: quant", version="0.1.0", docs_url=None, redoc_url=None)
api = {"dependencies": [Depends(auth)]}


class EvalIn(BaseModel):
    rules: Rules
    bars: list[dict] = Field(max_length=5000)
    inPosition: bool = False


class BacktestIn(BaseModel):
    rules: Rules
    bars: list[dict] = Field(max_length=60_000)
    benchmark: list[dict] | None = None
    params: backtest.Params = backtest.Params()


class BarsIn(BaseModel):
    bars: list[dict] = Field(max_length=5000)


def guarded(f, *a):
    try:
        return f(*a)
    except (ValueError, KeyError) as e:
        raise HTTPException(422, str(e)[:300]) from e


@app.get("/health")
def health():
    return {"ok": True}


@app.post("/validate", **api)
def validate(r: Rules):
    return {"ok": True, "warmup": r.warmup()}


@app.post("/evaluate", **api)
def evaluate(i: EvalIn):
    def go():
        b = Bars(i.bars)
        if len(b) < i.rules.warmup():
            raise ValueError(f"need {i.rules.warmup()} bars, got {len(b)}")
        g = i.rules.exit if i.inPosition else i.rules.entry
        hit = bool(group(b, g)[-1])
        return {"signal": ("SELL" if i.inPosition else "BUY") if hit else None, "barAt": b.t[-1], "explain": explain(b, g)}

    return guarded(go)


@app.post("/backtest", **api)
def bt(i: BacktestIn):
    return guarded(backtest.run, i.bars, i.rules, i.params, i.benchmark)


@app.post("/technical", **api)
def tech(i: BarsIn):
    return guarded(analysis.technical, i.bars)


@app.post("/pdf", **api)
def make_pdf(d: pdf.Doc):
    return Response(pdf.render(d), media_type="application/pdf")
