# Counting rules

These rules feed every number on the site, so build them first, as pure functions in `src/domain/ledger`.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| LED-01 | Rules, C4 | unit | A transfer moves money without counting as income or spending | Move 500 from Everyday to Cash | Everyday falls by 500, Cash rises by 500, and the total, income and spending stay the same |
| LED-02 | Rules | unit | Money moved to savings is not spending | Move 1,000 from Everyday to a bank account named Savings | Spending changes by 0 and Savings rises by 1,000 |
| LED-03 | Rules, B5 | unit | A balance adjustment changes the balance only | Adjust Everyday by -130, then Cash by +85 | Total falls by 45. Income and spending stay the same |
| LED-04 | Rules | unit | A credit card purchase is spending on the day of purchase | Buy shoes for 575 with Credit card on 18 Nov | Spending on 18 Nov rises by 575, Credit card falls by 575, Everyday does not change |
| LED-05 | Rules | unit | Paying the credit card bill is not counted again | Credit card is at -640. Pay 640 from Everyday on 5 Dec | Credit card is 0, Everyday falls by 640, December spending is 0 |
| LED-06 | Rules | unit | Paying part of the credit card bill leaves the rest | Credit card is at -640. Pay 400 from Everyday | Credit card is -240 |
| LED-07 | Rules, G2 | unit | An installment is spending one payment at a time | A laptop costs 10 payments of 1,500. Pay one on 5 Nov | November spending rises by 1,500, not 15,000 |
| LED-08 | Rules, I1 | unit | Lending and borrowing change the balance only | Lend 300 from Everyday, then borrow 500 into Everyday | Everyday rises by 200. Income and spending stay the same |
| LED-09 | Rules, I2 | unit | Repayments change the balance only | A friend pays back 300 into Cash. The user pays back 200 from Everyday | Cash rises by 300, Everyday falls by 200, income and spending stay the same |
| LED-10 | Rules, F2 | unit | A shared subscription counts the user's own share only | Pay a 400 plan split equally in 4 from Everyday | Everyday falls by 400, spending rises by 100, friends owe 300 |
| LED-11 | Rules, F2 | unit | A friend paying their share is not income | After the 400 plan above, one friend pays back 100 into Everyday | Everyday rises by 100, spending stays 100, income stays 0, friends owe 200 |
| LED-12 | D1, D4, B3 | unit | The November sample gives the approved totals | Load the November sample | Income 12,500. Spending 9,499, of which wants 1,979 and needs 7,520 |
| LED-13 | D1 | unit | Spending by category matches the sample | Load the November sample | Food 2,420, Rent 1,500, Installments 1,500, Shopping 690, Entertainment 620, Utilities 580, Transport 560, Phone 550, Drinks 390, Health 280, Subscriptions 279, Personal care 130. They add up to 9,499 |
| LED-14 | D1 | unit | Days below zero use the balance of all accounts at the end of the day | Load the November sample | Two days are below zero: 18 Nov at -100 and 19 Nov at -335. The lowest is -335 |
| LED-15 | D1 | unit | A day with no entries keeps the balance of the day before | Balance is -50 on Monday, nothing is logged on Tuesday, 100 comes in on Wednesday | Monday and Tuesday both count as days below zero. Wednesday is 50 |
| LED-16 | D1 | unit | The order of entries within a day does not make a negative day | Opening balance 0. On one day log spending 100, then income 100 | The day ends at 0 and is not a day below zero |
| LED-17 | C3 | unit | Satang add up exactly | Add 0.10 and 0.20. Then add 0.10 one hundred times | 0.30 exactly, and 10.00 exactly |
| LED-18 | C2, M2 | unit | Today follows Thai time, not the server's time | The server clock says 17:00 UTC on 30 Nov, then 16:59 UTC on 30 Nov | Today is 1 Dec, then 30 Nov |
| LED-19 | N1 | unit | A month can start on another day | Month start day is 25. Ask for the month that holds 24 Nov, then 25 Nov | 25 Oct to 24 Nov, shown as November. Then 25 Nov to 24 Dec, shown as December |
| LED-20 | N4 | unit | A hidden category still counts | Hide Shopping, then read November spending | Spending is still 9,499 and Shopping still 690 in past entries |
| LED-21 | N1 | unit | Every month has exactly one name, whatever the start day | Start day 15: the period from 15 Feb. Start day 16: the periods from 16 Feb, 16 Mar and 16 Apr 2026 | February. Then March, April and May. No name is missing or used twice |
