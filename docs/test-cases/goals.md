# Goals and limits

A limit applies from the month it is set until it is changed, so past months keep the limit they had.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| GOL-01 | E1 | demo | A limit can be set for one category and for all spending | Set Travel to 600 and all spending to 11,500 | Both are shown on Goals after a reload |
| GOL-02 | E1 | unit | A new limit does not rewrite past months | Food is 3,300 from October and 3,000 from January | September none, October to December 3,300, January 3,000 |
| GOL-03 | E1 | unit | A limit of 0 means no limit | Set Shopping to 0 with 690 spent | No bar, no percentage and no warning for Shopping |
| GOL-04 | E1 | unit | A limit cannot be negative or text | Try -1 and "abc" | Refused |
| GOL-05 | E2 | unit | Near starts at 80% and Over starts above 100% | Limit 500. Spent 399.99, 400, 500 and 500.01 | OK, near, near, over |
| GOL-06 | E2 | unit | The November sample has 1 category over and 7 near | Load the November sample with its limits | Over: Shopping. Near: Entertainment, Subscriptions, Rent, Installments, Utilities, Phone, Health |
| GOL-07 | E2 | unit | The limit for all spending warns in the same way | All spending limit 11,500 with 9,499 spent, then 11,600 spent | Near (82.6%), then over by 100 |
| GOL-08 | E3 | unit | When the goal will be reached, nothing needs cutting | The November sample with a goal of 800 | "You are on track." No category is listed |
| GOL-09 | E3 | unit | It cuts the most overspent want first, in steps of 10, by half at most | Goal 1,000, short by 162.27 | Shopping 130, Entertainment 40, Drinks 0. Expected saving 1,007.73 |
| GOL-10 | E3 | unit | When half is not enough it cuts up to three quarters | Goal 1,240, short by 402.27 | Shopping 200, Entertainment 180, Drinks 30. Expected saving 1,247.73 |
| GOL-11 | E3 | unit | When that is not enough it cuts everything that can be cut | Goal 1,440, short by 602.27 | Shopping 277.88, Entertainment 249.69, Drinks 74.70. Expected saving 1,440.00 |
| GOL-12 | E4 | unit | A goal that cannot be reached is said plainly | Goal 1,600 | It says cutting every want still gives 1,522, which is 78 short |
| GOL-13 | E3 | unit | A subscription due this month is not something to cut | Cloud storage of 35 is due on 25 Nov | Subscriptions is not listed, and 684.64 can be cut, not 719.64 |
| GOL-14 | E3 | unit | Needs are never suggested for cutting | Food is 1,000 over its limit and Shopping is under its limit | Only want categories are listed |
| GOL-15 | E4 | demo | Moving a slider changes the expected saving at once | Move Shopping from 0 to 130 | Expected saving goes from 838 to 968 while the slider moves. Nothing is saved |
| GOL-16 | E4 | unit | The sliders and the daily amount say the same thing | Cut Shopping 130 and Entertainment 40 with 8 days left | 170 less this month, shown as 21.25 less a day |
| GOL-17 | E1 | demo | Trying a daily amount does not save until asked | Change the daily amount, leave the page and come back. Then change it again and press Save | The goal and limits are as before. After Save the new values stay |
| GOL-18 | E5 | unit | The trend is the usual change per month | Food 2,000, 2,100, 2,200, 2,300, 2,400, 2,500 | Up 100 a month, orange |
| GOL-19 | E5 | unit | One unusual month does not change the trend | 400, 400, 3,000, 400, 400, 400 | Steady, grey |
| GOL-20 | E5 | unit | A change under 4% of the middle month is steady | 961, 1,000, 1,039. Then 960, 1,000, 1,040 | Steady (3.9%), then up 40 (4%) |
| GOL-21 | E5 | unit | Spending less is black, never green | 900, 800, 700, 600, 500, 400 | Down 100 a month, black, with the bar on the left |
| GOL-22 | E5 | unit | The current month is scaled up to a full month | Drinks has 9 entries and 390 by 22 Nov. Entertainment has 2 entries and 620 | Drinks counts as 531.82. Entertainment stays at 620, because it has fewer than 4 entries |
| GOL-23 | E5 | unit | At least 3 months are needed | 300, 420. Then 300, 360, 420 | It says it is too early to tell. Then up 60 a month |
| GOL-24 | E5 | unit | Only the 5 biggest changes are shown, from up to down | Monthly changes of +120, +80, +10, -5, -60, -150 in six categories | +120, +80, +10, -60, -150. The -5 is left out |
| GOL-25 | E4 | demo | The coins do not get in the way of a drag | Drag the daily amount over the goal and back a few times, then stop on an amount that reaches it | No coins during the drag. One throw after it |
| GOL-26 | E3 | unit | Wants that ML expects can be cut before the first one of the month | 2 Dec with no wants yet, ML expects 1,500 more, and 500 is missing to reach the goal | The goal can be reached. The 1,500 is split over Shopping, Entertainment and Drinks the way November was, and 500 is cut |
| GOL-27 | E1 | demo | The colours of the limits are explained above them | Open Monthly limits on Goals | Wants, Needs and Over the limit are named next to their colour. A row has no button for want or need, that is chosen in Settings |
| GOL-28 | E1 | demo | A limit that is changed during a save is not lost | Sign in on a slow connection. Press + on Drinks, press it again while the first change is being saved, and open Overview at once. Then open Goals again | The limit has both steps |
| GOL-29 | E1, E4 | demo | The daily amount says only what differs from the usual | Open Goals on a computer, a tablet and a phone, with large text. Move the amount to the end, then back to the usual | Nothing is written under the slider at the usual amount. At the end it says how much more that is. The slider and what is under it do not move. The trend says that Health is going up, and does not call it the largest, because Shopping has a longer bar |
