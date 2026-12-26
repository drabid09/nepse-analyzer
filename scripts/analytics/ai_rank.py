#!/usr/bin/env python3
"""The day's AI ranking, after the calls are published.

Orders the companies that have a valid call for the day with the frozen model (ai_model.py),
stores the order with what moved each share, and fills in the results of rankings that are
21 trading days old. Nothing here changes a call, a score or a price range.
"""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "ingest"))
import ai_model  # noqa: E402
from common import JobError, JobRun, Supabase, run, started_by_hand, write_summary  # noqa: E402
from daily_analytics import CHUNK, latest_final_day, universe  # noqa: E402

COLUMNS = ("high", "low", "close", "prev_close", "volume", "adj_factor")
NEPSE_INDEX_ID = 58
MIN_RANKED = 30                            # fewer than this is a data problem, not a ranking


def load_prices(db: Supabase, ids: list[int], since: date) -> tuple[dict[str, pd.DataFrame], dict[int, date]]:
    columns: dict[str, dict] = {k: {} for k in COLUMNS}
    first: dict[int, date] = {}
    for start in range(0, len(ids), CHUNK):
        for row in db.rpc("ai_series", {"p_since": since.isoformat(), "p_company_ids": ids[start:start + CHUNK]}):
            index = pd.to_datetime(row["series"]["date"])
            first[row["company_id"]] = date.fromisoformat(row["first_date"])
            for key in COLUMNS:
                columns[key][row["company_id"]] = pd.Series(row["series"][key], index=index, dtype="float64")
    return {k: pd.DataFrame(v).sort_index() for k, v in columns.items()}, first


def load_index(db: Supabase, since: date) -> pd.Series:
    """NEPSE Index closes: the trading calendar, and the market's own trend."""
    rows = db.select_all("index_daily", select="date,close", index_id=f"eq.{NEPSE_INDEX_ID}", is_final="eq.true",
                         date=f"gte.{since.isoformat()}", order="date")
    if not rows:
        raise JobError(f"no NEPSE Index closes stored since {since}")
    return pd.Series([float(r["close"]) for r in rows], index=pd.to_datetime([r["date"] for r in rows]), dtype="float64")


def rank(model: ai_model.Model, frames: dict[str, pd.DataFrame], first: dict[int, date], index: pd.Series,
         sector_of: dict[int, str | None], day: date, valid: set[int]) -> list[dict]:
    """The ranking for one day, from prices up to that day."""
    when = pd.Timestamp(day)
    since = frames["close"].index[0].date()
    calendar = [d.date() for d in index.index]
    earlier = pd.Series({c: ai_model.trading_day_age(first[c], calendar, since) for c in frames["close"].columns}, dtype="float64")
    f, ranked, _ = ai_model.features(ai_model.clean(frames), index, sector_of, earlier)
    if when not in ranked.index:
        raise JobError(f"no prices stored for {day}")
    row = ranked.index.get_loc(when)
    chosen = [i for i, c in enumerate(ranked.columns) if ranked.iloc[row, i] and c in valid]
    x = ai_model.matrix({k: v.iloc[[row]] for k, v in f.items()}, model.names)[0]
    return ai_model.rank_day(model, x[chosen], [ranked.columns[i] for i in chosen])


def table_ready(db: Supabase) -> bool:
    try:
        db.select("ai_ranks", select="date", limit=1)
        return True
    except JobError as exc:
        if "PGRST205" in str(exc) or "42P01" in str(exc) or "HTTP 404" in str(exc):
            return False
        raise


def main() -> None:
    db = Supabase()
    if not table_ready(db):
        print("::warning::The AI ranking is not set up: run supabase/migrations/20261226000100_ai_ranking.sql in the Supabase SQL editor.")
        return
    day = latest_final_day(db)
    if day is None:
        raise JobError("no final trading day stored yet")
    done = db.select("ai_ranks", select="company_id", date=f"eq.{day.isoformat()}", limit=1)
    if done and not started_by_hand():
        write_summary(f"AI ranking for {day} already stored; nothing to do.")
        return
    calls = db.select_all("signals", select="company_id,data_ok", date=f"eq.{day.isoformat()}", order="company_id")
    if not calls:
        raise JobError(f"no calls published for {day} yet, so there is nothing to rank")

    job = JobRun(db, "ai_rank", day, source=None)
    try:
        model = ai_model.Model.load()
        companies, sector_of = universe(db)
        symbol = {c["id"]: c["symbol"] for c in companies}
        frames, first = load_prices(db, list(symbol), day - timedelta(days=ai_model.WINDOW_DAYS))
        index = load_index(db, day - timedelta(days=ai_model.AGE_CAP * 7 // 5 + 400))
        rows = rank(model, frames, first, index, sector_of, day, {c["company_id"] for c in calls if c["data_ok"]})
        if len(rows) < MIN_RANKED:
            raise JobError(f"only {len(rows)} companies could be ranked for {day}; at least {MIN_RANKED} expected")
        # Replace the day as a whole, so a repeated run leaves no company from the earlier one.
        db.delete("ai_ranks", date=f"eq.{day.isoformat()}")
        db.upsert("ai_ranks", [{**r, "date": day.isoformat(), "model_version": model.version} for r in rows], on_conflict="company_id,date")
        scored = db.rpc("score_ai_ranks", {"p_date": day.isoformat()}) or 0
        message = f"{len(rows)} companies ranked; {scored} older rankings checked against prices"
        job.finish("ok", message, rows_written=len(rows))
    except Exception as exc:
        job.finish("failed", str(exc)[:500])
        raise
    top = ", ".join(symbol[r["company_id"]] for r in rows[:10])
    write_summary(f"### AI ranking for {day}\n\n{message}\n\nRanked first: {top}\n\nModel {model.version}, trained on prices to {model.trained_to}.")


if __name__ == "__main__":
    run(main)
