"""The AI ranking: what the model looks at, and the frozen model itself.

Every trading day the model orders the shares by how it expects them to do over
the next 21 trading days compared with each other. It is a blend of two models
trained on NEPSE's own history (2010 onwards): boosted decision trees and a
linear model. ai_train.py trains and tests them; the result is the plain JSON
file in ai_model/, so the daily job needs no machine-learning library and gives
the same answer every time.

The same features() serves training, testing and the daily job, so what is
published is what was measured. Results: docs/ai-assistant.md.
"""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

import engine

HOLD = 21                                  # trading days ahead the ranking is about
MODEL_FILE = Path(__file__).resolve().parent / "ai_model" / "model.json"
WINDOW_DAYS = 480                          # calendar days of prices the daily job needs (250 trading days plus warm-up)
AGE_CAP = 1500                             # trading days on the exchange, capped

# What each group of inputs is called when the site explains a rank. The market-wide inputs
# (index trend, breadth, month) are the same for every share, so they explain no difference.
GROUPS = {
    "trend": ["ret60", "ret120", "ret250", "d50", "d200", "rk_ret60", "rk_ret250", "rk_d200"],
    "recent": ["ret1", "ret5", "ret10", "ret20", "d20", "rsi", "macd", "lo20", "rk_ret5", "rk_ret20"],
    "swings": ["atr", "vol30", "maxday", "skew", "rk_vol30"],
    "high": ["hi60", "hi250"],
    "sector": ["rel_sector"],
    "activity": ["volr", "liq", "turn_trend", "illiq", "rk_liq"],
    "age": ["age"],
}
MIN_EFFECT = 0.10                          # smaller effects are not worth naming


def clean(frames: dict[str, pd.DataFrame]) -> dict[str, pd.DataFrame]:
    """Prices adjusted for bonus and right shares, with impossible moves repaired.

    A move beyond NEPSE's daily limit is an unhandled corporate action or a source error, not a
    return: the exchange's own change for the day is used instead, or none if that is impossible too.
    """
    f = frames["adj_factor"]
    adj = frames["close"] * f
    limit = pd.Series(np.where(adj.index >= pd.Timestamp(engine.CIRCUIT_FROM), engine.CIRCUIT, engine.CIRCUIT_BEFORE), index=adj.index)
    change = adj / adj.ffill().shift() - 1
    bad = change.abs().gt(limit + 0.015, axis=0)
    reported = frames["close"] / frames["prev_close"].where(frames["prev_close"] > 0) - 1
    change = change.where(~bad, reported.where(reported.abs().le(limit + 0.015, axis=0), 0).fillna(0))
    close = (1 + change.fillna(0)).cumprod().where(adj.ffill().notna())
    scale = close / adj.ffill()
    return {"close": close, "high": frames["high"] * f * scale, "low": frames["low"] * f * scale, "volume": frames["volume"],
            "rupees": frames["close"].ffill() * frames["volume"].fillna(0), "change": change, "limit": limit, "repaired": bad}


def features(p: dict[str, pd.DataFrame], index: pd.Series, sector_of: dict[int, str | None],
             earlier_days: pd.Series | None = None) -> tuple[dict[str, pd.DataFrame], pd.DataFrame, dict]:
    """(inputs, which shares are ranked, indicators), all known at the close of each day.

    earlier_days: trading days on the exchange before the first row, per company (for the daily
    job, which loads only the recent window).
    """
    close, volume, rupees, change = p["close"], p["volume"], p["rupees"], p["change"]
    days, cols = close.index, close.columns
    ind = engine.indicators(close, p["high"], p["low"], volume, sector_of)
    ind["turnover20"] = rupees.rolling(20, min_periods=10).mean()
    if earlier_days is not None:
        ind["history"] = ind["history"].add(earlier_days.reindex(cols).fillna(0), axis=1)
    ranked = engine.eligibility(ind)

    log = lambda x: np.log(x.clip(lower=1))  # noqa: E731
    f = {f"ret{n}": close / close.shift(n) - 1 for n in (1, 5, 10, 20, 60, 120, 250)}
    f.update(
        d20=close / ind["sma20"] - 1, d50=close / ind["sma50"] - 1, d200=close / ind["sma_long"] - 1,
        rsi=ind["rsi14"], macd=ind["macd_hist"] / close, atr=ind["atr14"] / close, vol30=ind["vol30"], volr=ind["volume_ratio"],
        hi60=close / ind["resistance"] - 1, lo20=close / ind["support"] - 1,
        hi250=close / close.rolling(250, min_periods=120).max() - 1, rel_sector=ind["rel_sector"],
        liq=log(ind["turnover20"]), turn_trend=log(ind["turnover20"]) - log(rupees.rolling(120, min_periods=60).mean()),
        illiq=np.log((change.abs() / rupees.replace(0, np.nan)).rolling(60, min_periods=20).mean()),
        maxday=change.rolling(20, min_periods=10).max(), skew=change.rolling(60, min_periods=40).skew(),
        age=ind["history"].clip(upper=AGE_CAP))
    for k in ("ret5", "ret20", "ret60", "ret250", "vol30", "liq", "d200"):
        f["rk_" + k] = f[k].where(ranked).rank(axis=1, pct=True)

    def everyone(s: pd.Series) -> pd.DataFrame:
        return pd.DataFrame(np.repeat(s.reindex(days).ffill().to_numpy()[:, None], len(cols), 1), index=days, columns=cols)

    f["m20"], f["m60"] = everyone(index / index.shift(20) - 1), everyone(index / index.shift(60) - 1)
    f["m200"] = everyone(index / index.rolling(200).mean() - 1)
    f["mvol"] = everyone(index.pct_change().rolling(30).std())
    f["breadth"] = everyone((close > ind["sma_long"]).astype(float).where(ranked).mean(axis=1))
    f["month"] = everyone(pd.Series(days.month, index=days))
    return f, ranked, ind


def matrix(f: dict[str, pd.DataFrame], names: list[str]) -> np.ndarray:
    x = np.stack([f[k].to_numpy(dtype="float32") for k in names], -1)
    x[~np.isfinite(x)] = np.nan
    return x


class Model:
    """The frozen model: decision trees and a linear model, evaluated with numpy alone."""

    def __init__(self, data: dict):
        self.version, self.names, self.trained_to = data["version"], data["features"], data["trained_to"]
        self.base, self.trees = data["trees"]["base"], [
            {k: np.asarray(t[k]) for k in ("feature", "threshold", "missing_left", "left", "right", "value")} for t in data["trees"]["trees"]]
        self.linear = {k: np.asarray(v, dtype="float64") if isinstance(v, list) else v for k, v in data["linear"].items()}

    @classmethod
    def load(cls, path: Path = MODEL_FILE) -> "Model":
        return cls(json.loads(path.read_text()))

    def predict(self, x: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        x = np.asarray(x, dtype="float64")
        rows, trees = np.arange(len(x)), np.full(len(x), float(self.base))
        for t in self.trees:
            node = np.zeros(len(x), dtype=int)
            while True:
                inner = t["left"][node] > 0        # node 0 is the root, so no child is ever 0; leaves store 0
                if not inner.any():
                    break
                value = x[rows, t["feature"][node]]
                go_left = np.where(np.isnan(value), t["missing_left"][node].astype(bool), value <= t["threshold"][node])
                node = np.where(inner, np.where(go_left, t["left"][node], t["right"][node]), node)
            trees += t["value"][node]
        m = self.linear
        z = np.clip(x, -1e3, 1e4)
        z = (np.where(np.isnan(z), m["median"], z) - m["mean"]) / m["scale"]
        return trees, (z * m["coef"]).sum(axis=1) + m["intercept"]


def percentile(values: np.ndarray) -> np.ndarray:
    return pd.Series(values).rank(pct=True).to_numpy()


def rank_day(model: Model, x: np.ndarray, ids: list[int]) -> list[dict]:
    """The day's ranking, best first: score 1-100, place, fifth (5 = top) and what moved each share."""
    n = len(ids)
    if not n:
        return []
    trees, linear = model.predict(x)
    order_value = percentile(trees) + percentile(linear)
    place = pd.Series(-order_value).rank(method="first").astype(int).to_numpy()
    spread = [(v.mean(), v.std() or 1.0) for v in (trees, linear)]
    strength = lambda pair: sum((v - m) / s for v, (m, s) in zip(pair, spread)) / 2  # noqa: E731
    full = strength((trees, linear))
    # What a group of inputs did for a share: its strength, minus its strength had those inputs been ordinary.
    effects = {}
    for group, members in GROUPS.items():
        plain = x.copy()
        cols = [model.names.index(k) for k in members]
        middle = pd.DataFrame(x[:, cols]).median().to_numpy()
        plain[:, cols] = middle
        effects[group] = full - strength(model.predict(plain))
    out = []
    for i in np.argsort(place):
        named = sorted(((g, round(float(e[i]), 2)) for g, e in effects.items()), key=lambda ge: -abs(ge[1]))
        out.append({
            "company_id": int(ids[i]), "place": int(place[i]), "ranked": n,
            "score": int(max(1, round(100 * (n - place[i] + 1) / n))),
            "fifth": int(5 - (place[i] - 1) * 5 // n),
            "drivers": [{"group": g, "effect": e} for g, e in named if abs(e) >= MIN_EFFECT][:4],
        })
    return out


def trading_day_age(first: date, calendar: list[date], since: date) -> int:
    """Trading days from a company's first price to the start of the loaded window."""
    return sum(1 for d in calendar if first <= d < since)
