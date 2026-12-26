# Test cases

562 test cases for Money Pocker. 456 of them were written before any website code, and 106 came later, each before the change it belongs to. Together they cover every acceptance criterion and every counting rule. [coverage.md](coverage.md) shows which case checks which requirement.

| Module | ID | Cases |
|---|---|---:|
| [Counting rules](counting-rules.md) | LED | 21 |
| [Accounts and cards](accounts.md) | ACC | 34 |
| [Income, spending and transfers](transactions.md) | TXN | 47 |
| [Quick add](quick-add.md) | QCK | 26 |
| [Guessing, odd amounts and repeating costs](smart-help.md) | GES | 26 |
| [Categories](categories.md) | CAT | 15 |
| [Overview and Insights pages](overview.md) | OVW | 49 |
| [Forecast](forecast.md) | FCT | 21 |
| [Goals and limits](goals.md) | GOL | 28 |
| [Subscriptions](subscriptions.md) | SUB | 24 |
| [Installments](installments.md) | INS | 10 |
| [Upcoming page](calendar.md) | CAL | 16 |
| [Borrow and lend](loans.md) | LON | 13 |
| [Notifications and reminders](notifications.md) | NOT | 43 |
| [Reports](reports.md) | RPT | 24 |
| [Import data](import.md) | IMP | 39 |
| [Feedback](feedback.md) | FBK | 12 |
| [Sign in and demo](sign-in-and-demo.md) | AUT | 28 |
| [Profile and settings](profile-and-settings.md) | SET | 20 |
| [Whole site](whole-site.md) | WEB | 36 |
| [Database rules](database.md) | DBS | 10 |
| [Thai inputs](thai-inputs.md) | THA | 20 |

## How to read a case

- **ID** never changes. New cases go at the end of their module, and an ID is not used again.
- **Covers** is the acceptance criterion, such as C3. "Rules" means a counting rule.
- **Level** says where the test runs.
- **Then** holds expected values worked out by hand from the requirements. If a test disagrees with its case, check the requirement before changing either one.

| Level | Runs with | Cases | Needs Supabase or Vercel |
|---|---|---:|---|
| unit | Vitest on `src/domain` and on server code with the outside service replaced | 313 | No |
| py | pytest on `ml/` and `api/` | 7 | No |
| db | A local PostgreSQL 16 with the project's schema | 41 | No |
| demo | Playwright on the demo, plus the signed-in pages with a local database | 185 | No |
| check | A person or a script reads the result | 8 | Some |
| live | The deployed site with real sign in | 8 | Yes, so these wait |

## How to use them

This follows test-driven development, one case at a time:

1. Take the next case and write it as a test. Put the ID in the test's name, such as `test('LED-01 a transfer moves money without counting as income or spending')`.
2. Run it and see it fail for the expected reason.
3. Write the smallest code that makes it pass.
4. Run the other tests of that module, tidy up, and commit.

A case with several inputs can become one test per input. The tests are in [`tests`](../../tests), with the ID in their names. The order they were made in: LED, DBS, ACC, CAT, TXN, QCK, GES, OVW, FCT, GOL, SUB, INS, CAL, LON, NOT, RPT, IMP, FBK, AUT, SET, THA, WEB.

## Shared starting point

Unless a case says otherwise, today is **Sunday 22 November 2026** in Thailand (Asia/Bangkok), with 22 days of the month gone and 8 left. Tests must set this clock and never read the real one. All data is invented.

**November sample**, in [`tests/fixtures/november-2026.csv`](../../tests/fixtures/november-2026.csv), has 57 entries from 1 to 22 November. "linked_to" names the bill, installment, subscription or loan that an entry belongs to.

| | Values |
|---|---|
| Opening balances | Everyday 197 (bank, main), Wallet 340 (e-wallet), Cash 162, Credit card 0 (bill day 5) |
| Balances after 22 Nov | Everyday 3,330, Wallet 411, Cash 380, Credit card -640, total 3,481 |
| Saving goal and paydays | 1,000 a month. Days 1 and 20 |
| Limits, Wants | Shopping 500, Entertainment 700, Drinks 500, Subscriptions 300 |
| Limits, Needs | Food 3,300, Rent 1,500, Installments 1,500, Utilities 650, Transport 850, Phone 550, Health 300, Personal care 200 |
| Subscriptions | Music family 240, split with Bank, Fah and Jane, next due 12 Dec. Video plan 438, split with Mint, next due 17 Dec. Cloud storage 35, not shared, next due 25 Nov |
| Installment | Laptop, 10 payments of 1,500, day 5, 4 paid including November |
| Bills | Rent 1,500 on day 1. Phone 550 on day 10. Both paid for November |
| Loans | Mint owes 300 (due 24 Nov) and 219 (no date). The user owes Ploy 300 of 500 (due 30 Nov) |
| Log again | Iced tea 45, BTS 45, Dinner 120, Lunch 65 |

Load the sample as it is, not by pressing Pay. In November each friend paid their part of Music family directly, so only the user's 60 is in the file and no friend owes anything for that round. From December the user pays the full 240 and the normal rules apply (SUB-09).

**Excel sample**, in [`tests/fixtures/excel-sample-2026.csv`](../../tests/fixtures/excel-sample-2026.csv), has 224 entries from September to November 2026 and an opening balance of 2,600. The same data is in the project's sample Excel dashboard, so its totals are a second source to compare with. It runs to the end of the month, so set the clock to 30 November 2026 for these cases. It names some categories differently: "Personal Care" is Personal care and "Entertainment & Social" is Entertainment. A row with `adjustment` set to yes changes the balance only.

## Decisions made while writing

The requirements left these open. Each choice can be changed later by changing its cases.

| # | Topic | Choice | Cases |
|---|---|---|---|
| 1 | Expected saving | Expected income, minus spending so far, minus the Wants still expected, minus the everyday Needs still expected, minus the Need payments still due this month. The Wants still expected are the larger of the daily average for the days left and the want subscriptions still due, so those are not taken away twice. Rent, bills and installments are not averaged over the days left | FCT-01 to FCT-05 |
| 2 | Income before a payday | Until the last payday of the month has passed, use the larger of what is recorded and last month's total | FCT-06 |
| 3 | Subscription paid a full month early | The next date is always later than the one just settled. Otherwise a round could never be paid | SUB-18 |
| 4 | Splitting an amount that does not divide evenly | Friends are rounded down to the satang and the user takes the rest | SUB-04, SUB-05 |
| 5 | Undoing a shared payment | Everything goes back, unless a friend has already paid their share | SUB-19, SUB-20 |
| 6 | Dates in the future | Not allowed for entries, in the form, in Quick add and in imports | TXN-11, QCK-09, IMP-17 |
| 7 | Dates without a year in Quick add | This year. If that is in the future, last year, but only within the past 6 months | QCK-08, QCK-09 |
| 8 | A month that starts on another day | Start days 1 to 15 use the name of the month the period starts in. Start days 16 to 28 use the next month's name. So 25 Nov to 24 Dec is December, and every month has one name | LED-19, LED-21 |
| 9 | Limits | Exactly 100% is near, above is over. "Near" alerts are for Wants only, because a fixed rent always reaches 100% | GOL-05, NOT-03 |
| 10 | Target for the Wants alert | The sum of the limits on want categories. With no such limit there is no alert | NOT-04, NOT-05 |
| 11 | ML or formula | ML needs 60 calendar days since the first entry and a smaller error than the formula. A tie goes to the formula | FCT-09, FCT-10 |
| 12 | Equal rows inside one import file | Both come in with a note, because two equal bus fares in a day are normal | IMP-15 |
| 13 | Buddhist years in a file | Read as the same year in the common calendar, and shown before saving | IMP-18 |
| 14 | "Logged today" | An entry dated today, or a day marked as no spending | NOT-25, NOT-26 |
| 15 | New user with no entries | Pocker is normal, not angry | OVW-34 |
| 16 | The last visible category of a kind | It cannot be deleted or hidden | CAT-14 |
| 17 | Subscription paid more than a month late | The user's rule holds: one month after the day it was paid. A round that was never paid is not chased. To log an older payment, set the date it was paid | SUB-23 |

## Notes for whoever writes the code

- The approved tables accept some things that must be refused. The server has to check them, not only the form: see DBS-08.
- Starter categories have no description in the database. An empty description shows the site's own text in the user's language (CAT-15).
- The word list points to starter categories by name. After a rename, names logged before still work (GES-10), and a new name simply gets no guess.
- Transactions have no version column. DBS-09 can compare the old values in the update itself, so the schema does not have to change.
- Work with satang as whole numbers, or with decimals. Never add amounts as floating point (LED-17).
