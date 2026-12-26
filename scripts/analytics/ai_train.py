#!/usr/bin/env python3
"""Trains and tests the AI ranking. Run by hand, about once a year; not part of any schedule.

    pip install -r scripts/analytics/requirements.txt scikit-learn==1.6.1
    python scripts/analytics/ai_train.py path/to/nepse_20y.sqlite            # test only
    python scripts/analytics/ai_train.py path/to/nepse_20y.sqlite --export   # test, then write ai_model/model.json

The database is a local study copy built from the open Aabishkar2/nepse-data dataset (MIT),
including companies that have since stopped trading, plus the NEPSE Index.

The test, fixed before any result was seen:
  * decide at the close of day t, buy at the close of t+1, hold 21 trading days
  * test years 2017-2026; for each, the model is trained only on outcomes known before 1 January
  * shares with 120+ days of history, traded in the last 10 days, Rs 5 lakh+ a day on average
  * 10 shares, equal weight; 0.75% per round trip, 5% tax on gains; a share at its upper limit
    cannot be bought, one at its lower limit cannot be sold until it unlocks
  * every start day is tested (21 staggered portfolios), so there is no lucky start date
Two ways of trading are reported: replace everything that left the top 10 each month, and (tried
second, after seeing the first) keep a share until it leaves the top fifth of the ranking.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ai_model  # noqa: E402
import engine  # noqa: E402

HOLD, COST, TAX, STEP = ai_model.HOLD, 0.0075, 0.05, 5
YEARS = range(2017, 2027)


def load(path: str):
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    symbols = pd.read_sql("select id,symbol from companies", db).set_index("id").symbol
    sector = pd.read_sql("select symbol,sector from sectors", db).set_index("symbol").sector
    sector_of = {c: sector.get(s) for c, s in symbols.items()}
    px = pd.read_sql("select company_id cid,date,high,low,close,prev_close,volume,adj_factor from daily_prices where date>='2010-06-01'",
                     db, parse_dates=["date"])
    px = px[~px.cid.map(lambda c: "utual" in str(sector_of.get(c)))]          # no mutual funds
    index = pd.read_sql("select date,close from index_daily where code='NEPSE' order by date", db, parse_dates=["date"]).set_index("date").close
    frames = {k: px.pivot(index="date", columns="cid", values=k).sort_index() for k in ("high", "low", "close", "prev_close", "volume", "adj_factor")}
    return frames, index, sector_of


def fit(x: np.ndarray, y: np.ndarray):
    trees = HistGradientBoostingRegressor(max_iter=200, learning_rate=.04, max_leaf_nodes=15, min_samples_leaf=300,
                                          l2_regularization=10, random_state=0).fit(x, y)
    linear = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), Ridge(alpha=1000)).fit(np.clip(x, -1e3, 1e4), y)
    return trees, linear


def export(trees, linear, names: list[str], trained_to: str, rows: int) -> dict:
    """The two fitted models as plain numbers."""
    out = []
    for (tree,) in trees._predictors:
        n = tree.nodes
        inner = n["is_leaf"] == 0
        out.append({"feature": np.where(inner, n["feature_idx"], 0).tolist(), "threshold": np.where(inner, n["num_threshold"], 0).tolist(),
                    "missing_left": n["missing_go_to_left"].astype(int).tolist(), "left": np.where(inner, n["left"], 0).tolist(),
                    "right": np.where(inner, n["right"], 0).tolist(), "value": np.where(inner, 0, n["value"]).tolist()})
    imputer, scaler, ridge = (step for _, step in linear.steps)
    return {
        "version": f"ai-v1-{trained_to[:7]}", "trained_to": trained_to, "rows": rows, "hold_days": HOLD, "features": names,
        "source": "Trained on Aabishkar2/nepse-data (MIT) and the NEPSE Index",
        "trees": {"base": float(np.ravel(trees._baseline_prediction)[0]), "trees": out},
        "linear": {"median": imputer.statistics_.tolist(), "mean": scaler.mean_.tolist(), "scale": scaler.scale_.tolist(),
                   "coef": ridge.coef_.tolist(), "intercept": float(ridge.intercept_)},
    }


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("database")
    args.add_argument("--export", action="store_true")
    opt = args.parse_args()

    frames, index, sector_of = load(opt.database)
    p = ai_model.clean(frames)
    f, ranked, ind = ai_model.features(p, index, sector_of)
    names, days = list(f), p["close"].index
    traded = p["volume"].fillna(0) > 0
    ranked &= ~p["close"].where(traded).bfill().isna()                         # not after a company's last trade
    buyable = (traded & p["change"].lt(p["limit"] - .005, axis=0)).to_numpy()
    sellable = traded & p["change"].gt(-(p["limit"] - .005), axis=0)
    exit_px = p["close"].where(sellable).bfill().fillna(p["close"].ffill())    # first day it can be sold; a delisted share at its last price
    result = exit_px.shift(-(HOLD + 1)) / p["close"].shift(-1) - 1
    target = (result.where(ranked).rank(axis=1, pct=True) - .5).to_numpy()
    x, e = ai_model.matrix(f, names), ranked.to_numpy()
    pos = np.arange(len(days))
    print(f"{len(days)} days, {len(p['close'].columns)} companies, {int(p['repaired'].sum().sum())} impossible moves repaired", flush=True)

    def train(before: int):
        t = pos[(pos + HOLD + 1 < before) & (pos >= 250)][::STEP]
        m = e[t] & np.isfinite(target[t])
        return fit(x[t][m], target[t][m]), int(m.sum())

    # ---- walk forward
    score = np.full(e.shape, np.nan)
    for y in YEARS:
        t = np.where(days.year == y)[0]
        (trees, linear), _ = train(t[0])
        m = e[t]
        xs = x[t][m]
        a, b = np.full(m.shape, np.nan), np.full(m.shape, np.nan)
        a[m], b[m] = trees.predict(xs), linear.predict(np.clip(xs, -1e3, 1e4))
        score[t] = pd.DataFrame(a).rank(axis=1, pct=True).to_numpy() + pd.DataFrame(b).rank(axis=1, pct=True).to_numpy()
    rule = engine.scores(ind, engine.trends(ind))["score"].where(ranked).to_numpy()
    start, last = int(np.where(days.year == YEARS[0])[0][0]), len(days) - HOLD - 2
    res, c, xp = result.to_numpy(), p["close"].to_numpy(), exit_px.to_numpy()
    out: dict = {"tested": [str(days[start].date()), str(days[-1].date())]}

    for name, s in (("AI ranking", score), ("Site's score", rule)):
        ic = pd.Series([pd.Series(np.where(e[t], s[t], np.nan)).corr(pd.Series(np.where(e[t], res[t], np.nan)), method="spearman")
                        for t in range(start, last + 1)])
        groups = [ic[k::HOLD] for k in range(HOLD)]
        t_stat = float(np.mean([g.mean() / (g.std(ddof=1) / np.sqrt(g.count())) for g in groups]))
        out[name] = {"ic": float(ic.mean()), "ic_t": t_stat}
        print(f"{name}: ranking skill {ic.mean():+.3f} (t {t_stat:+.1f})")

    def portfolio(s, offset, keep, costs=True, n=10):
        held, rets = {}, []
        for t in range(start + offset, last + 1, HOLD):
            u = e[t] & np.isfinite(s[t])
            v = np.where(u, s[t], np.nan)
            q = pd.Series(v).rank(pct=True).to_numpy()
            want = [k for k in held if u[k] and q[k] >= keep][:n] if keep < 1 else []
            for k in np.argsort(-np.nan_to_num(v, nan=-1e9))[:u.sum()]:
                if len(want) >= n:
                    break
                if k not in want and (k in held or buyable[t + 1, k]):
                    want.append(k)
            new, sold = [k for k in want if k not in held], [k for k in held if k not in want]
            gain = np.mean([xp[t + 1 + HOLD, k] / c[t + 1, k] - 1 for k in want])
            fee = (COST / 2 * (len(new) + len(sold)) + sum(TAX * max(1 - held[k] / xp[t + 1, k], 0) for k in sold)) / n if costs else 0
            held = {k: held.get(k, c[t + 1, k]) for k in want}
            rets.append(gain - fee)
        return np.array(rets)

    yearly = lambda r: float(np.prod(1 + r) ** (240 / HOLD / len(r)) - 1)  # noqa: E731
    average = [np.array([np.nanmean(np.where(e[t], res[t], np.nan)) for t in range(start + o, last + 1, HOLD)]) for o in range(HOLD)]
    out["Average share, no costs"] = float(np.mean([yearly(a) for a in average]))
    print(f"Average share, no costs: {100 * out['Average share, no costs']:+.1f}% a year")
    for name, s in (("AI ranking", score), ("Site's score", rule)):
        for label, keep in (("replace monthly", 1), ("keep while in top fifth", .8)):
            runs = [portfolio(s, o, keep) for o in range(HOLD)]
            lead = [r - a for r, a in zip(runs, average)]
            t_stat = float(np.mean([g.mean() / (g.std(ddof=1) / np.sqrt(len(g))) for g in lead]))
            fall = float(np.mean([(np.cumprod(1 + r) / np.maximum.accumulate(np.cumprod(1 + r)) - 1).min() for r in runs]))
            years = [yearly(r) for r in runs]
            out[f"{name}, {label}"] = {"yearly": float(np.mean(years)), "low": min(years), "high": max(years), "worst_fall": fall,
                                       "lead_per_month": float(np.mean([g.mean() for g in lead])), "lead_t": t_stat}
            print(f"{name}, top 10, {label}, after costs: {100 * np.mean(years):+.1f}% a year ({100 * min(years):+.0f} to {100 * max(years):+.0f}), "
                  f"lead over average {100 * np.mean([g.mean() for g in lead]):+.2f}% a month (t {t_stat:+.1f}), worst fall {100 * fall:.0f}%")
    fifth = np.ceil(pd.DataFrame(np.where(e, score, np.nan)).rank(axis=1, pct=True).to_numpy()[start:last + 1] * 5)
    r = res[start:last + 1]
    out["fifths"] = {int(k): {"average": float(np.nanmean(r[fifth == k])), "rose": float(np.nanmean(r[fifth == k] > 0))} for k in range(1, 6)}
    print("Next 21 days by fifth (5 = top):", {k: f"{100 * v['average']:+.2f}%, {100 * v['rose']:.0f}% rose" for k, v in out["fifths"].items()})

    if opt.export:
        (trees, linear), rows = train(len(days))
        data = export(trees, linear, names, str(days[-1].date()), rows)
        data["test"] = out
        # The plain-number copy must give the library's own answers.
        sample = x[start::50][e[start::50]]
        a, b = ai_model.Model(data).predict(sample)
        gap = max(np.abs(a - trees.predict(sample)).max(), np.abs(b - linear.predict(np.clip(sample, -1e3, 1e4))).max())
        assert gap < 1e-6, f"the exported model differs from the trained one by {gap}"
        ai_model.MODEL_FILE.parent.mkdir(exist_ok=True)
        ai_model.MODEL_FILE.write_text(json.dumps(data, separators=(",", ":")))
        # The same results, for the assistant to quote.
        site = Path(__file__).resolve().parents[2] / "web" / "lib" / "ai-test.json"
        site.write_text(json.dumps({"version": data["version"], **out}, indent=1) + "\n")
        print(f"wrote {ai_model.MODEL_FILE.name}: {ai_model.MODEL_FILE.stat().st_size // 1024} KB, {rows} training rows, largest difference {gap:.1e}")


if __name__ == "__main__":
    main()
