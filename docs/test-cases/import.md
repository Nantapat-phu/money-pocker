# Import data

Example columns: Day, Detail, Group, Baht, From, Memo. The November sample is already in the site.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| IMP-01 | P1 | unit | Excel and CSV files with the same rows give the same preview | Read the same 10 rows as .xlsx and as .csv | The same dates, names, amounts, categories and accounts |
| IMP-02 | P1 | unit | Columns are matched by their names | Read a file with Day, Detail, Group, Baht, From and Memo | Date, Item name, Category, Amount, Paid from. Memo is set to Do not use |
| IMP-03 | P1 | demo | The user can change a match | Change Memo to Item name and Detail to Do not use | The preview shows the memo text as the names at once |
| IMP-04 | P1 | unit | A file without a date or an amount column cannot go on | Read a file with only Detail and Group | It says which columns are missing. Import is off |
| IMP-05 | P1 | unit | Two amount columns, or a minus sign, tell income from spending | Money in 500 and Money out 65. Then one column with 500 and -65 | Both files give income 500 and expense 65 |
| IMP-06 | P1 | unit | A file with no minus signs asks what the amounts are | One amount column with 65, 45 and 120 only | It asks whether they are spending or income, with spending chosen first |
| IMP-07 | P1 | unit | Dates are read day first | "03/04/2026", "22 Nov 2026", "2026-11-22" and a real Excel date | 3 Apr 2026 (not 4 March), 22 Nov 2026, 22 Nov 2026 and the same day as in Excel |
| IMP-08 | P1 | unit | Amounts written in common ways are read | "1,290.50", "฿65" and "65 THB" | 1,290.50, 65 and 65 |
| IMP-09 | P1 | unit | Amounts with more than 2 decimals are rounded in the open | 12.345 | The preview shows 12.35 and a note that it was rounded |
| IMP-10 | P1 | demo | Only Excel and CSV files up to 5 MB are accepted | Try a .pdf, a file of 5.1 MB, an empty file and a .pdf renamed to .xlsx | Each gets its own clear message. The page still works |
| IMP-11 | P1 | demo | Every row is shown before anything is saved | Choose a file with 6 good rows and 3 bad ones, then press Cancel | 6 are ready and 3 are left out with reasons. After Cancel there are still 57 entries |
| IMP-12 | P1, J6 | demo | Categories are guessed and can be changed in the preview | A row named "Iced tea" with no category, and one named "Xyzzy". Change the first to Food | The first starts as Drinks, the second says Not sure. After the import the first is Food |
| IMP-13 | P1, J7 | unit | An odd amount in a file gets a warning and still comes in | A Food row of 4,800, with a usual amount of 120 | The row has a warning and is not left out |
| IMP-14 | P2 | unit | A row that is already in the site is left out | 22 Nov, "chicken rice", 65 | Left out: already logged. The same row on 21 Nov comes in |
| IMP-15 | P2 | unit | Two equal rows inside one file both come in, with a note | Two rows of BTS 45 on 23 Oct, which are not in the site yet | Both are ready, with a note that they look the same |
| IMP-16 | P2 | unit | A wrong date is left out with its reason | "31/02/2026", "" and "yesterday-ish" | Three rows left out: the date does not exist, the date is empty, the date cannot be read |
| IMP-17 | P2 | unit | A date in the future is left out | On 22 Nov 2026: "23/11/2026" | Left out, because the date has not come yet |
| IMP-18 | P1 | unit | A Buddhist year is read as the same year in the common calendar | "22/11/2569" | 22 Nov 2026, with a note in the preview that the year was changed |
| IMP-19 | P2, C3 | unit | A row with no usable amount is left out with its reason | 0, "abc" and an empty amount | Three rows left out, each with a reason |
| IMP-20 | P3 | demo | Old and new balances are shown before the import | A file with 100 paid from Everyday and 45 from Cash | Everyday 3,330 to 3,230. Cash 380 to 335. November spending 9,499 to 9,644 |
| IMP-21 | P3 | demo | After the import every page uses the new entries | Import that file | Everyday 3,230, Cash 335, spending 9,644, on Accounts, Overview and Goals |
| IMP-22 | P3 | unit | An account the site does not know goes to the main account, and says so | "Paid from" holds SCB, which the user does not have | The row is set to Everyday with a note. The user can change it |
| IMP-23 | P3 | db | An import saves every row or none | Import 100 rows with an error forced on row 60 | No rows are saved and balances do not change |
| IMP-24 | P2, P3 | demo | Importing the same file again adds nothing | Import a file, then choose it again | Every row is left out as already logged |
| IMP-25 | P4 | demo | The user is asked to check until every row is ticked | Import 6 rows, tick 5, open Transactions, then tick the last one | It asks the user to check. Transactions still says 1 to check. After the last tick the notice is gone |
| IMP-26 | P5 | demo | A whole import can be undone | Import 6 rows, edit one of them, then press Undo the import | All 6 are gone, the edited one too. Balances and spending are as before. Other entries stay |
| IMP-27 | P1 | demo | The template can be downloaded and imported | Download the template and choose it as the file | Its one example row is read with every column matched |
| IMP-28 | P1 | demo | A large file still works | Import 5,000 rows | The preview opens, all rows are saved and the total is right |
| IMP-29 | P1 | unit, demo | One refund does not turn a file around | Four rows of spending without a minus sign and one refund of -45. Then a bank file with two rows of -65 and -45 and one of 500 | The preview still asks what the amounts are, because at most 1 in 5 has a minus sign. Nothing can be imported before that is answered. With Spending the refund is income, and with Income it is money out. The bank file is read by its signs, without a question |
| IMP-30 | P1 | unit | Income below zero is money out | A row of the type Income with -500 | Spending of 500 |
| IMP-31 | P2 | unit | A category in the file that is called a little differently is still found | "Transportation", "Entertainment & Social", "Food & Drinks", "IT & Gadgets" and "Other Expense", each with an item name that says nothing | Transport, Entertainment, Food and Shopping, all sure. "Other Expense" is Food and "Not sure", because nothing says what it was for |
| IMP-32 | P2 | unit, demo | A category the site does not know is chosen once for all of its entries | A file with "Top up" on three rows, "top up" on one, "Billing" on one, and "Food" on one. Choose Phone for "Top up", then Shopping for one of the four | "Top up, 4 entries" and "Billing, 1 entry" are asked about, in this order also after choosing. All four go to Phone and are no longer "Not sure". The one that was changed by itself stays Shopping, also when "Top up" is changed again |
| IMP-33 | P3, P5 | unit, demo | After the import the user is asked if the balances are right | Import 100 paid from Everyday and 45 from Cash. Press Adjust on Everyday and type 4,000 | Everyday 3,230 and Cash 335 are shown, no other account. Afterwards it says 4,000. Spending does not change. The added money counts from the first imported entry of that account, so past months are not below zero. Undoing the import takes it back too: Everyday is 3,330 again |
| IMP-34 | P2 | unit, demo | A new category can be made without leaving the import | A file with "Top up" on two rows and "Kickback" on one row of income. For "Top up" press Add new category, type Food, then Top up, choose Need and save. For "Kickback" press it too, then Cancel. Then cancel the import and open Settings | The name from the file is filled in. Food is refused, because there is one already. Both rows go to Top up and are no longer "Not sure". A category for income has no kind and no limit to choose. After Cancel nothing is chosen. Settings has Top up under Needs, also without the import. A refund stays money in after its name became a category for income |
