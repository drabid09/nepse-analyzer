"""The AI ranking: the frozen model, the inputs it reads, and the daily job."""

from __future__ import annotations

import re
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import ai_model
import ai_rank
from common import JobError
from conftest import FakeDB

DAYS = pd.bdate_range(end="2026-11-27", periods=330)
SECTORS = {c: ("Banks" if c % 2 else "Hydro") for c in range(1, 61)}


def market(n=60, seed=1):
    rng = np.random.default_rng(seed)
    moves = rng.normal(0.0003, np.linspace(0.005, 0.03, n), size=(len(DAYS), n)).clip(-0.09, 0.09)
    close = pd.DataFrame(300 * np.exp(np.cumsum(moves, 0)), index=DAYS, columns=range(1, n + 1))
    frames = {"close": close, "high": close * 1.01, "low": close * 0.99, "prev_close": close.shift(),
              "volume": pd.DataFrame(rng.integers(5_000, 60_000, size=close.shape).astype(float), index=DAYS, columns=close.columns),
              "adj_factor": pd.DataFrame(1.0, index=DAYS, columns=close.columns)}
    return frames, pd.Series(2500 * np.exp(np.cumsum(rng.normal(0, 0.01, len(DAYS)))), index=DAYS)


def ranking(frames, index, valid=None, day=DAYS[-1]):
    first = {c: DAYS[0].date() for c in frames["close"]}
    return ai_rank.rank(ai_model.Model.load(), frames, first, index, SECTORS, day.date(), set(frames["close"]) if valid is None else valid)


def test_the_frozen_model_knows_every_input_it_was_trained_on():
    model = ai_model.Model.load()
    frames, index = market()
    f, _, _ = ai_model.features(ai_model.clean(frames), index, SECTORS)
    assert list(f) == model.names
    assert {k for g in ai_model.GROUPS.values() for k in g} | {"m20", "m60", "m200", "mvol", "breadth", "month"} == set(model.names)
    assert len(model.trees) == 200 and len(model.linear["coef"]) == len(model.names)


def test_every_company_gets_one_place_and_the_fifths_are_even():
    rows = ranking(*market())
    assert [r["place"] for r in rows] == list(range(1, 61))
    assert rows[0]["score"] == 100 and rows[-1]["score"] >= 1 and rows[0]["fifth"] == 5 and rows[-1]["fifth"] == 1
    assert pd.Series([r["fifth"] for r in rows]).value_counts().to_dict() == {k: 12 for k in range(1, 6)}
    assert all(d["group"] in ai_model.GROUPS and abs(d["effect"]) >= ai_model.MIN_EFFECT for r in rows for d in r["drivers"])


def test_a_day_is_ranked_only_from_prices_up_to_that_day():
    frames, index = market()
    day = DAYS[-30]
    known = {k: v[v.index <= day] for k, v in frames.items()}
    changed = {k: v.copy() for k, v in frames.items()}
    changed["close"].loc[changed["close"].index > day] *= 1.5
    assert ranking(known, index[index.index <= day], day=day) == ranking(changed, index, day=day)


def test_companies_without_a_valid_call_are_left_out():
    frames, index = market()
    rows = ranking(frames, index, valid=set(range(1, 41)))
    assert len(rows) == 40 and max(r["company_id"] for r in rows) == 40 and rows[0]["ranked"] == 40


def test_a_bonus_issue_is_not_a_crash_and_an_impossible_move_is_repaired():
    frames, index = market()
    before = ranking(frames, index)
    # 100% bonus on company 5, recorded with its adjustment factor: nothing changes for the model.
    bonus = {k: v.copy() for k, v in frames.items()}
    half = DAYS[-40]
    for k in ("close", "high", "low"):
        bonus[k].loc[half:, 5] /= 2
    bonus["volume"].loc[half:, 5] *= 2
    bonus["adj_factor"].loc[bonus["adj_factor"].index < half, 5] = 0.5
    assert [r["company_id"] for r in ranking(bonus, index)] == [r["company_id"] for r in before]
    # The same halving with no factor recorded is beyond the daily limit: no loss is invented.
    missed = {k: v.copy() for k, v in bonus.items()}
    missed["adj_factor"].loc[:, 5] = 1.0
    p = ai_model.clean(missed)
    assert bool(p["repaired"].loc[half, 5]) and abs(p["change"].loc[half, 5]) <= 0.165


def test_age_counts_trading_days_before_the_loaded_window():
    calendar = [d.date() for d in DAYS]
    assert ai_model.trading_day_age(calendar[10], calendar, calendar[100]) == 90
    assert ai_model.trading_day_age(calendar[200], calendar, calendar[100]) == 0


class JobDB(FakeDB):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.written, self.deleted, self.log = [], [], []

    def rpc(self, function, args=None, *, page=1000):
        rows = super().rpc(function, args)
        return [r for r in rows if r["company_id"] in args["p_company_ids"]] if function == "ai_series" else rows

    def delete(self, table, **filters):
        self.deleted.append((table, filters))
        return 0

    def upsert(self, table, rows, on_conflict, **_):
        self.written.append((table, rows))
        return len(rows)

    def insert_returning(self, table, row):
        return {"id": 1}

    def update(self, table, values, **filters):
        self.log.append(values)


def job_db(**changes) -> JobDB:
    frames, index = market()
    clean = lambda s: [None if pd.isna(v) else float(v) for v in s]  # noqa: E731
    series = [{"company_id": c, "first_date": "2024-01-01",
               "series": {"date": [str(d.date()) for d in DAYS], **{k: clean(frames[k][c]) for k in ai_rank.COLUMNS}}} for c in frames["close"]]
    tables = {
        "market_daily": [{"date": "2026-11-27", "is_final": True}], "ai_ranks": [],
        "signals": [{"company_id": c, "date": "2026-11-27", "data_ok": c != 7} for c in frames["close"]],
        "sectors": [{"id": 1, "name": "Banks"}, {"id": 2, "name": "Hydro"}],
        "companies": [{"id": c, "symbol": f"S{c}", "sector_id": 1 + c % 2, "instrument_type": "Equity", "is_tradable": True} for c in frames["close"]],
        "index_daily": [{"index_id": ai_rank.NEPSE_INDEX_ID, "date": str(d.date()), "close": v, "is_final": True} for d, v in index.items()],
    } | changes
    return JobDB(tables, {"ai_series": series, "score_ai_ranks": 12})


def run_job(monkeypatch, db, by_hand=False):
    monkeypatch.setattr(ai_rank, "Supabase", lambda: db)
    monkeypatch.setattr(ai_rank, "started_by_hand", lambda: by_hand)
    ai_rank.main()


def test_the_job_stores_the_day_as_a_whole_and_logs_it(monkeypatch):
    db = job_db()
    run_job(monkeypatch, db)
    (table, rows), = db.written
    assert table == "ai_ranks" and len(rows) == 59 and 7 not in {r["company_id"] for r in rows}
    assert {r["date"] for r in rows} == {"2026-11-27"} and rows[0]["model_version"].startswith("ai-v1")
    assert db.deleted == [("ai_ranks", {"date": "eq.2026-11-27"})]
    assert db.log[-1]["status"] == "ok" and "59 companies ranked; 12 older" in db.log[-1]["message"]


def test_a_day_already_ranked_is_left_alone_unless_started_by_hand(monkeypatch):
    stored = [{"company_id": 1, "date": "2026-11-27"}]
    db = job_db(ai_ranks=stored)
    run_job(monkeypatch, db)
    assert db.written == []
    run_job(monkeypatch, db, by_hand=True)
    assert len(db.written) == 1


def test_no_calls_or_too_few_companies_is_an_error_and_writes_nothing(monkeypatch):
    db = job_db(signals=[])
    with pytest.raises(JobError, match="no calls published"):
        run_job(monkeypatch, db)
    few = job_db(signals=[{"company_id": c, "date": "2026-11-27", "data_ok": True} for c in range(1, 11)])
    with pytest.raises(JobError, match="only 10 companies"):
        run_job(monkeypatch, few)
    assert db.written == few.written == [] and few.log[-1]["status"] == "failed"


def test_the_index_is_the_one_the_database_file_calls_nepse_index_and_must_have_closes(monkeypatch):
    seed = (Path(__file__).parent.parent / "supabase/migrations/20261121000300_seed_sectors_indices.sql").read_text()
    assert re.search(rf"\({ai_rank.NEPSE_INDEX_ID}, 'nepse', +'NEPSE Index'", seed)
    db = job_db(index_daily=[])
    with pytest.raises(JobError, match="no NEPSE Index closes"):
        run_job(monkeypatch, db)
    assert db.written == []


def test_before_the_migration_the_job_says_what_to_run_and_does_not_fail(monkeypatch, capsys):
    class NoTable(JobDB):
        def select(self, table, **params):
            if table == "ai_ranks":
                raise JobError("Supabase refused to read ai_ranks: HTTP 404 {\"code\":\"PGRST205\"}")
            return super().select(table, **params)

    run_job(monkeypatch, NoTable(job_db().tables))
    assert "20261226000100_ai_ranking.sql" in capsys.readouterr().out


def test_the_window_loaded_covers_the_longest_look_back():
    assert np.busday_count(date(2025, 1, 1), date(2025, 1, 1) + pd.Timedelta(days=ai_model.WINDOW_DAYS)) > 250 + 40
