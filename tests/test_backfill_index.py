"""The NEPSE Index history import: cleaning, and the check against the index our
own jobs stored. No network, no database."""

from __future__ import annotations

import pytest

import backfill_index as bi
from conftest import FakeDB

HEADER = "published_date,open,high,low,close,per_change,traded_quantity,traded_amount,status\n"


def write(tmp_path, *lines):
    path = tmp_path / "NEPSE_INDEX.csv"
    path.write_text(HEADER + "".join(line + "\n" for line in lines))
    return path


def test_level_only_days_keep_the_close_and_nothing_else(tmp_path):
    rows, fixes = bi.read_index_csv(write(tmp_path, "1997-07-20,173.26,173.26,173.26,173.26,0.00,,0.00,A"))
    assert rows == [{"index_id": 58, "date": "1997-07-20", "open": None, "high": None, "low": None,
                     "close": 173.26, "turnover": None, "is_final": True, "prev_close": None}]
    assert fixes["level_only"] == 1 and fixes["no_turnover"] == 1


def test_a_real_session_keeps_its_range_turnover_and_previous_close(tmp_path):
    rows, _ = bi.read_index_csv(write(tmp_path,
        "2026-11-20,2615.00,2625.00,2610.00,2621.29,0.10,,4000000000.00,A",
        "2026-11-23,2621.29,2630.10,2612.40,2623.56,0.09,,4500000000.00,A"))
    last = rows[-1]
    assert (last["open"], last["high"], last["low"], last["close"]) == (2621.29, 2630.10, 2612.40, 2623.56)
    assert last["turnover"] == 4500000000.00 and last["prev_close"] == 2621.29


def test_a_close_outside_its_range_loses_the_range(tmp_path):
    rows, fixes = bi.read_index_csv(write(tmp_path, "2016-08-04,1813.72,1814.04,1768.68,1768.60,0,,1403490048,A"))
    assert rows[0]["high"] is None and rows[0]["low"] is None and rows[0]["open"] == 1813.72
    assert fixes["close_outside_range"] == 1


def test_a_saturday_row_is_skipped(tmp_path):
    rows, fixes = bi.read_index_csv(write(tmp_path, "2007-09-07,790,790,790,790,0,,0,A", "2007-09-08,796.34,796.34,796.34,796.34,0,,0,A"))
    assert [r["date"] for r in rows] == ["2007-09-07"] and fixes["saturday"] == 1


def test_a_changed_format_is_refused(tmp_path):
    path = tmp_path / "NEPSE_INDEX.csv"
    path.write_text("date,value\n2026-11-20,2621.29\n")
    with pytest.raises(bi.JobError, match="lacks column"):
        bi.read_index_csv(path)


def test_a_close_that_disagrees_with_our_stored_index_is_reported():
    rows = [{"date": "2026-11-23", "close": 2623.56}, {"date": "2026-11-24", "close": 2630.00}]
    assert bi.disagreements(rows, [{"date": "2026-11-23", "close": 2623.56}]) == []
    assert bi.disagreements(rows, [{"date": "2026-11-24", "close": 2631.00}]) == ["2026-11-24: stored 2631.00, CSV 2630.00"]


class Recorder(FakeDB):
    def __init__(self, stored):
        super().__init__(tables={"index_daily": stored, "job_runs": []})
        self.written = []

    def upsert(self, table, rows, on_conflict, *, ignore_duplicates=False, batch=500):
        self.written.append((table, rows, ignore_duplicates))
        return len(rows)

    def insert_returning(self, table, row):
        return {"id": 1}

    def update(self, table, values, **filters):
        pass


def run_main(monkeypatch, tmp_path, stored, *lines):
    db = Recorder(stored)
    monkeypatch.setattr(bi, "Supabase", lambda: db)
    monkeypatch.setenv("INDEX_CSV", str(write(tmp_path, *lines)))
    return db


def test_only_days_we_do_not_have_are_written(monkeypatch, tmp_path):
    db = run_main(monkeypatch, tmp_path, [{"date": "2026-11-23", "close": 2623.56}],
                  "2026-11-20,2615.00,2625.00,2610.00,2621.29,0,,4e9,A",
                  "2026-11-23,2621.29,2630.10,2612.40,2623.56,0,,4.5e9,A")
    bi.main()
    (table, rows, ignore), = db.written
    assert table == "index_daily" and ignore is True and [r["date"] for r in rows] == ["2026-11-20"]


def test_nothing_is_written_when_the_csv_disagrees_with_nepse(monkeypatch, tmp_path):
    db = run_main(monkeypatch, tmp_path, [{"date": "2026-11-23", "close": 2600.00}],
                  "2026-11-20,2615.00,2625.00,2610.00,2621.29,0,,4e9,A",
                  "2026-11-23,2621.29,2630.10,2612.40,2623.56,0,,4.5e9,A")
    with pytest.raises(bi.JobError, match="disagrees"):
        bi.main()
    assert db.written == []
