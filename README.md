# Money Pocker

Money Pocker is a personal finance site for people who log what they spend and still have nothing left at the end of the month. It shows where the money goes and says, while there are still days left to change it, how much of this month's income will be saved.

**Live site:** https://money-pocker.vercel.app. "Watch demo" opens the whole site with made-up data. It needs no account and saves nothing.

![The Overview page of the demo](docs/overview.png)

## The problem

A list of expenses answers "what did I buy?" but not the questions that matter during the month:

- Will I reach my saving goal, and if not, how much less do I have to spend a day?
- Which category is close to its limit?
- What still has to be paid before the month ends, and will the balance stay above zero?
- Who owes me money, and whom do I owe?

Each page of the site answers one of them.

## What it does

| Page | What it is for |
|---|---|
| Overview | What there is, how much of it can be spent a day, spending by week, the saving forecast, what is due, and a calendar with the entries of each day. It can be exported as Excel, CSV or PDF, and shared as pictures with the amounts hidden |
| Insights | What to do first, and the answers to three questions: will the money last, is spending going down, was every day logged. Below them where to cut, the balance day by day with its forecast, six months of spending and the entries per day |
| Transactions | Everything logged, with search and filters |
| Add transaction | Typing `iced tea 45` fills in the form and guesses the category. English and Thai both work |
| Accounts | Banks, e-wallets, cash and credit cards, with transfers and balance corrections |
| Goals | The saving goal, monthly limits, and a plan for the last days of the month |
| Upcoming | A calendar of bills, card bills, subscriptions shared with friends, and installments |
| Borrow and lend | Loans in both directions, paid back in parts |
| Settings | Categories, import from Excel or CSV, email alerts, a backup file by email, language |

The site is in English, with Thai as a choice in Settings. It counts in baht and uses the Thai time zone.

## How it is built

```mermaid
flowchart TB
  browser["Browser<br>React pages"] -->|sign in, server actions| next["Next.js on Vercel"]
  next -->|rights of the signed-in user| db[("Supabase<br>PostgreSQL with row level security")]
  db -->|schedule, every few minutes and every night| jobs["/api/jobs"]
  jobs --> mail["Gmail<br>alerts, summaries, backups"]
  jobs -->|daily totals only| model["/api/forecast<br>Python, scikit-learn"]
  model -->|expected spending| jobs
  jobs --> db
```

- **One place for the rules.** `src/domain` holds every calculation as plain functions that know nothing about React or the database. The pages, the emails and the demo all use the same ones.
- **The demo is the real site.** It runs the same commands on data in memory instead of the database, so nothing it shows is a mock-up.
- **Money is a whole number of satang**, never a decimal, so totals always add up.
- **Each user only reaches their own rows.** Row level security in PostgreSQL checks this on every table, also if the site itself has a bug. Changes go through database functions that apply all of an action or none of it.

### Two small models

Both are trained with scikit-learn in this repository. No outside AI service is called.

- **Forecast.** A ridge regression for each user, taught again every night with the daily totals of that user. It needs 60 days of entries, and it is only used when it was closer than the plain daily average on days that are already over. Otherwise the average is shown.
- **Category guess.** The site first looks at how the user logged that name before, then in a word list, and only then asks a model that runs in the browser. On 66 names it had not seen, the model gets 38 right and 2 wrong. It makes no guess for the other 26, because an empty field is easier to fix than a wrong one.

### Folders

| Folder | Content |
|---|---|
| `src/app` | Addresses of the site, and the endpoints the schedule calls |
| `src/features` | One folder for each part of the site, such as `goals` or `loans` |
| `src/domain` | The calculations and the commands |
| `src/ui`, `src/styles` | Shared controls, colours and sizes |
| `src/i18n` | The Thai translation |
| `api`, `ml` | The forecast endpoint, the two models and their training data |
| `supabase/migrations` | The database, one step at a time |
| `docs/test-cases` | What the site has to do, case by case |
| `tests` | The same cases as tests |

## Run it

You need Node.js 22 or newer.

```bash
git clone https://github.com/Nantapat-phu/money-pocker.git
cd money-pocker
npm ci
cp .env.example .env.local
```

The demo needs no accounts, only two lines in `.env.local` that are not empty:

```
NEXT_PUBLIC_SUPABASE_URL=http://localhost
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=any
```

Then run `npm run dev` and open http://localhost:3000/demo/overview.

### With your own accounts

1. Make a [Supabase](https://supabase.com) project and turn off sign-in with e-mail under Authentication, because the site uses only Google. In `supabase/migrations/20261224130100_job_schedule.sql`, change `money-pocker.vercel.app` to your own address. Then run the files of that folder in the order of their names.
2. In the Google Cloud Console, make an OAuth client for a web application. Its redirect URIs are `https://your-address/auth/google` and `http://localhost:3000/auth/google`. Put its id in `src/features/auth/google.ts`, and under Authentication in Supabase turn on Google with the same client. On your own computer sign in with Chrome, Edge or Firefox, because Safari keeps no secure cookie without https.
3. Fill in the settings, in `.env.local` and in the project on Vercel:

| Setting | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Address of the Supabase project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Its publishable key |
| `SUPABASE_SECRET_KEY` | Its secret key. Server only, used by the schedule |
| `GMAIL_USER` | The Gmail address that sends the emails |
| `GMAIL_APP_PASSWORD` | An app password of that address, not its normal password |

Emails and the nightly forecast only run on the deployed site, because the schedule in the database calls it.

## Tests

The site was built test cases first. [docs/test-cases](docs/test-cases/README.md) has 527 of them, with the expected values worked out by hand, and the tests carry the ID of their case.

| Command | What it checks | What it needs |
|---|---|---|
| `npm test` | Calculations, commands, emails, files | Node.js |
| `npm run test:db` | Row level security and the database functions | PostgreSQL 16 |
| `npm run test:e2e` | The built site in a browser, on computer, tablet and phone sizes, in both languages, with accessibility checks | PostgreSQL 16 and [PostgREST](https://postgrest.org) |
| `python -m pytest tests/py` | The forecast model and its endpoint | Python 3.13, `pip install -r requirements.txt pytest` |

The database tests expect PostgreSQL at `postgres://postgres:postgres@localhost:5432/postgres`. Set `TEST_DATABASE_URL` for another one, and `POSTGREST` when `postgrest` is not on the path. They make and drop their own databases. The browser tests need `npx playwright install chromium` once.

## Credits

- Names that teach the category model: [smart-spend](https://github.com/puttibenz/smart-spend) by Puttibenz ([MIT](ml/data/smart-spend-names.LICENSE.txt)), and the [Personal Expense Classification Dataset](https://www.kaggle.com/datasets/sahideseker/personal-expense-classification-dataset) by Sahide Seker (CC BY-SA 4.0, [changes](ml/data/kaggle-names.LICENSE.txt)).
- Fonts: Anuphan ([SIL Open Font License](src/app/fonts/OFL.txt)) and Gochi Hand.

All money data in this repository is made up.
