# Income, spending and transfers

The November sample has 57 entries. Balances in these cases start from the end of 22 Nov, a total of 3,481.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| TXN-01 | C2 | demo | A new entry starts on today's date | Open Add transaction | The date is 22 Nov 2026 |
| TXN-02 | C1, C2 | demo | An expense keeps every field that was typed | Save Lunch, 75, Food, Cash, 21 Nov, note "with friends" | The entry shows the same name, amount, category, account, date and note. Cash is 305 |
| TXN-03 | C1, C2 | demo | Income adds to the account and to this month's income | Save income Gift 500 into Wallet | Wallet is 911 and income is 13,000 |
| TXN-04 | C2 | unit | An empty name becomes the category name | Save 45 in Drinks with the name "" and then with "   " | Both are saved with the name Drinks |
| TXN-05 | C2, C4 | unit | A transfer with no name is called Transfer | Move 100 from Everyday to Cash with an empty name | The entry is named Transfer |
| TXN-06 | C3 | unit | An amount of zero, below zero or not a number is refused | Try "", "0", "0.00", "-5", "abc" and "12.3.4" | None can be saved |
| TXN-07 | C3 | unit | Normal ways of typing an amount are accepted | Try "0.01", "62.5" and "1,290.50" | Saved as 0.01, 62.50 and 1,290.50 |
| TXN-08 | C3 | unit | More than 2 decimals is refused, not rounded in silence | Type 12.345 | It cannot be saved. The form says to use up to 2 decimals |
| TXN-09 | C3 | unit | The largest amount is 9,999,999,999.99 | Try 9,999,999,999.99 and 10,000,000,000 | The first is accepted. The second is refused with a message, not a server error |
| TXN-10 | C3 | db | The database also refuses a zero or negative amount | Insert expenses of 0 and -5 directly | Both are refused |
| TXN-11 | C2 | unit | An entry cannot be dated in the future | Today is 22 Nov. Try 22 Nov and 23 Nov | 22 Nov is accepted. 23 Nov is refused |
| TXN-12 | C2 | unit | A name can have 120 characters and a note 500 | Try names of 120 and 121 characters, then notes of 500 and 501 | 120 and 500 are accepted. 121 and 501 are refused before sending |
| TXN-13 | C1 | demo | Pressing Save twice saves once | Double-click Save on an expense of 50 | One new entry. The account falls by 50, not 100 |
| TXN-14 | C1 | demo | A failed save keeps what was typed | Turn the network off, then save an expense | A message says it was not saved. Every field still holds its value and Save can be pressed again |
| TXN-15 | C2 | demo | The form offers categories that match the type | Choose Expense, Income, then Transfer | Spending categories, then income categories, then no categories and a second account box |
| TXN-16 | C2 | db | An expense cannot use an income category | Insert an expense in the category Wages directly | Refused |
| TXN-17 | E1, C2 | demo | The form says what is left before saving | Drinks has 390 of 500. Type 85, then 150 | "Drinks will have 25 left this month", then "Drinks will be 40 over its limit" |
| TXN-18 | E1, C2 | demo | An entry in a past month does not touch this month's limit | Type 85 in Drinks with the date 20 Oct | It says the entry goes into October and November's limit stays the same |
| TXN-19 | C1 | demo | Editing an amount updates every number that uses it | Change Groceries on 21 Nov from 190 to 290 | Everyday 3,230, total 3,381, Food 2,520, spending 9,599 |
| TXN-20 | C1 | unit | Editing the account moves the money between accounts | Change Chicken rice (65 on 22 Nov) from Wallet to Cash | Wallet 476, Cash 315, total still 3,481 |
| TXN-21 | C1 | unit | Editing the date moves the spending to another month | Change Groceries (190) from 21 Nov to 21 Oct | November spending 9,309. October spending rises by 190. Total still 3,481 |
| TXN-22 | C1 | unit | Editing the category moves the spending between categories | Change Shoes (575) from Shopping to Personal care | Shopping 115, Personal care 705, wants 1,404, needs 8,095, spending still 9,499 |
| TXN-23 | C1, C4 | unit | Editing a transfer changes both accounts | Change Top up wallet on 20 Nov from 400 to 300 | Everyday 3,430, Wallet 311, total still 3,481 |
| TXN-24 | C1 | demo | Changing the type asks for a matching category | Edit an expense and choose Income | The old category is cleared. It cannot be saved until an income category is chosen |
| TXN-25 | C1 | demo | Deleting asks first | Press Delete on Cinema with friends, then Cancel | The entry is still there and spending is still 9,499 |
| TXN-26 | C1 | demo | Deleting gives the money back to the account | Delete Cinema with friends (270) and confirm | Everyday 3,600, Entertainment 350, spending 9,229 |
| TXN-27 | C1, C4 | unit | Deleting a transfer undoes both sides | Delete Top up wallet on 20 Nov (400) | Everyday 3,730, Wallet 11, total still 3,481 |
| TXN-28 | C5 | unit | Filters by category and account work together | November, Drinks. Then add the account Cash | 9 entries of 390 in total, then 7 entries of 276 |
| TXN-29 | C5 | unit | Filtering by an account shows transfers on both sides | November, account Cash | 14 entries, including both cash withdrawals from Everyday |
| TXN-30 | C5 | unit | Search ignores capital letters | November, search "bts" | 7 entries |
| TXN-31 | C5 | unit | Weeks run Monday to Sunday and Week 1 is the start of the month | Add up November 2026 by week | Week 1 (1 Nov only) 1,500. Week 2 (2 to 8) 4,105. Week 3 (9 to 15) 1,895. Week 4 (16 to 22) 1,999 |
| TXN-32 | C5, N1 | unit | Weeks follow the week start setting | Set weeks to start on Sunday | Week 1 (1 to 7) 4,715. Week 2 (8 to 14) 2,595. Week 3 (15 to 21) 1,965. Week 4 (22 to 28) 224 so far |
| TXN-33 | C5 | demo | Choosing a week filters the list | Press Week 4 in the weekly card | 17 entries, 16 to 22 Nov |
| TXN-34 | C5 | demo | Pages hold 15 entries on a computer and 10 on a phone or iPad | Open November at 1440 px, then at 390 px | 4 pages with 12 entries on the last one, then 6 pages with 7 on the last one |
| TXN-35 | C5 | demo | Show all entries lists everything on one page | Press Show all entries | 57 entries on one page |
| TXN-36 | C5 | demo | A filter with no match says so | Search "zzz" | A message says nothing matches and offers to clear the filters. No error |
| TXN-37 | C6 | demo | Log again holds at most 5 items | The list has 4 items. Add a fifth, then look for Add item | The fifth is saved. Add item is off |
| TXN-38 | C6 | demo | Use fills in the form and saves nothing yet | Press Use on Iced tea | The form holds Iced tea, 45, Drinks and today's date. The number of entries is still 57 |
| TXN-39 | C6 | demo | A Log again item needs a name and an amount | Add an item with no amount and press Done | Done is off. A message says every item needs a name and an amount |
| TXN-40 | C1, K6 | demo | Text typed by the user is shown as text, never run | Save an expense named `<img src=x onerror=alert(1)>` | The list shows those exact characters. No picture is loaded and no window opens |
| TXN-41 | C1 | demo | Pressing anywhere on an entry opens it | Press the amount of Cinema with friends, then press it again. Open it once more, type another name and press other rows. Then open the page with an entry that does not exist in its address | It opens, then closes. What was typed stays until the arrow is pressed. The page shows the list as usual |
| TXN-42 | C1 | demo | An answer that got lost does not save an entry twice | Save an expense, lose the answer of the server but not the save, then press Save again. Then add the same expense once more. Do the same with a new category, whose name is taken after the first try | A message first, then it is saved once. The one added after it is a second entry. The category is saved once too, and is not called a name that is taken |
| TXN-43 | C1 | unit, demo | Every kind of entry can have a note | Give a note of two lines to an expense, to a corrected balance, to the start of a loan and to a repayment, each in the form under its entry. Then change only the amount of each somewhere that does not ask for a note | The note is saved with its line break, and nothing else of the entry changes. A note that is not asked for stays. An empty one is taken away. 501 characters are refused |
| TXN-44 | C1, C5 | unit, demo | A note is read in the list and found by Search | Open Groceries of 21 November, write "Eggs and rice, enough for a week" and save. Then search "enough for" | The note is between the name and the account on a computer, and under the account on a phone. One entry is found. An entry without a note shows nothing there |
| TXN-45 | C1 | demo | A long note stays short in the list and away from the account | Write a note of 60 words, then one of 300 letters without a space. Look at each on a computer, a tablet and a phone | Two lines at most, the second one ends in "...". On a computer and a tablet there is clear space between the note and the account. Opening the entry shows the whole note |
| TXN-46 | C5 | unit, demo | What the list shows is in its address | Press Wants and go to October, then reload. Press Accounts, then Back. Press Transactions in the menu. Search for a word. Open an address with a type, a category, a week and a month that do not exist | October and Wants are still chosen, both times. The menu goes back to all entries of this month. The search is not in the address, because it can hold a name. What does not exist is left out, and the page shows the rest |
| TXN-47 | C1 | demo | A deleted entry closes, and the ones below move up | Delete Cinema with friends. Then delete Groceries, the only entry of its day. Then do the first again with less motion asked for | The window closes at once. The entry fades and its space closes in less than half a second. A day with nothing left goes the same way. With less motion the entry is just gone. Searching never makes entries fade |
| TXN-48 | C1 | demo | What was just added shows beside the form | Save Lunch for 75 dated 21 November. Press Add another, then move 100 from Everyday to Wallet. Then add "coffee 65" with Quick add. Leave the page and come back | Recently added has Coffee, the transfer and Lunch on top, in that order, each as soon as it is saved, with its amount, category, date and account. They are still there after coming back |
| TXN-49 | C1 | demo | An entry can be corrected from Recently added | Save Lunch for 75, press it in Recently added, change 75 to 57 and save | The form opens with everything filled in. The same line then says 57 and stays in its place. No entry is added |
| TXN-50 | C1 | demo | Recently added has only what the user added one by one | Sign in as somebody new and open the page. Then, in the demo, import a file with a new entry and come back | A new user reads that what they add will show here. The imported entry is not in the list |
| TXN-51 | C1 | demo | Many entries are read by scrolling the card | Open the page and scroll down in Recently added. Then save Lunch for 75. Do the same on a phone | Twenty entries are there and five are in sight, with a part of the sixth. The card is as high with the new entry as before. The list is back at the top, where Lunch is |
