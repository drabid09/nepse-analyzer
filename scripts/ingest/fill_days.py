#!/usr/bin/env python3
"""Fill trading days that are missing from daily_prices, from NEPSE's own history.

Why it exists. The history dataset the backfill was seeded from has no rows for
Monday 5 Oct 2026, a day NEPSE traded (the index closed at 2,566.76, down 20.48
points). On 6 Oct the previous close NEPSE reported disagreed with our last
stored close for 148 companies, and the backfill recorded them as 137
"unconfirmed" bonus or right adjustments. Every moving average since then was a
day short. This job closes such holes and re-judges the events that the hole
produced. Safe to repeat: existing rows are never overwritten.

For each tradable company it reads NEPSE's price history for the requested dates
(one request per company, slowly; no opening price, as always with that source)
and inserts the rows that are missing, skipping days NEPSE lists without trades.
Then, for each filled day, every price_adjustments event whose gap spans that
day (prev_date before it, ex_date after it) is recomputed against the newly
stored close: within 1% of it the event is rejected as an artefact of the hole;
otherwise its factor is corrected and its status left as it was. Companies whose
confirmed events changed, and every company that received a new row,
get apply_price_adjustments (a new row is stored with adj_factor 1).

Settings (environment): FILL_DATES, comma-separated ISO dates (required).
"""

from __future__ import annotations

import os
import sys
import time as clock
from datetime import date, time, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import JobError, JobRun, NepseSource, Supabase, now_npt, num, run, whole, write_summary  # noqa: E402

ADJUST_THRESHOLD = 0.01
NEPSE_PAUSE = 3.0
QUIET_FROM, QUIET_UNTIL = time(10, 15), time(15, 15)  # no NEPSE history calls during the session
MAX_SPAN_DAYS = 400            # NEPSE's history goes back about a year


def wanted_dates() -> list[date]:
    raw = [d.strip() for d in os.environ.get("FILL_DATES", "").split(",") if d.strip()]
    if not raw:
        raise JobError("FILL_DATES is empty. Give the trading days to fill, e.g. FILL_DATES=2026-10-05")
    try:
        days = sorted({date.fromisoformat(d) for d in raw})
    except ValueError as exc:
        raise JobError(f"FILL_DATES must be ISO dates (YYYY-MM-DD): {exc}") from exc
    today = now_npt().date()
    if days[-1] >= today:
        raise JobError(f"{days[-1]} is not a past trading day; the end-of-day job owns today")
    if (today - days[0]).days > MAX_SPAN_DAYS:
        raise JobError(f"{days[0]} is more than {MAX_SPAN_DAYS} days ago; NEPSE's history does not reach it")
    return days


def history_rows(company_id: int, items: list[dict], days: set[str]) -> list[dict]:
    """daily_prices rows for the wanted days from one company's NEPSE history.

    NEPSE lists days without trades too, with the last price carried forward and
    zero quantity; those are not trades and are skipped (Phase 3 correction)."""
    rows = []
    for item in items:
        day = str(item.get("businessDate") or "")[:10]
        close = num(item.get("closePrice"))
        if day not in days or not close or not whole(item.get("totalTradedQuantity")):
            continue
        rows.append({
            "company_id": company_id, "date": day, "open": None,
            "high": num(item.get("highPrice")), "low": num(item.get("lowPrice")), "close": close,
            "prev_close": num(item.get("previousDayClosePrice")),
            "volume": whole(item.get("totalTradedQuantity")), "turnover": num(item.get("totalTradedValue")),
            "trades": whole(item.get("totalTrades")), "is_final": True, "source": "nepse",
        })
    return rows


def reassess(events: list[dict], filled: dict[tuple[int, str], float]) -> list[dict]:
    """Re-judge adjustment events whose gap spans a filled day.

    events: price_adjustments rows (company_id, ex_date, prev_date, prev_close_reported, status, ...).
    filled: {(company_id, date): close} for the rows this run stored.
    Returns the rows to write back, each with its new factor, prev_close_actual, prev_date,
    status and note. An event is rejected when the reported previous close now matches the
    stored close within the threshold; otherwise its factor is corrected and the status kept.
    """
    changed = []
    for e in events:
        cid, ex_date, prev_date = e["company_id"], str(e["ex_date"]), str(e["prev_date"])
        spanning = sorted(d for (c, d) in filled if c == cid and prev_date < d < ex_date)
        if not spanning:
            continue
        last_day = spanning[-1]
        actual = filled[(cid, last_day)]
        reported = float(e["prev_close_reported"])
        if actual <= 0:
            continue
        factor = reported / actual
        row = {k: e[k] for k in ("company_id", "ex_date", "prev_close_reported", "source")}
        row.update({"prev_close_actual": round(actual, 2), "prev_date": last_day, "factor": round(factor, 6)})
        if abs(factor - 1) <= ADJUST_THRESHOLD:
            row.update({"status": "rejected", "note": f"not an event: the previous close matches the close of {last_day}, "
                                                     f"a trading day that was missing from our data when this was detected"})
        else:
            row.update({"status": e["status"], "note": f"recomputed after {last_day} was filled in; was {e['factor']} against {e['prev_date']}"})
        changed.append(row)
    return changed


def readjust_companies(filled: dict[tuple[int, str], float], changed: list[dict], events: list[dict]) -> list[int]:
    """Companies whose adj_factor must be recomputed after a fill.

    Every company that received a new row: the row is inserted with adj_factor 1, but
    any confirmed event after the filled day (not only those re-judged here) should
    scale it. Plus every company whose confirmed events changed."""
    was_confirmed = {(e["company_id"], str(e["ex_date"])) for e in events if e["status"] == "confirmed"}
    companies = {cid for (cid, _day) in filled}
    companies |= {c["company_id"] for c in changed
                  if c["status"] == "confirmed" or (c["company_id"], str(c["ex_date"])) in was_confirmed}
    return sorted(companies)


def main() -> None:
    days = wanted_dates()
    day_set = {d.isoformat() for d in days}
    now = now_npt()
    if now.weekday() < 5 and QUIET_FROM <= now.time() < QUIET_UNTIL:
        raise JobError(f"{now:%H:%M} is during the trading session; run again after {QUIET_UNTIL:%H:%M}")

    db = Supabase()
    # Logged as a "backfill" run (job_runs only accepts the jobs listed in its migration).
    run_log = JobRun(db, "backfill", trade_date=days[-1], source="nepse")
    summary: dict = {"step": "fill_days", "dates": sorted(day_set)}
    try:
        companies = db.select_all("companies", select="id,symbol", is_tradable="eq.true", order="id")
        already = {(r["company_id"], str(r["date"])) for r in db.select_all(
            "daily_prices", select="company_id,date", date=f"in.({','.join(sorted(day_set))})", order="company_id")}
        summary["companies"] = len(companies)
        summary["rows_already_present"] = len(already)

        nepse = NepseSource()
        start, end = days[0] - timedelta(days=1), days[-1]
        filled: dict[tuple[int, str], float] = {}
        failed, empty = [], 0
        for company in companies:
            clock.sleep(NEPSE_PAUSE)
            try:
                result = nepse.call("getCompanyPriceVolumeHistory", company["symbol"], start_date=start, end_date=end)
            except JobError as exc:
                failed.append(company["symbol"])
                print(f"::warning::{company['symbol']}: {exc}", flush=True)
                if len(failed) >= 10 and len(failed) > len(companies) // 4:
                    raise JobError(f"NEPSE history failing for many companies ({len(failed)}); stopped") from exc
                continue
            content = result.get("content") if isinstance(result, dict) else result
            rows = [r for r in history_rows(company["id"], content if isinstance(content, list) else [], day_set)
                    if (r["company_id"], r["date"]) not in already]
            if not rows:
                empty += 1
                continue
            db.upsert("daily_prices", rows, on_conflict="company_id,date", ignore_duplicates=True)
            for r in rows:
                filled[(r["company_id"], r["date"])] = float(r["close"])
            run_log.update(rows_written=len(filled), requests=nepse.budget.total)
        summary.update({"rows_written": len(filled), "companies_without_trades": empty, "failed": failed[:20],
                        "nepse_requests": nepse.budget.total})

        # Events detected across the hole: re-judge them against the closes now stored.
        events = db.select_all("price_adjustments", select="company_id,ex_date,factor,prev_close_reported,prev_close_actual,prev_date,status,source,note",
                               prev_date=f"lt.{days[-1].isoformat()}", ex_date=f"gt.{days[0].isoformat()}", order="ex_date")
        changed = reassess(events, filled)
        if changed:
            db.upsert("price_adjustments", changed, on_conflict="company_id,ex_date")
        touched = readjust_companies(filled, changed, events)
        adjusted = 0
        for cid in touched:
            adjusted += int(db.rpc("apply_price_adjustments", {"p_company_id": cid}) or 0)
        summary.update({"events_spanning_hole": len(changed), "events_rejected": sum(c["status"] == "rejected" for c in changed),
                        "events_recomputed": sum(c["status"] != "rejected" for c in changed), "rows_readjusted": adjusted})
    except JobError as exc:
        run_log.finish("failed", str(exc), details=summary)
        raise
    run_log.finish("ok", f"{summary['rows_written']} rows for {', '.join(summary['dates'])}; "
                         f"{summary['events_rejected']} false adjustments rejected",
                   rows_written=summary["rows_written"], requests=summary["nepse_requests"], details=summary)
    write_summary("\n".join([
        "## Fill missing days", "",
        f"- Dates: {', '.join(summary['dates'])}. {summary['companies']} tradable companies, "
        f"{summary['rows_already_present']} rows were already present.",
        f"- **{summary['rows_written']} rows written** from NEPSE's history ({summary['nepse_requests']} requests); "
        f"{summary['companies_without_trades']} companies had no trade on those days, {len(summary['failed'])} failed.",
        f"- Adjustment events spanning the hole: {summary['events_spanning_hole']}; **{summary['events_rejected']} rejected** as artefacts, "
        f"{summary['events_recomputed']} recomputed; {summary['rows_readjusted']} price rows re-adjusted.", "",
    ]))


if __name__ == "__main__":
    run(main)
