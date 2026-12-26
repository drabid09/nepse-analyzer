"""The company sync reports to job_runs, so the Data health page can show it."""

from __future__ import annotations

import pytest

import sync_companies
from common import JobError


@pytest.fixture
def log(monkeypatch):
    entries = []

    class Log:
        def __init__(self, db, job, **kw):
            entries.append(job)

        def finish(self, status, message, **values):
            entries.append((status, message, values))

    monkeypatch.setattr(sync_companies, "JobRun", Log)
    monkeypatch.setattr(sync_companies, "Supabase", lambda: None)
    monkeypatch.setattr(sync_companies, "NepseSource", lambda: None)
    return entries


def test_a_sync_is_reported(monkeypatch, log):
    monkeypatch.setattr(sync_companies, "sync", lambda db, nepse: (600, "600 companies, 547 tradable"))
    sync_companies.main()
    assert log == ["companies", ("ok", "600 companies, 547 tradable", {"rows_written": 600})]


def test_a_failed_sync_is_reported_and_still_fails(monkeypatch, log):
    def broken(db, nepse):
        raise JobError("NEPSE unreachable")
    monkeypatch.setattr(sync_companies, "sync", broken)
    with pytest.raises(JobError):
        sync_companies.main()
    assert log[1][:2] == ("failed", "NEPSE unreachable")
