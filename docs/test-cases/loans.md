# Borrow and lend

In the sample Mint owes 300 (due 24 Nov) and 219 (no date). The user borrowed 500 from Ploy, paid back 200 and owes 300 (due 30 Nov).

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| LON-01 | I1 | demo | Money lent is saved with a name, amount, reason and date | I lent 150 to Fah for Taxi, back by 1 Dec, from Cash | Fah owes 150 with that reason and date. Cash 230. Spending is still 9,499 |
| LON-02 | I1 | demo | Money borrowed is saved the other way round | I borrowed 400 from Bank into Wallet | The user owes Bank 400. Wallet 811. Income is still 12,500 |
| LON-03 | I1 | unit | The return date can be left empty, the name and amount cannot | Save with no date. Then with no name, and with an amount of 0 | The first is saved. The other two are refused |
| LON-04 | I2 | unit | The page adds up both directions | Load the sample | Owed to the user 519. The user owes 300 |
| LON-05 | I2 | demo | Part of a loan can be paid back | Mint pays back 100 of 300 into Cash | 200 is left. Cash 480. The history shows 100 on 22 Nov |
| LON-06 | I2 | demo | Paying the rest settles the loan | Pay Ploy the 300 that is left from Everyday | Ploy's loan says Settled. Everyday 3,030 |
| LON-07 | I2 | unit | Nobody can pay back more than is owed | 300 is left. Try 300.01 | Refused. The message says to enter 300 or less |
| LON-08 | I2 | db | Two repayments at the same moment cannot go past what is owed | 300 is left. Send two repayments of 200 at once | One is saved and one is refused. 100 is left |
| LON-09 | I3 | unit | A loan is late from the day after its date | Due 24 Nov. Look on 24 Nov, then 25 Nov | "Due today", then "1 day late" |
| LON-10 | I3 | unit | A settled loan is never late | Due 24 Nov, settled on 23 Nov. Look on 30 Nov | Settled, with no late label |
| LON-11 | I2, C1 | unit | A loan cannot be made smaller than what was paid back | Ploy: 500 borrowed, 200 paid back. Change 500 to 150, then to 400 | 150 is refused. 400 leaves 200 |
| LON-12 | I2, C1 | unit | Editing a repayment changes what is left | Change the 200 paid back to Ploy to 250 | 250 is left. Everyday 3,280 |
| LON-13 | C1, I2 | demo | Deleting a loan takes its repayments with it | Delete Ploy's loan and confirm | The window says one repayment goes too. Everyday is 3,030, which is 3,330 without the 500 in and the 200 out |
| LON-14 | I2 | demo | An amount is said once, and an empty card is not shown | Sign in as somebody new and open the page. Add 150 lent to Fah, then record 50 back | There is no card for paying back at first. The row says 150, with nothing under it. After the 50 it says 100 of 150 |
