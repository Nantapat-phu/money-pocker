<p align="center">
  <a href="https://money-pocker.vercel.app"><picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/wordmark-dark.svg">
    <img src="docs/images/wordmark-light.svg" alt="Money Pocker" width="340">
  </picture></a>
</p>

<p align="center">
  <a href="https://money-pocker.vercel.app/intro.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/cover.png">
    <source type="image/avif" srcset="docs/images/intro.avif">
    <img src="docs/images/intro.gif" alt="Money Pocker in thirty seconds. An iced tea for 45 baht is typed in one line, Pocker the wallet asks where the money went, and the Overview answers: 245 baht a day until 30 November and 838 baht expected saving. Then share pictures, PDF and Excel files, and the weekly email. It ends with the question: will anything be left at the end of the month?" width="100%">
  </picture></a>
</p>

<p align="center">
  <a href="https://money-pocker.vercel.app/demo/overview"><b>Watch the demo</b></a> &nbsp;·&nbsp;
  <a href="https://money-pocker.vercel.app/intro.mp4">Intro with sound</a> &nbsp;·&nbsp;
  <a href="https://money-pocker.vercel.app">Live site</a> &nbsp;·&nbsp;
  <a href="docs/pages.md">Every page</a> &nbsp;·&nbsp;
  <a href="#the-stack">Stack</a> &nbsp;·&nbsp;
  <a href="docs/README.md">Docs</a>
</p>

It is Sunday evening, 22 November. Fifty-seven entries have been logged this month: lunches, bus fares, the rent, a pair of shoes. Nothing is missing from the list. The list still can't say if there will be money left on the 30th.

That is the gap Money Pocker fills. It is a personal finance site for people who log what they spend and still end the month with nothing saved. It reads the same entries and answers the question while there are eight days left to do something about it:

> You can spend ฿245 a day until 30 November and still save your ฿1,000.

The demo opens on made-up data like this. It needs no account and saves nothing.

## The wallet that worries for you

Pocker is a **Pock**et and a Track**er** in one, and also what is left of the longer name, Money Pocket Tracker. Pocker's face is the first thing on the Overview, and it follows the money. You know how the month is going before you read a number.

<img src="docs/images/moods.png" alt="Three moods of Pocker. Angry: the balance is below zero, or nothing will be left to save. Normal: something will be left, but less than the goal. Rich: the goal is reached, or will be at this pace." width="100%">

## The rest of that evening

### 20:30. How am I doing?

<a href="docs/pages.md#overview"><img src="docs/images/overview.png" alt="The Overview page: a balance of 3,481 baht, 245 baht a day until 30 November, spending by week, a forecast saving of 838 baht and four things coming up" width="100%"></a>

There is ฿3,481 in three accounts, which sounds like plenty. The Overview takes away what is still due and what should be saved, and turns the rest into an amount for each day. At the usual pace the month ends with ฿838 saved, so ฿162 is missing. Spending ฿21 less a day closes the gap.

### 20:32. What should I do about it?

<a href="docs/pages.md#insights"><img src="docs/images/insights.png" alt="The Insights page: leave Shopping until 1 December, three questions with their answers, categories close to their limit, and the balance day by day with a forecast" width="100%"></a>

Insights starts with one thing to do. Shopping is ฿190 over its limit, and the page names the purchase that took it over: shoes, ฿575, on the 18th. If nothing more is bought there, about ฿278 more is left on the 30th, and that is enough for the goal.

The three questions beside it are the ones people ask themselves. Will my money last? Am I spending less than before? Did I log every day?

### 20:35. Yesterday's iced tea

<img src="docs/images/quick.png" alt="Quick add: iced tea 45 yesterday cash becomes an item name, an amount, an account, a date and the category Drinks" width="400" align="right">

Logging has to be quicker than forgetting. In Quick add, one line is enough:

`iced tea 45 yesterday cash`

The site reads the name, the amount, the day and the account, then picks a category from how you logged it before. It reads Thai too, so `กาแฟ 65 เมื่อวาน` works the same way.

Months of old entries can come in from Excel or CSV. The file is read on your own device. Every row is shown before anything is saved, and one button takes the whole import back.

<br clear="right">

### 20:40. Trying out next week

<a href="docs/pages.md#goals"><img src="docs/images/goals.png" alt="The Goals page: a slider for how much to spend a day on wants, a plan for which categories to cut, and which categories go up or down over months" width="100%"></a>

"Spend less" is hard to follow. On the Goals page a slider asks how much a day, and the expected saving moves along with it. Below, the site splits the cut into ฿130 less on Shopping and ฿40 less on Entertainment. **Use this plan** turns that into new limits.

### 20:45. What is about to leave?

<a href="docs/pages.md#upcoming"><img src="docs/images/upcoming.png" alt="The Upcoming page: five weeks of bills, card bills, subscriptions, installments and money coming in, with what is due on the chosen day" width="100%"></a>

Rent, a laptop installment and the card bill take ฿3,640 in the first five days of December. Upcoming shows this in November. Pressing Pay logs the expense and moves the date on to the next round. If friends share a subscription, the same press writes down what each of them owes.

### On the bus the next morning

<img src="docs/images/phones.png" alt="Three phones showing Overview, Insights and Upcoming" width="100%">

All pages work on a phone and a tablet. The plus button sits under the thumb, because logging is what people open the site for most often. If a day goes by with nothing logged, an email can ask about it in the evening.

## Everything it does

| Page | The question it answers |
|---|---|
| [Overview](docs/pages.md#overview) | How am I doing right now? |
| [Insights](docs/pages.md#insights) | What should I do first, and why? |
| [Transactions](docs/pages.md#transactions) | Where is that entry I got wrong? |
| [Add transaction](docs/pages.md#add-transaction) | What will this purchase do to my month? |
| [Accounts](docs/pages.md#accounts) | How much do I have, and where is it? |
| [Goals](docs/pages.md#goals) | How much less do I have to spend, and on what? |
| [Upcoming](docs/pages.md#upcoming) | What still has to be paid, and when? |
| [Borrow and lend](docs/pages.md#borrow-and-lend) | Who owes me, and whom do I owe? |

Around the pages there are notifications in the site and by email, monthly summaries, backup files by email, a statement of any days as PDF or Excel, and pictures of the month to share, with the amounts hidden unless you choose to show them. The site is in English, with Thai as a choice in Settings. It counts in baht and uses Thai time.

## How it is built

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/built-dark.svg">
  <img src="docs/images/built-light.svg" alt="The browser talks to Next.js on Vercel, which reads and writes Supabase with the rights of the signed-in user. A schedule in the database calls the jobs, which send mail through Gmail and ask the forecast model. Below is one day in Thailand: the reminder and the summary every 5 minutes, each at the time you chose, the forecast at 00:10, old server logs deleted at 03:30, alerts and backup at 19:00." width="100%">
</picture>

Four decisions hold it together.

**The rules live in one place.** [`src/domain`](src/domain/README.md) holds every calculation as plain functions that know nothing about React or the database. The pages, the emails and the demo all use the same ones, so they can't disagree.

**The demo is the real site.** It runs the same commands on data in memory instead of the database, so nothing in it is a mock-up.

**Money is a whole number of satang.** A total never drifts by a rounding error.

**Each user only reaches their own rows.** PostgreSQL checks this on every table, even if the site itself has a bug. A change goes through a database function that applies all of an action or none of it. Full card numbers, expiry dates and security codes have no field anywhere, because what is never stored can't leak. More in [`supabase`](supabase/README.md).

### Two small models

Both are trained with scikit-learn in this repository, and no outside AI service is called. [`ml`](ml/README.md) explains them.

| | Forecast | Category guess |
|---|---|---|
| What it does | Expects how much will still go to wants this month | Suggests a category for a new name |
| How | A ridge regression for each user, taught again every night with that user's daily totals | How the user logged the name before, then a word list, then a model that runs in the browser |
| When it stays quiet | Under 60 days of entries, or when the plain daily average was closer on days already over | When it is not sure enough |
| Result | Checked against each user's own past days every night | On 66 names it had not seen: 38 right, 2 wrong, no guess for 26 |

An empty field is easier to fix than a wrong one, so the category model is allowed to say nothing.

## The stack

| Part | Used | For |
|---|---|---|
| **Website** | [Next.js](https://nextjs.org) 16, App Router and server actions | Pages, saving, and the endpoints the schedule calls |
| | [React](https://react.dev) 19 | The interface |
| | [TypeScript](https://www.typescriptlang.org) 5.9 | The language of the site and the rules |
| | [Tailwind CSS](https://tailwindcss.com) 4, with own CSS and design tokens | Colours, sizes and layout |
| | [Motion](https://motion.dev) 15 | Animation |
| | Own SVG and CSS | Charts, calendar, icons and Pocker |
| | Anuphan and Gochi Hand | Fonts, for Thai and English |
| **Data and sign-in** | [Supabase](https://supabase.com) | Hosts everything in this part |
| | PostgreSQL, with row level security and database functions | Storage, and who may reach which row |
| | Supabase Auth with Google | Sign-in, so the site never holds a password |
| | Supabase Storage | Profile pictures |
| | `pg_cron` and `pg_net` | The schedule for emails and forecasts |
| | `@supabase/supabase-js` 2, `@supabase/ssr` 0.12 | Reaching all of it from Next.js |
| **Models** | [Python](https://www.python.org) 3.13, [scikit-learn](https://scikit-learn.org) 1.10, NumPy | The forecast and the category guess |
| **Files and email** | [Nodemailer](https://nodemailer.com) 11 with Gmail | Alerts, summaries and backups |
| | [Papa Parse](https://www.papaparse.com) 5, `read-excel-file` 9 | Importing CSV and Excel |
| | `write-excel-file` 4 | Excel export and backup files |
| | [`@react-pdf/renderer`](https://react-pdf.org) 4 | The PDF statement and the one-page summary |
| | Canvas in the browser | Pictures to share |
| **Tests and checks** | [Vitest](https://vitest.dev) 5 | Rules, emails, files and database |
| | [Playwright](https://playwright.dev) 1.63 | The whole site in a browser |
| | [axe-core](https://github.com/dequelabs/axe-core) 4.14 | Accessibility |
| | [PostgREST](https://postgrest.org) and `pg` 8 | A local stand-in for Supabase |
| | [pytest](https://pytest.org), [Ruff](https://docs.astral.sh/ruff/) | The Python code |
| | [ESLint](https://eslint.org) 10 | The TypeScript code |
| **Running it** | [Vercel](https://vercel.com), in Singapore | Hosting. Each merge to `main` goes live |
| | GitHub | Code, pull requests and this page |
| | Node.js 22 or newer, npm | Building |

## How it was made

Each step had to answer something before the next one could start.

1. **Problem.** People who log every purchase already know what they bought. What they can't see is where the month is heading.
2. **Requirements.** Each feature got a rule for when it counts as done. A feature that answered none of the questions above was left out.
3. **System.** Use cases, then the tables. Money that is lent, moved or paid in parts has to be stored in a way that never counts it twice.
4. **Screens.** The pages were drawn, compared and approved before any code.
5. **Test cases.** 456 of them, with the expected amounts worked out by hand, were in this repository before the first line of the website.
6. **Code.** One pull request at a time, each starting from a failing test.
7. **Use.** Trying the finished site changed it again. The first Overview answered so many questions that none stood out, so the analysis moved to a page of its own, Insights.

There are 562 test cases now. The ones added later are there because somebody found something, and each was written before its fix. [Read them](docs/test-cases/README.md).

## Around the repository

| Folder | What is in it |
|---|---|
| [`docs`](docs/README.md) | Every page and its flow, and what the site has to do, case by case |
| `src/app` | The addresses of the site, and the endpoints the schedule calls |
| `src/features` | One folder for each part of the site, such as `goals` or `loans` |
| [`src/domain`](src/domain/README.md) | The calculations and the commands |
| `src/ui`, `src/styles` | Shared controls, charts, colours and sizes |
| `src/lib` | The way to Supabase, Gmail and the model |
| `src/i18n` | The Thai translation |
| [`ml`](ml/README.md), `api` | The two models, their training data and the forecast endpoint |
| [`supabase`](supabase/README.md) | The database, one step at a time |
| [`tests`](tests/README.md) | The test cases as tests |

## Run it

You need Node.js 22 or newer. The demo needs no accounts.

```bash
git clone https://github.com/Nantapat-phu/money-pocker.git
cd money-pocker
npm ci
cp .env.example .env.local
```

Fill in the first two lines of `.env.local` like this. The demo never uses them, but the site does not start without them:

```
NEXT_PUBLIC_SUPABASE_URL=http://localhost
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=any
```

Then run `npm run dev` and open http://localhost:3000/demo/overview.

`npm test` runs the quickest tests. The others need PostgreSQL, and [`tests`](tests/README.md) says how to set them up.

## Credits

- Names that teach the category model: [smart-spend](https://github.com/puttibenz/smart-spend) by Puttibenz ([MIT](ml/data/smart-spend-names.LICENSE.txt)), and the [Personal Expense Classification Dataset](https://www.kaggle.com/datasets/sahideseker/personal-expense-classification-dataset) by Sahide Seker (CC BY-SA 4.0, [changes](ml/data/kaggle-names.LICENSE.txt)).
- Fonts: Anuphan ([SIL Open Font License](src/app/fonts/OFL.txt)) and Gochi Hand.

All money data in this repository is made up.
