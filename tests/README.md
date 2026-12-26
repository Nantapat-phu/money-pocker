# Tests

Each test carries the ID of its case, such as `LED-01`. The cases are in [`docs/test-cases`](../docs/test-cases/README.md), so a failing test leads straight to what the site should have done.

| Command | Folder | What it checks | What it needs |
|---|---|---|---|
| `npm test` | [`unit`](unit) | Calculations, commands, emails, files | Node.js |
| `npm run test:db` | [`db`](db) | Row level security and the database functions | PostgreSQL 16 |
| `npm run test:e2e` | [`e2e`](e2e) | The built site in a browser, on computer, tablet and phone sizes, in both languages, with accessibility checks | PostgreSQL 16 and [PostgREST](https://postgrest.org) |
| `python -m pytest tests/py` | [`py`](py) | The forecast model and its endpoint | Python 3.13, `pip install -r requirements.txt pytest` |
| `npm run types`, `npm run lint` | | Types and style | Node.js |

Every pull request and every push to `main` runs all of these except the browser tests, in [`checks.yml`](../.github/workflows/checks.yml).

No test needs an account at Supabase, Google or Vercel. [`start-api.ts`](db/start-api.ts) stands in for them.

**PostgreSQL** is expected at `postgres://postgres:postgres@localhost:5432/postgres`. Set `TEST_DATABASE_URL` for another one, and `POSTGREST` when `postgrest` is not on the path. The tests make and drop their own databases.

**The browser** has to be installed once, with `npx playwright install chromium`.

The tests set their own clock, usually to Sunday 22 November 2026, and all amounts in [`fixtures`](fixtures) are made up.
