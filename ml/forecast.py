"""How much a user is likely to spend on wants by the end of the month.

One ridge regression for each user, taught again every day with nothing but the daily totals of that user. The answer
is only used when it was closer than the plain daily average on days that are already over.
"""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta

import numpy as np
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

DAY = timedelta(days=1)
#: Fewer days say too little about a week or a month.
ENOUGH_DAYS = 60
#: How far back the test goes, how many days lie between two tries, and how many days the first try can learn from.
TEST_DAYS, TEST_STEP, FIRST_LESSON = 60, 3, 28
#: How strongly the weights are held small. A few months of days are easy to learn by heart.
ALPHA = 10.0


@dataclass(frozen=True)
class History:
    """`totals` has the wants of each day that is over, from the day of the first entry, with a 0 for a day without any."""

    first: date
    totals: Sequence[float]
    #: The first day of each month that is needed, in order. The last one is the first day after this month.
    months: Sequence[date]
    #: The days on which money came in, or will.
    paydays: Sequence[date] = ()

    @property
    def last(self) -> date:
        return self.first + (len(self.totals) - 1) * DAY

    def until(self, day: date) -> "History":
        """What was known at the end of that day."""
        return History(self.first, self.totals[: (day - self.first).days + 1], self.months, self.paydays)

    def month_of(self, day: date) -> tuple[date, date]:
        """The first day of the month of `day`, and the first day after it."""
        after = next(i for i, start in enumerate(self.months) if start > day)
        return self.months[after - 1], self.months[after]


def _signs(history: History, day: date, before: Sequence[float]) -> list[float]:
    """What the model knows of a day before it comes: weekday, part of the month, days since money came in, last 7 days."""
    start, end = history.month_of(day)
    part = (day - start).days / (end - start).days
    since = min(((day - paid).days for paid in history.paydays if paid <= day), default=31)
    last = before[-7:]
    return [*(float(day.weekday() == i) for i in range(7)), part, float(part < 1 / 3), float(part >= 2 / 3), min(since, 31), sum(last) / len(last) if last else 0.0]


def expected_days(history: History, until: date) -> list[float]:
    """The wants of every day that is still to come before `until`, as the model sees them."""
    totals = list(history.totals)
    days = [history.first + i * DAY for i in range(len(totals))]
    model = make_pipeline(StandardScaler(), Ridge(alpha=ALPHA))
    model.fit(np.array([_signs(history, day, totals[:i]) for i, day in enumerate(days)]), np.array(totals))
    expected: list[float] = []
    for i in range(1, (until - history.last).days):
        # a day further on leans on the days that were worked out before it
        signs = _signs(history, history.last + i * DAY, totals + expected)
        expected.append(max(0.0, float(model.predict(np.array([signs]))[0])))
    return expected


def spent_since(history: History, start: date) -> float:
    return sum(history.totals[max(0, (start - history.first).days) :])


def by_average(history: History, until: date) -> float:
    """The plain way: the daily average of the month goes on."""
    start, _ = history.month_of(history.last)
    return spent_since(history, start) / ((history.last - start).days + 1) * ((until - history.last).days - 1)


def by_model(history: History, until: date) -> float:
    return sum(expected_days(history, until))


def average_errors(history: History) -> tuple[float, float]:
    """How far the model and the plain average were off, on days that are over. Each try knows only the days before it."""
    ours, plain = [], []
    first = max(history.first + (FIRST_LESSON - 1) * DAY, history.last - TEST_DAYS * DAY)
    for back in range((history.last - first).days, 0, -TEST_STEP):
        then = history.until(history.last - back * DAY)
        until = min(then.month_of(then.last)[1], history.last + DAY)
        if (until - then.last).days < 2:
            continue  # the last day of a month has nothing left to say
        truth = sum(history.totals[len(then.totals) : (until - history.first).days])
        ours.append(abs(by_model(then, until) - truth))
        plain.append(abs(by_average(then, until) - truth))
    return float(np.mean(ours)), float(np.mean(plain))


def use_model(days: int, ours: float, plain: float) -> bool:
    """`days` are the days since the first entry. A tie goes to the plain average, which is easier to explain."""
    return days >= ENOUGH_DAYS and ours < plain


def forecast(history: History) -> float | None:
    """The wants from today, the day after the last one, to the end of its month. None when the average does it better."""
    today = history.last + DAY
    days = (today - history.first).days
    if days < ENOUGH_DAYS or not use_model(days, *average_errors(history)):
        return None
    return by_model(history, history.month_of(today)[1])
