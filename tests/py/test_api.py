import http.client
import json
import threading
from http.server import HTTPServer

import pytest

from api.forecast import handler, key_of
from tests.py.test_forecast import weekends

SECRET = "very-secret"


@pytest.fixture
def ask(monkeypatch):
    monkeypatch.setenv("SUPABASE_SECRET_KEY", SECRET)
    monkeypatch.setattr(handler, "log_message", lambda *_: None)
    server = HTTPServer(("localhost", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()

    def send(body: str, key: str | None = key_of(SECRET)):
        connection = http.client.HTTPConnection("localhost", server.server_port)
        connection.request("POST", "/api/forecast", body, {"authorization": f"Bearer {key}"} if key else {})
        answer = connection.getresponse()
        return answer.status, json.loads(answer.read() or "null")

    yield send
    server.shutdown()


def question(**changes) -> str:
    history = weekends(90)
    return json.dumps({"first": str(history.first), "totals": history.totals, "months": [str(m) for m in history.months], "paydays": ["2026-11-20"], **changes})


def test_fct_21_only_the_site_gets_an_answer(ask):
    assert ask(question(), key=None)[0] == 401
    assert ask(question(), key=SECRET)[0] == 401
    status, answer = ask(question())
    assert status == 200
    # 6 days of work and 2 of a weekend
    assert answer["to_come"] == pytest.approx(320, rel=0.1)


def test_the_print_of_the_key_is_the_one_the_site_sends():
    # the same words are in tests/unit/forecast-round.test.ts
    assert key_of(SECRET) == "13808c5531d1e361625e61d9310dcd4eb349f87777f34d83df13b0d8d3f84bbf"


def test_too_few_days_have_no_answer(ask):
    assert ask(question(totals=[1] * 20)) == (200, {"to_come": None})


@pytest.mark.parametrize("body", ["", "{", "[]", question(first="soon"), question(totals=["x"] * 90), question(months=[])])
def test_a_broken_question_is_refused(ask, body):
    assert ask(body)[0] == 400


def test_a_huge_question_is_refused(ask):
    assert ask(" " * 200_000)[0] == 413


def test_no_key_in_the_settings_lets_nobody_in(ask, monkeypatch):
    monkeypatch.delenv("SUPABASE_SECRET_KEY")
    assert ask(question(), key=key_of(""))[0] == 401
