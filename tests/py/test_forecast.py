import random
from datetime import date, timedelta

import pytest

import ml.forecast as ml
from ml.forecast import (
    History,
    average_errors,
    by_average,
    by_model,
    forecast,
    use_model,
)

LAST = date(2026, 11, 22)
MONTHS = [*(date(2026, m, 1) for m in range(1, 13)), date(2027, 1, 1)]


def weekends(days: int = 90, last: date = LAST) -> History:
    """100 on Saturdays and Sundays, 20 on other days."""
    first = last - timedelta(days=days - 1)
    return History(first, [100 if (first + timedelta(days=i)).weekday() >= 5 else 20 for i in range(days)], MONTHS)


def test_fct_09_under_60_days_uses_the_formula():
    assert not use_model(59, 1, 100)
    assert use_model(60, 1, 100)
    assert forecast(weekends(59)) is None  # the first entry was 59 days ago
    assert forecast(weekends(60)) is not None


@pytest.mark.parametrize(("ours", "is_used"), [(119, True), (120, False), (121, False)])
def test_fct_10_the_model_has_to_beat_the_formula(ours, is_used, monkeypatch):
    assert use_model(90, ours, 120) is is_used
    monkeypatch.setattr(ml, "average_errors", lambda _: (ours, 120))
    assert (forecast(weekends()) is not None) is is_used


def test_fct_11_the_backtest_never_looks_ahead():
    history = weekends()
    then = date(2026, 10, 10)
    known = (then - history.first).days + 1
    changed = History(history.first, [*history.totals[:known], *(9_999 for _ in history.totals[known:])], MONTHS)
    until = date(2026, 11, 1)
    assert by_model(history.until(then), until) == by_model(changed.until(then), until)
    assert by_average(history.until(then), until) == by_average(changed.until(then), until)


def test_fct_11_every_try_of_the_backtest_gets_only_the_past(monkeypatch):
    seen = []
    monkeypatch.setattr(ml, "by_model", lambda then, until: seen.append((then.last, until)) or 0.0)
    average_errors(weekends())
    assert len(seen) >= 15
    assert all(last + timedelta(days=1) < until <= LAST + timedelta(days=1) for last, until in seen)


def test_fct_12_the_model_learns_weekends():
    history = weekends()
    until = date(2026, 12, 1)
    # 22 days hold 7 days of a weekend and 15 others
    assert by_average(history, until) == pytest.approx(1000 / 22 * 8)
    assert abs(by_model(history, until) - 320) < abs(by_average(history, until) - 320) / 2
    ours, plain = average_errors(history)
    assert ours < plain


def test_fct_13_never_takes_back_what_is_spent(monkeypatch):
    first = LAST - timedelta(days=89)
    # a month that gets cheaper every day would go below zero
    history = History(first, [max(0, 9_000 - 110 * i) for i in range(90)], MONTHS)
    monkeypatch.setattr(ml, "average_errors", lambda _: (1, 2))
    assert forecast(history) >= 0
    assert all(day >= 0 for day in ml.expected_days(history, date(2026, 12, 1)))


def test_fct_14_another_user_changes_nothing():
    before = forecast(weekends())
    forecast(History(date(2026, 7, 1), [random.Random(i).random() * 9_000 for i in range(145)], MONTHS))
    assert forecast(weekends()) == before


def test_a_month_can_start_on_another_day(monkeypatch):
    monkeypatch.setattr(ml, "average_errors", lambda _: (1, 2))
    months = [date(2026, m, 25) for m in range(6, 13)]
    history = History(LAST - timedelta(days=89), [10] * 90, months)
    assert history.month_of(LAST) == (date(2026, 10, 25), date(2026, 11, 25))
    # 23 and 24 November
    assert forecast(history) == pytest.approx(20)


def test_the_first_day_of_a_month_has_all_of_it_to_come(monkeypatch):
    monkeypatch.setattr(ml, "average_errors", lambda _: (1, 2))
    history = History(date(2026, 8, 1), [10] * 122, MONTHS)
    assert history.last == date(2026, 11, 30)
    assert forecast(history) == pytest.approx(310)


def test_nothing_was_ever_spent():
    assert forecast(History(date(2026, 8, 1), [0] * 100, MONTHS)) is None
