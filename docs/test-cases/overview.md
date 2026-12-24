# Overview page

Amounts on the page are rounded to whole baht. The rules work with the exact amounts.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| OVW-01 | D1 | demo | One page answers the three questions | Open Overview with the November sample | It says the balance was below zero on 2 days, Shopping is over its limit by 190, and the expected saving is 838 of the 1,000 goal |
| OVW-02 | D1 | unit | It says how much less to spend each day to reach the goal | Expected saving 837.73, goal 1,000, 8 days left | 21 baht a day. 162.27 over 8 days is 20.28, and it always rounds up |
| OVW-03 | D1 | unit | On the last day of the month there is nothing to divide | Today is 30 Nov, the goal is not reached | It says the goal was missed and by how much. No "per day" number and no Infinity |
| OVW-04 | D2 | unit | The insight names the category that rose the most since last month | 1 to 22 Oct: Food 2,000, Shopping 200, Drinks 400. 1 to 22 Nov: Food 2,420, Shopping 690, Drinks 390 | Shopping, up 490 |
| OVW-05 | D2 | unit | When nothing rose, the insight does not invent a rise | Every category is the same or lower than last month | It says spending did not rise in any category |
| OVW-06 | D2, D3 | unit | With no earlier month there is no comparison | The first entry ever is on 3 Nov | It says a second month is needed. No percentage is shown |
| OVW-07 | D2 | unit | Spending is compared with the same days of last month | 1 to 22 Oct is 9,000 and all of October is 12,250. November so far is 9,499 | 499 more than at this point last month |
| OVW-08 | D2 | unit | A shorter month is compared up to its last day | Today is 31 Dec, then 30 Mar 2027 | Compared with 1 to 30 Nov, then with 1 to 28 Feb |
| OVW-09 | D3 | demo | A month with no entries does not break the page | Go back to a month before the first entry | Every card shows 0 or "Nothing here yet". No NaN, no error. The arrow back is off there, and the one forward works |
| OVW-10 | D3 | demo | Changing the month changes every card | Choose October | Income, spending, categories, calendar and chart all show October |
| OVW-11 | D3 | unit | The month before January is December of the year before | Go back one month from January 2027 | December 2026 |
| OVW-12 | D4 | unit | Totals match the Excel dashboard on the same data | Today is 30 Nov 2026. Load the Excel sample: opening balance 2,600, goal 1,000. Read each month | Sep: income 12,500, spending 12,800, saved -300, ends at 2,385. Oct: 12,500, 12,250, 250, 2,635. Nov: 12,500, 11,850, 650, 3,285 |
| OVW-13 | D4 | unit | Days below zero match the Excel dashboard | Same data and same day, 30 Nov | Sep 5 days, lowest -945. Oct 6 days, lowest -1,190. Nov 2 days, lowest -335 |
| OVW-14 | D4 | unit | Categories over the limit match the Excel dashboard | Same data and same day, 30 Nov. November, limits Shopping 500, Food 3,300, Personal care 500, Entertainment 700, Drinks 500 | Five are over: Shopping 879, Food 3,645, Personal care 586, Entertainment 740, Drinks 535. Together they are over by 885 |
| OVW-15 | D5 | unit | Each day shows its income and spending only | Read 1, 2 and 20 Nov | 1 Nov: in 8,000, out 1,500. 2 Nov: out 810, with the loan and transfers left out. 20 Nov: in 4,500, out 270 |
| OVW-16 | D5 | demo | The calendar can show income, spending or both | Choose Income only | Only 1 and 20 Nov have a number. Every other day is blank, not 0 |
| OVW-17 | D5 | demo | Pointing at a day lists all its entries | Point at 20 Nov, tap it on a phone, and reach it with the keyboard | All three show the same 4 entries, including both transfers. The card beside the calendar shows 3 and a link to the week with all of them, turned to the page with that day |
| OVW-18 | D5 | unit | Days sit under the right weekday | November 2026 with weeks starting on Monday, then on Sunday | 1 Nov is in the last column, then in the first column |
| OVW-19 | D6 | unit | The grid counts entries per day | Read 2, 8, 10 and 23 Nov | 5, 4, 1 and 0 |
| OVW-20 | D6 | unit | The grid covers 3, 6 or 12 months up to today | Today is 22 Nov 2026. Choose 3, 6, then 12 | It starts on 23 Aug 2026, 23 May 2026, then 23 Nov 2025. It always ends today |
| OVW-21 | D6, M4 | demo | A no-spending day looks different from a forgotten day | 12 Oct is marked as No spending, 13 Oct has nothing | Pointing at them says "No spending" and "Nothing logged" |
| OVW-22 | D7 | unit | Six months of spending adds up each month | Jun 13,000, Jul 12,200, Aug 11,900, Sep 12,800, Oct 12,250, and 9,499 so far in November | November is shown as 9,499 spent and 11,662 expected by the end of the month |
| OVW-23 | D7 | unit | Bar colours compare with the month before | The six months above | Jul black, Aug black, Sep orange, Oct black, Nov black |
| OVW-24 | D7 | unit | A change under 2% is steady | After a month of 10,000: 10,199, 10,200, 9,801 and 9,800 | Grey, orange, grey, black |
| OVW-25 | D7 | unit | The trend says how much spending changes each month | 12,000, 11,800, 11,600, 11,400, 11,200, 11,000 | Going down, about 200 a month |
| OVW-26 | D7 | unit | One unusual month does not make a trend | 12,000 in every month except one of 20,000 | Steady |
| OVW-27 | D7 | unit | A trend under 1% a month is steady | Rising by 100 a month from 10,000 to 10,500. Then by 150 a month from 10,000 to 10,750 | Steady (0.98%), then going up (1.45%) |
| OVW-28 | D7 | unit | Fewer than 3 months give no trend | Only October and November have entries | It says 3 months are needed. The bars still show |
| OVW-29 | D1 | demo | The balance chart separates what happened from what is expected | Open the November chart | Solid up to 22 Nov, dashed from 23 to 30 Nov. 18 and 19 Nov are under the zero line |
| OVW-30 | O | unit | Pocker is angry when the balance is below zero | Total -1, expected saving 2,000, goal 1,000 | Angry. A negative balance beats a reached goal |
| OVW-31 | O | unit | Pocker is angry when no saving is expected | Total 500, expected saving 0, then -10 | Angry both times |
| OVW-32 | O | unit | Pocker is normal when there is some saving but not enough | Total 500, goal 1,000, expected saving 1, then 999.99 | Normal both times |
| OVW-33 | O | unit | Pocker is rich when the goal is reached | Total 500, goal 1,000, expected saving 1,000, then 1,500 | Rich both times |
| OVW-34 | O | unit | A new user does not meet an angry Pocker | No entries yet, total 0 | Normal, with a line that invites the first entry |
| OVW-35 | O | demo | Pressing Pocker changes what it says | Press Pocker twice. Then turn on reduced motion and press again | The line changes each time and Pocker jumps. With reduced motion the line changes and nothing jumps |
| OVW-36 | D5 | demo | A row opens what it is about, wherever it is pressed | Press the words of Cinema with friends beside the calendar. Go back and press the date of Mint pays you back under Coming up | Transactions opens with that entry ready to edit. Upcoming opens on 24 November |
| OVW-37 | J1 | demo | The forecast shows how it is worked out | Point at the small i beside Forecast saving, move onto the text, move away, then press Enter on it and Escape | 12,500 minus 9,499, 720 and 1,443 is 838. The text stays while it is pointed at, a screen reader reads it, and Escape closes it |
| OVW-38 | D1 | demo | A finger slides over the balance to choose a day | On a touch screen, put a finger on the line at day 5 and slide to day 15 without lifting it. Then lift it | The amount and the date follow the finger, and day 15 stays after it is lifted |
