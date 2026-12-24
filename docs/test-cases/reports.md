# Reports


[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| RPT-01 | L1 | demo | A date range can be downloaded as Excel | Choose 1 to 22 Nov 2026, press Export and choose Excel | A .xlsx file with 57 rows |
| RPT-02 | L1 | unit | Both ends of the range are included | Choose 21 to 22 Nov | 4 rows: 1 from the 21st and 3 from the 22nd |
| RPT-03 | L1 | unit | Dates and amounts can be used in Excel formulas | Read the file back | Dates are date cells and amounts are number cells, not text. 62.50 stays 62.5 |
| RPT-04 | L1 | unit | Every row says what kind of entry it is | Read the November file | 47 expenses, 2 income, 4 transfers, 3 loans out, 1 loan in. Transfers show both accounts |
| RPT-05 | L1, K6 | unit | A name that looks like a formula stays text | An entry named `=1+1` | The cell shows =1+1 as text and Excel does not work it out |
| RPT-06 | L1 | demo | A range with no entries says so | Choose a range before the first entry | A message says there is nothing to export. No empty file is downloaded |
| RPT-07 | L1 | unit | The end cannot be before the start | Choose 22 Nov to 1 Nov | Export is off and the page says why |
| RPT-08 | L2 | unit | The PDF has the totals, the categories and the limits | Export November as PDF and read its text | Income 12,500, spending 9,499, and 12 categories with spent and limit, such as Shopping 690 of 500, over by 190 |
| RPT-09 | L2 | check | The report fits one A4 page | Export November with all 17 spending categories in use | One page. No text is cut off or on top of other text |
| RPT-10 | L3 | unit | Both files agree with Overview | Export October and November, then compare | Income, spending and every category are the same as on Overview, to the satang |
| RPT-11 | L3, A5 | live | A file never holds another user's entries | Two users each have entries in November. User A exports | Only A's entries are in the file |
| RPT-12 | L4 | unit | The pictures of a month say the same as Overview | November until today | Income, spending, every category and the days are the same as in the report. The two days that took the most are marked |
| RPT-13 | L4, K6 | unit, demo | Amounts are on the pictures only when asked for, and names and notes of entries never | Make the words with and without amounts | Without: shares and counts, no ฿. With: ฿ too. Neither holds the name or the note of an entry |
| RPT-14 | L4 | unit, demo | A month that is over, one without money left and one without spending have words of their own | Goal reached, goal missed by ฿1, more spent than came in, no income, no spending | The goal is only called reached when the month is over. No spending: a message and no picture |
| RPT-15 | L4 | demo | A month can be saved as five pictures or as one | Press Share on Overview, then save both | Five PNG files of 1080 by 1920 and one of 1080 by 1350. The month and the account name are on them, and nothing is sent to the server |
| RPT-16 | L4 | demo | The pictures can go straight to another app | A device that can share files | Share hands over the same files. Without that, only Save is there |
| RPT-17 | L4 | demo | Only the chosen pictures are saved or shared | Leave out two of the five pictures and save. Then press Choose none | Three files. The button says how many. With none chosen nothing can be saved. A new drawing keeps the choice |
