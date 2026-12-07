"""The watchdog emails once per problem, not once per hour."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from watchdog import should_alert

NOW = datetime(2026, 12, 2, 10, 20, tzinfo=timezone.utc)


def run(hours_ago: float, keys: list[str], alerted: bool, status: str = "failed") -> dict:
    return {"status": status, "started_at": (NOW - timedelta(hours=hours_ago)).isoformat(),
            "details": {"keys": keys, "alerted": alerted}}


def test_all_clear_never_alerts():
    assert should_alert([], [run(1, ["run-114"], True)], NOW) == (False, [])


def test_first_sighting_alerts():
    assert should_alert(["run-114"], [run(1, [], False, "ok")], NOW) == (True, ["run-114"])


def test_same_problem_next_hour_is_quiet():
    alert, new = should_alert(["run-114"], [run(1, ["run-114"], True)], NOW)
    assert not alert and new == []


def test_new_problem_alongside_known_one_alerts():
    assert should_alert(["run-114", "storage"], [run(1, ["run-114"], True)], NOW) == (True, ["storage"])


def test_reminder_after_a_day_of_silence():
    history = [run(1, ["run-114"], False), run(23, ["run-114"], False), run(25, ["run-114"], True)]
    assert should_alert(["run-114"], history, NOW)[0]


def test_no_reminder_within_a_day():
    history = [run(1, ["run-114"], False), run(20, ["run-114"], True)]
    assert not should_alert(["run-114"], history, NOW)[0]


def test_rows_from_before_keys_existed_alert_once():
    old = {"status": "failed", "started_at": (NOW - timedelta(hours=1)).isoformat(), "details": {"failed": ["x"]}}
    assert should_alert(["run-114"], [old], NOW)[0]
