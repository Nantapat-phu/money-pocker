# Quick add

Quick add reads one line of text by fixed rules. No outside AI is called. In these cases Everyday is a KBank account and Wallet is TrueMoney. Thai lines are in [Thai inputs](thai-inputs.md).

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| QCK-01 | C7 | unit | One line gives name, amount, date, account and category | "coffee 65 yesterday KBank" | Coffee, 65, 21 Nov, Everyday, Drinks, expense |
| QCK-02 | C7 | unit | With no date or account it uses today and the main account | "coffee 65" | Coffee, 65, 22 Nov, Everyday, Drinks |
| QCK-03 | C7 | unit | "N days ago" is not read as the amount | "lunch 120 3 days ago cash" | Lunch, 120, 19 Nov, Cash, Food |
| QCK-04 | C7 | unit | "day before yesterday" is two days ago | "coffee 65 day before yesterday" | 20 Nov |
| QCK-05 | C7 | unit | A weekday means the last one, and today counts | On Sunday 22 Nov: "BTS 45 friday", "BTS 45 monday", "BTS 45 sunday" | 20 Nov, 16 Nov, 22 Nov |
| QCK-06 | C7 | unit | A day and month is a date, and a comma in the amount is allowed | "concert ticket 1,500 20 Oct" | Concert ticket, 1,500, 20 Oct 2026, Entertainment |
| QCK-07 | C7 | unit | Satang and a full month name are read | "shoes 1,290.50 baht 15 November" | Shoes, 1,290.50, 15 Nov, Shopping |
| QCK-08 | C7 | unit | In January, a December date means last year | On 5 Jan 2027: "dinner 150 28 Dec" | 28 Dec 2026 |
| QCK-09 | C7, C8 | unit | A date in the future is not guessed | On 22 Nov: "dinner 150 20 Dec" | It cannot be added. The window says the date is in the future |
| QCK-10 | C7, C8 | unit | A date that does not exist is refused | "dinner 150 31 Feb" | It cannot be added. It is not moved to 28 Feb or 3 Mar |
| QCK-11 | C7 | unit | A plus sign means income | "+500 gift" | Gift, 500, income, category Gift |
| QCK-12 | C7 | unit | "received" means income | "received 4500 wages" | Wages, 4,500, income, category Wages |
| QCK-13 | C7 | unit | A number that is part of the name stays in the name | "7-Eleven 50", then "2 coffees 90" | 7-Eleven with 50. 2 coffees with 90 |
| QCK-14 | C7 | unit | The number beside "baht" is the amount | "water 10 baht 2 bottles" | Water 2 bottles, 10 |
| QCK-15 | C7 | unit | A credit card can be named in the line | "shoes 890 with credit card" | Shoes, 890, Credit card, Shopping |
| QCK-16 | C7 | unit | A wallet app name matches the user's e-wallet | "Dinner 120 via truemoney" | Dinner, 120, Wallet, Food |
| QCK-17 | C7 | unit | A bank with two accounts uses the main one | Everyday (main) and Savings are both KBank: "coffee 65 KBank" | Everyday |
| QCK-18 | C8 | unit | A line with no amount says so | "coffee", then "coffee 0" | Both say the amount is missing. Neither can be added |
| QCK-19 | C8 | unit | A line with no name says so | "65" | It says the name is missing and cannot be added |
| QCK-20 | C8 | demo | A line with no known category asks for one | "7-Eleven 50", then choose Food | First it says to choose a category and Add is off. After choosing Food it can be added |
| QCK-21 | C7 | demo | The result is shown before anything is saved | Open Quick add and type "coffee 65" without pressing Add. Then close the window | The window shows the five parts. The number of entries is still 57 |
| QCK-22 | C7 | demo | Several lines can be added one after another | Add "coffee 65", then "BTS 45", without closing the window | The box is empty after each one. Both entries are saved |
| QCK-23 | C9 | demo | A Quick add entry counts at once and waits in To check later | Add "coffee 65" | Everyday 3,265, Drinks 455. The entry is in To check later |
| QCK-24 | C9 | demo | Correct removes an entry from the list and changes nothing else | Press Correct on that entry | It leaves To check later. Its amount, date and category are the same |
| QCK-25 | C9 | demo | Editing an entry also counts as checking it | Press Edit, change 65 to 60 and save | The entry is 60 and leaves To check later |
| QCK-26 | C9 | demo | To check later shows 3 at a time | Add five lines with Quick add | Three are shown and the card says 5 are waiting. After one Correct, the fourth appears |
| QCK-27 | C9 | demo | To check later is only there while something waits | Open the page, add "coffee 65" with Quick add, then press Correct | The card is not there at first. It comes with the entry and closes after Correct. Recently added keeps the entry |
