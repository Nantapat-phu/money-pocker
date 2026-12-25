# The rules

Every calculation on the site, as plain functions. Nothing here imports React, the database or anything else from outside this folder, and [a test](../../tests/unit/structure.test.ts) keeps it that way. So the pages, the emails and the demo always agree on a number.

- **Amounts** are whole numbers of satang. ฿45 is `4500`.
- **Days** are text such as `'2026-11-22'`, in Thai time. No function reads the clock. The caller says what day it is.
- **A ledger** is everything one user has: accounts, categories, entries, loans and so on.

## Where to look

| Folder | What it works out |
|---|---|
| [`ledger`](ledger) | What has happened: balances, entries, loans, categories |
| [`calendar`](calendar) | What is still to be paid: bills, subscriptions, installments |
| [`insights`](insights) | What it means: the forecast, limits, trends and what to cut |
| [`commands`](commands) | What a user can change |
| [`reading`](reading) | One typed line into an entry, and a name into a category |
| [`import`](import) | A CSV or Excel file into entries |
| [`reports`](reports) | What is told outside the pages: alerts, emails, statements, pictures |

The files beside them are what all of these share, such as money, days and the types.

## Reading and changing

Reading is a function of the ledger and the day, such as the balance, the forecast or what is due.

Changing goes through a command in [`commands`](commands). A command takes the ledger, what was typed and the day. It answers with a list of changes, or throws a rule that was broken.

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
  form["A form"] --> command["Command"]
  ledger["Ledger"] --> command
  command -->|changes| browser["Browser<br>shows them at once"]
  command -->|the same changes,<br>worked out again| database[("Database<br>all of them or none")]
  command -->|changes| demo["Demo<br>keeps them in memory"]
```

The browser runs the command first, so the answer is quick. The server runs it again on fresh data before it saves.

## What counts

- A transfer between two accounts is neither income nor spending.
- Money lent, borrowed or paid back changes the balance only.
- Buying with a credit card is spending on that day. Paying the card bill is a transfer.
- In a shared subscription only the user's own part is spending.

The exact cases, with amounts, are in [counting rules](../../docs/test-cases/counting-rules.md) and [forecast](../../docs/test-cases/forecast.md).
