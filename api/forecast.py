"""POST /api/forecast: the model behind an address, for the site itself and for nobody else.

It gets the daily totals of one user without a name, answers and forgets them.
"""

import hashlib
import hmac
import json
import os
from datetime import date
from http.server import BaseHTTPRequestHandler

from ml.forecast import History, forecast

#: Two years of days fit in this many times.
LARGEST = 100_000


def key_of(secret: str) -> str:
    """A print of the key of the database, which the site has too. The key itself never travels."""
    return hashlib.sha256(f"forecast {secret}".encode()).hexdigest()


def read(body: bytes) -> History:
    asked = json.loads(body)
    days = [date.fromisoformat(day) for day in (asked["first"], *asked["months"], *asked["paydays"])]
    months = days[1 : len(asked["months"]) + 1]
    history = History(days[0], [float(total) for total in asked["totals"]], months, days[len(months) + 1 :])
    history.month_of(history.first), history.month_of(history.last)
    return history


class handler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        secret = os.environ.get("SUPABASE_SECRET_KEY")
        if not secret or not hmac.compare_digest(self.headers.get("authorization", "").encode(), f"Bearer {key_of(secret)}".encode()):
            return self.answer(401)
        size = int(self.headers.get("content-length") or 0)
        if size > LARGEST:
            return self.answer(413)
        try:
            history = read(self.rfile.read(size))
        except (ValueError, TypeError, KeyError, StopIteration):
            return self.answer(400)
        return self.answer(200, {"to_come": forecast(history)})

    def answer(self, status: int, body: dict | None = None) -> None:
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())
