# Subscriptions

The sample has Music family (240, split in 4, day 12), Video plan (438, split with Mint, day 17) and Cloud storage (35, not shared, day 25).

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| SUB-01 | F1 | demo | A subscription keeps its name, price, date and account | Add Photo storage, 99, next due 28 Nov, paid from Everyday | It is in the list with those values and on the calendar on 28 Nov |
| SUB-02 | F1 | unit | A price of 0 or an empty name is refused | Try price 0, then an empty name | Neither can be saved |
| SUB-03 | F2 | unit | An equal split includes the user | 240 with 3 friends. 438 with 1 friend | 60 each. 219 each |
| SUB-04 | F2 | unit | Shares always add up to the price | 100 with 2 friends | Friends 33.33 and 33.33. The user takes the rest, 33.34 |
| SUB-05 | F2 | unit | One person can have their own share and the others split the rest | 400: Bank pays 150, Fah and Jane have no set share | Bank 150, Fah 83.33, Jane 83.33, the user 83.34 |
| SUB-06 | F2 | unit | Friends cannot owe more than the price | 400 with shares of 300 and 150 | Refused. The form says the shares are 50 above the price |
| SUB-07 | F2 | unit | When friends pay it all, the user has no spending | 400 with one friend paying 400. Pay it | Everyday falls by 400, the friend owes 400, spending rises by 0, and the next due date moves on |
| SUB-08 | F2 | db | The same person cannot be added twice to a plan | Add Mint to Video plan again | Refused |
| SUB-09 | F2, I1 | db | Paying writes the user's share and each friend's debt | Pay Music family (240) from Everyday on 12 Dec | One expense of 60 in Subscriptions. Three loans of 60 for Bank, Fah and Jane. Everyday falls by 240 |
| SUB-10 | F2 | db | A payment saves all its rows or none | Pay Music family with an error forced on the second friend's row | No expense, no loans, same balance, same due date |
| SUB-11 | F2 | db | Pressing Pay twice pays once | Send the same payment twice at the same moment | One payment. The second gets a message that it is already paid |
| SUB-12 | F2 | demo | Ticking a friend as paid settles their share | Tick Mint on Video plan for November, into Everyday | Everyday 3,549. Mint's 219 is settled in Borrow and lend. Spending is still 9,499 |
| SUB-13 | F2 | unit | Each round has its own ticks | Mint is ticked for November. Pay December | Mint is unpaid for December and still paid for November |
| SUB-14 | F3 | demo | A new price applies from the next payment | Change Video plan from 438 to 500 | The next share is 250. The 219 paid in November does not change |
| SUB-15 | F3 | unit | Removing a friend does not cancel what they already owe | Remove Mint from Video plan while 219 is unpaid | The next share is 438. Mint still owes 219 |
| SUB-16 | F4 | unit | The next due date is one month after the day it was paid | Due 12 Nov. Paid late on 14 Nov. Then try paid early on 10 Nov | 14 Dec. Then 10 Dec |
| SUB-17 | F4 | unit | Paid at the end of a long month, it falls on the last day of a short one | Paid on 31 Jan 2027. Then on 31 Jan 2028 | 28 Feb 2027. Then 29 Feb 2028 |
| SUB-18 | F4 | unit | Paying a full month early still moves the date forward | Due 17 Dec, paid on 17 Nov | 17 Jan. It must not stay on 17 Dec, or December could never be paid |
| SUB-19 | F4, C1 | db | Undoing a payment puts everything back | Pay Music family, then undo it | The expense and the three loans are gone, Everyday is back, and the due date is the old one |
| SUB-20 | F4, I2 | unit | A payment cannot be undone after a friend has paid back | Pay Music family, Bank pays back 60, then undo | Refused. It says to delete Bank's repayment first |
| SUB-21 | F3 | demo | Deleting a subscription keeps the past | Delete Video plan and confirm | It is gone from Upcoming. November spending is still 9,499 and Mint still owes 219 |
| SUB-22 | F1, B4 | demo | A subscription on a removed account asks for another one | Cloud storage is paid from Wallet. Remove Wallet, then press Pay | The form starts on the main account and says why. Nothing is paid until the user confirms |
| SUB-23 | F4 | unit | A payment more than a month late starts a new round | Music family is due 12 Nov and nothing is paid until 14 Dec. Then try the same payment with the date paid set to 14 Nov | One payment, and the next date is 14 Jan. The form shows that date before the user confirms. With 14 Nov as the date paid, the next date is 14 Dec |
| SUB-24 | F2 | unit | An old form does not save shares that no longer fit | Open Edit on Video plan. On another device add Bob with a share of 300. Then save a price of 200 in the old form | It is refused with a message that something changed. The plan and the shares stay as they are |
