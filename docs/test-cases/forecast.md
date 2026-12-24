# Forecast

The forecast works out the Wants expected by the end of the month. The model is one ridge regression per user. It answers once a day, just after midnight, for the days still to come.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| FCT-01 | J1 | unit | The formula continues this month's daily average | Wants 1,979 in 22 days, 8 days left | 719.64 more, 2,698.64 by the end of the month |
| FCT-02 | J1, D1 | unit | Expected saving takes away everything still to come | The November sample | Income 12,500, minus 9,499 spent, minus 719.64 wants, minus 1,443.64 everyday needs, is 837.73. Cloud storage (35, due 25 Nov) is a want and is already inside the 719.64 |
| FCT-03 | J1 | unit | Rent and other fixed payments are not spread over the days left | Needs 7,520, of which 3,550 are Rent, Phone bill and Laptop | The daily average uses 3,970 only, so 1,443.64 for 8 days |
| FCT-04 | J1 | unit | A payment still due this month is taken away once | Add an unpaid bill of 200, due 28 Nov, in a Need category | Expected saving 637.73. After it is paid on 28 Nov it is not counted a second time |
| FCT-05 | J1 | unit | A large unpaid want subscription is not missed | 28 days gone, wants 140, 2 days left, a subscription of 219 due on 29 Nov | 219 more, not 10. Wants by the end of the month are 359 |
| FCT-06 | J1, N5 | unit | Before a payday, income uses last month's total | On 10 Nov, 8,000 recorded, payday on the 20th, last month 12,500. Then on 21 Nov with nothing more recorded | 12,500, then 8,000 |
| FCT-07 | J1 | unit | The first and last day of the month work | On 1 Nov with no wants yet. Then on 30 Nov with wants of 2,000 | 0, then 2,000. No division by zero |
| FCT-08 | J1 | demo | The page says where the number comes from | Open Overview with an ML forecast of 145 days, then with the formula | "ML, from 145 days of entries", then "Daily average", with a line on when ML takes over |
| FCT-09 | J2 | py | Under 60 days of data uses the formula | First entry 59 days ago, then 60 days ago, with ML more accurate both times | Formula, then ML |
| FCT-10 | J2 | py | ML is used only when it beats the formula | Average error of ML 119, 120 and 121 against 120 for the formula, with 90 days of data | ML, formula, formula |
| FCT-11 | J2 | py | The backtest never looks ahead | Get the test forecast for 10 Oct. Change every entry after 10 Oct and get it again | The same number |
| FCT-12 | J1, J2 | py | The model learns a weekend pattern the formula cannot see | 90 days ending 22 Nov: wants of 100 on Saturdays and Sundays, 20 on other days. Forecast 23 to 30 Nov | The true total is 320. ML is closer to it than the formula, which gives 363.64 |
| FCT-13 | J1 | py | The forecast is never below what is already spent | Force the model to give negative days, with wants of 1,979 so far | Nothing below 0 is added, so 1,979 or more |
| FCT-14 | J2 | py | One user's data never changes another user's forecast | Forecast for user A. Add 500 entries for user B. Forecast for A again | The same number |
| FCT-15 | J2 | unit | When the model fails, the formula answers | The ML service returns an error, then takes too long | The page shows the formula's number and says so. No error page |
| FCT-16 | J1 | unit | The parts of the forecast add up in whole baht | The forecast of 22 Nov, then one with satang and nothing more expected | Income 12,500, spent 9,499, Wants 720, Needs 1,443, saving 838. What rounding leaves goes into the last guess, or into what is spent when there is none |
| FCT-17 | J1 | unit | What is spent today is a part of this morning's answer | The model said 300 more this morning. Wants of 80 today, then 500, then 100 with a subscription of 219 still due | 220 more, 0 more, 219 more |
| FCT-18 | J2 | db | A forecast about other wants or another month is thrown away | Change a category from Want to Need. Then change the day the month starts on. Then delete a Want category and move its entries to a Need | The forecast is gone each time and the formula answers. The forecast of another user stays |
| FCT-19 | J2 | unit | The model gets the wants of each day and nothing else | Wants of 100 and 20 on 20 Nov, a subscription of 35 on 21 Nov, an installment, an income and an entry of today | 120, then 35. No names, no notes, and nothing that is paid once for a due date |
| FCT-20 | J2 | db | A forecast is made once a day, and only with 60 days of entries | First entry 60 days ago, then 59 days ago. Ask twice, then twice at the same time | One forecast for the first user, none for the second |
| FCT-21 | J2 | py | Only the site can ask the model | Ask without a key, with a wrong key and with the right one | 401, 401, then an answer |
