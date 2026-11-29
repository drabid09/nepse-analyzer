#!/usr/bin/env python3
"""One-time NEPSE index history import, safe to repeat.

Until now index_daily started on 23 Nov 2026, the first end-of-day run: NEPSE's
own API has no index history endpoint, and the company dataset has no index.
This reads `data/nepse/NEPSE_INDEX.csv` from the MIT-licensed
binayabaral/nepal-market-data repository (checked out by the workflow at a pinned
commit) and inserts the NEPSE Index (id 58) from 20 Jul 1997 into index_daily.

Checked before use (data-gaps review, 28-29 Nov 2026): its closes match NEPSE's
for 2 Oct, 5 Oct, 20 Nov and 23 Nov 2026 exactly, and a second scrape of the same
history is identical on all 6,740 days. A third, independent copy differs by more
than 0.5% on 8 days since 2006; those are not resolvable from the sources at hand.

Safety: before writing, every close the live and end-of-day jobs have already
stored for the NEPSE Index is compared with the CSV. Any difference above
Rs 0.01 stops the job with nothing written. Stored rows are never overwritten.

Cleaning, so nothing false is shown as fact:
  * open/high/low are left empty where the source repeats the close in all four
    (every day until mid-2016: the source holds the level only for that era);
  * high and low are left empty where the close falls outside them (17 days);
  * a turnover of 0 is left empty (the source has none before mid-2016);
  * rows on a Saturday are skipped (NEPSE has never traded on one; the two such
    rows, 27 Dec 2003 and 8 Sep 2007, are flat with no change and no turnover);
  * prev_close is the previous row's close, as the end-of-day job stores it.

Settings (environment): INDEX_CSV, path to NEPSE_INDEX.csv
(default dataset/data/nepse/NEPSE_INDEX.csv).
"""

from __future__ import annotations

import csv
import os
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import JobError, JobRun, Supabase, num, run, write_summary  # noqa: E402

NEPSE_INDEX_ID = 58
MATCH_TOLERANCE = 0.01   # rupees; NEPSE publishes the index to two decimals


def read_index_csv(path: Path) -> tuple[list[dict], dict]:
    """index_daily rows for the NEPSE Index, oldest first, plus counts of what was cleaned."""
    if not path.exists():
        raise JobError(f"{path} not found. The workflow checks the dataset out into ./dataset.")
    fixes = {"level_only": 0, "close_outside_range": 0, "no_turnover": 0, "saturday": 0, "unusable": 0, "duplicate_dates": 0}
    by_date: dict[str, dict] = {}
    with path.open(newline="") as handle:
        reader = csv.DictReader(handle)
        missing = {"published_date", "open", "high", "low", "close", "traded_amount"} - set(reader.fieldnames or [])
        if missing:
            raise JobError(f"{path.name} lacks column(s) {', '.join(sorted(missing))}; the source changed its format")
        for raw in reader:
            day = (raw.get("published_date") or "").strip()[:10]
            close = num(raw.get("close"))
            try:
                weekday = date.fromisoformat(day).weekday()
            except ValueError:
                fixes["unusable"] += 1
                continue
            if close is None or close <= 0:
                fixes["unusable"] += 1
                continue
            if weekday == 5:
                fixes["saturday"] += 1
                continue
            open_, high, low = num(raw.get("open")), num(raw.get("high")), num(raw.get("low"))
            if open_ == high == low == close:
                fixes["level_only"] += 1
                open_ = high = low = None
            elif high is not None and low is not None and not (low - 0.01 <= close <= high + 0.01 and low <= high):
                fixes["close_outside_range"] += 1
                high = low = None
            turnover = num(raw.get("traded_amount"))
            if not turnover:
                fixes["no_turnover"] += 1
                turnover = None
            if day in by_date:
                fixes["duplicate_dates"] += 1
            by_date[day] = {"index_id": NEPSE_INDEX_ID, "date": day, "open": open_, "high": high, "low": low,
                            "close": close, "turnover": turnover, "is_final": True}
    rows = [by_date[d] for d in sorted(by_date)]
    previous = None
    for row in rows:
        row["prev_close"] = previous
        previous = row["close"]
    return rows, fixes


def disagreements(rows: list[dict], stored: list[dict]) -> list[str]:
    """Days where a close already in index_daily differs from the CSV."""
    csv_close = {r["date"]: r["close"] for r in rows}
    out = []
    for s in stored:
        day = str(s["date"])[:10]
        if day in csv_close and abs(float(s["close"]) - csv_close[day]) > MATCH_TOLERANCE:
            out.append(f"{day}: stored {float(s['close']):.2f}, CSV {csv_close[day]:.2f}")
    return out


def main() -> None:
    path = Path(os.environ.get("INDEX_CSV", "dataset/data/nepse/NEPSE_INDEX.csv"))
    db = Supabase()
    # Logged as a "backfill" run (job_runs only accepts the jobs listed in its migration).
    run_log = JobRun(db, "backfill", source="csv")
    summary: dict = {"step": "nepse_index", "file": str(path)}
    try:
        rows, fixes = read_index_csv(path)
        if not rows:
            raise JobError(f"no usable rows in {path}")
        stored = db.select_all("index_daily", select="date,close", index_id=f"eq.{NEPSE_INDEX_ID}", order="date")
        stored_days = {str(s["date"])[:10] for s in stored}
        overlap = [r for r in rows if r["date"] in stored_days]
        summary.update({"csv_rows": len(rows), "csv_range": [rows[0]["date"], rows[-1]["date"]], "cleaned": fixes,
                        "already_stored": len(stored), "overlap_checked": len(overlap)})
        wrong = disagreements(rows, stored)
        if wrong:
            raise JobError(f"the CSV disagrees with NEPSE's own stored index on {len(wrong)} day(s), e.g. {'; '.join(wrong[:3])}. "
                           "Nothing written.")
        if not overlap:
            print("::warning::no day in common with the stored index, so the CSV could not be checked against NEPSE", flush=True)
        new = [r for r in rows if r["date"] not in stored_days]
        db.upsert("index_daily", new, on_conflict="index_id,date", ignore_duplicates=True, batch=1000)
        summary["rows_written"] = len(new)
    except JobError as exc:
        run_log.finish("failed", str(exc), details=summary)
        raise
    run_log.finish("ok", f"{summary['rows_written']} NEPSE Index days, {summary['csv_range'][0]} to {summary['csv_range'][1]}",
                   rows_written=summary["rows_written"], details=summary)
    write_summary("\n".join([
        "## NEPSE Index history", "",
        f"- CSV: {summary['csv_rows']} trading days, {summary['csv_range'][0]} to {summary['csv_range'][1]}.",
        f"- Checked against the {summary['already_stored']} days already stored: {summary['overlap_checked']} in common, all closes equal.",
        f"- **{summary['rows_written']} days written**; stored days left as they were.",
        f"- Cleaned: {summary['cleaned']}.", "",
    ]))


if __name__ == "__main__":
    run(main)
