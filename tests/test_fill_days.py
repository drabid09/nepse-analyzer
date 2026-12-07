"""Filling a trading day that the history dataset skipped (5 Oct 2026), and
re-judging the false bonus events it produced. No network, no database."""

from __future__ import annotations

from datetime import date

import pytest

import fill_days


def nepse_item(day, close, qty, prev=None, high=None, low=None, trades=10):
    return {"businessDate": day, "closePrice": close, "previousDayClosePrice": prev if prev is not None else close,
            "highPrice": high if high is not None else close, "lowPrice": low if low is not None else close,
            "totalTradedQuantity": qty, "totalTradedValue": close * qty, "totalTrades": trades}


def test_only_the_wanted_days_with_trades_are_kept():
    items = [nepse_item("2026-10-02", 528.7, 60404), nepse_item("2026-10-05", 527.3, 40000, prev=528.7),
             nepse_item("2026-10-06", 531.0, 53949), nepse_item("2026-10-05", 999.0, 0)]
    rows = fill_days.history_rows(7, items, {"2026-10-05"})
    assert [r["date"] for r in rows] == ["2026-10-05"]
    assert rows[0]["close"] == 527.3 and rows[0]["prev_close"] == 528.7 and rows[0]["volume"] == 40000
    assert rows[0]["open"] is None and rows[0]["source"] == "nepse" and rows[0]["is_final"] is True


def test_a_day_without_trades_is_not_a_trade():
    # NEPSE's history carries the last price forward with zero quantity on days without trades.
    assert fill_days.history_rows(7, [nepse_item("2026-10-05", 100, 0)], {"2026-10-05"}) == []


def event(cid, ex_date, prev_date, reported, actual, status="unconfirmed"):
    return {"company_id": cid, "ex_date": ex_date, "prev_date": prev_date, "prev_close_reported": reported,
            "prev_close_actual": actual, "factor": round(reported / actual, 6), "status": status, "source": "csv", "note": None}


def test_a_false_event_across_the_hole_is_rejected():
    # NABIL: closed 528.7 on 2 Oct, 527.31 reported as previous close on 6 Oct. With 5 Oct
    # missing that looked like a 0.26% difference... for 148 companies it was more than 1%.
    e = event(1, "2026-10-06", "2026-10-02", reported=493.99, actual=499.0)  # HRL, -1.0%
    out = fill_days.reassess([e], {(1, "2026-10-05"): 494.0})
    assert len(out) == 1
    assert out[0]["status"] == "rejected" and out[0]["prev_date"] == "2026-10-05" and out[0]["prev_close_actual"] == 494.0
    assert "missing from our data" in out[0]["note"]


def test_a_real_bonus_across_the_hole_keeps_its_status_with_a_corrected_factor():
    e = event(2, "2026-10-06", "2026-10-02", reported=400.0, actual=502.0, status="confirmed")  # a 25% bonus
    out = fill_days.reassess([e], {(2, "2026-10-05"): 500.0})
    assert out[0]["status"] == "confirmed" and out[0]["factor"] == pytest.approx(0.8)
    assert out[0]["prev_close_actual"] == 500.0 and "recomputed" in out[0]["note"]


def test_events_outside_the_hole_and_other_companies_are_untouched():
    events = [event(3, "2026-10-01", "2026-09-30", 90.0, 100.0), event(4, "2026-10-06", "2026-10-02", 90.0, 100.0)]
    assert fill_days.reassess(events, {(3, "2026-10-05"): 100.0}) == []


def test_fill_dates_are_validated(monkeypatch):
    monkeypatch.setenv("FILL_DATES", "")
    with pytest.raises(fill_days.JobError):
        fill_days.wanted_dates()
    monkeypatch.setenv("FILL_DATES", "2026-10-05, 2026-10-05")
    assert fill_days.wanted_dates() == [date(2026, 10, 5)]
    monkeypatch.setenv("FILL_DATES", "2024-01-01")
    with pytest.raises(fill_days.JobError):
        fill_days.wanted_dates()  # beyond NEPSE's one-year history


def test_every_company_with_a_new_row_is_readjusted():
    # Company 9 got a 5 Oct row and has an unrelated confirmed bonus in November: its new row
    # is stored with adj_factor 1 and must be rescaled even though no event spanned the hole.
    filled = {(9, "2026-10-05"): 400.0, (7, "2026-10-05"): 527.3}
    changed = [{"company_id": 7, "ex_date": "2026-10-06", "status": "rejected"}]
    events = [event(7, "2026-10-06", "2026-10-02", 527.31, 528.7, status="confirmed")]
    assert fill_days.readjust_companies(filled, changed, events) == [7, 9]


def test_a_company_whose_confirmed_event_was_rejected_is_readjusted_without_new_rows():
    changed = [{"company_id": 3, "ex_date": "2026-10-06", "status": "rejected"}]
    events = [event(3, "2026-10-06", "2026-10-02", 100.0, 120.0, status="confirmed")]
    assert fill_days.readjust_companies({}, changed, events) == [3]
