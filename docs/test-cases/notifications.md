# Notifications and reminders

Every alert is saved in the site first and emailed second. Times are Thai time.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| NOT-01 | E2 | unit | A want category at 80% of its limit gives one alert | Entertainment goes from 520 to 560 of 700, then to 620 | One "near" alert at 560. No second one at 620 |
| NOT-02 | E2 | unit | Going over the limit is a separate alert | Entertainment goes on to 701 | One "over by 1" alert, although "near" was already sent this month |
| NOT-03 | E2 | unit | A fixed need such as rent does not give a "near" alert | Rent 1,500 of 1,500, then 1,600 | No alert at 1,500. An "over by 100" alert at 1,600. Goals still labels Rent as near |
| NOT-04 | J3 | unit | An alert comes when Wants are heading over target | Wants limits add up to 2,000. Forecast 2,698.64. Then try a forecast of 2,000 | One alert: about 699 over. No alert at exactly 2,000 |
| NOT-05 | J3 | unit | With no Wants limit there is no forecast alert | No want category has a limit | No alert |
| NOT-06 | J3, E2 | db | The same subject is never sent twice in one month | Run the daily job on 22, 23 and 24 Nov with the same forecast, then on 1 Dec | One alert in November and a new one in December |
| NOT-07 | B6, H1 | unit | A payment is announced 2 days before | A subscription due 25 Nov, an installment due 25 Nov, a bill due 25 Nov and a credit card bill due 25 Nov. Run on 22, 23 and 24 Nov | Nothing on the 22nd. Four alerts on the 23rd. Nothing new on the 24th |
| NOT-08 | H1 | unit | A missed run does not lose the alert | Due 25 Nov. The job does not run on the 23rd. Run it on the 24th | The alert is sent on the 24th |
| NOT-09 | H2, B6 | unit | A bill on day 31 is announced on the right day in a short month | Bill day 31 in November | The alert is on 28 Nov, for 30 Nov |
| NOT-10 | H1 | unit | Something already paid is not announced | Due 25 Nov and paid on 20 Nov. Run on 23 Nov | No alert |
| NOT-11 | I3 | unit | A loan is announced on its date, both ways | Mint is due to pay back on 24 Nov, the user is due to pay Ploy on 30 Nov | One alert on 24 Nov and one on 30 Nov. None if the loan is already settled |
| NOT-12 | E2, J5 | demo | The bell groups alerts by kind and counts them | Open the bell with one limit, one bill, one subscription and one loan alert | The bell shows 4, under Limits, To pay, Subscriptions, and Borrow and lend |
| NOT-13 | J5 | demo | A dismissed alert stays away | Dismiss one alert, then reload | The bell shows one fewer and the alert is not back |
| NOT-14 | J5 | demo | Clear all can be undone | Dismiss one of 4 alerts, press Clear all, then Undo | The other 3 come back. The one dismissed first does not |
| NOT-15 | J4 | unit | Mail goes to the address used to sign in | Run the daily job for a user | One recipient: the address of their Google account. The address is never shown to other users |
| NOT-16 | J4, N3 | unit | Each kind of mail can be turned off alone | Turn off payments only, with one limit alert and one payment alert waiting | The mail holds the limit alert only. The payment alert is still in the bell |
| NOT-17 | J3, J4 | unit | Money alerts come in one mail a day | Three money alerts are waiting. Run the daily job twice on the same day | One mail with all three. The second run sends nothing |
| NOT-18 | J5 | unit | When mail fails, the alert is still in the site | Gmail returns an error. Run again the next day with Gmail working. Then stop a round while it is sending | The bell shows the alert on the first day. The mail goes out on the second day, once. After a stop, a round 10 minutes later sends it |
| NOT-19 | J5 | unit | One user's mail problem does not stop the others | Three users are due a mail and the second one fails | The first and third get theirs |
| NOT-20 | N2, J4 | unit | Mail follows the website's language until a mail language is chosen | The same alert for a user on English and a user on Thai | English mail and Thai mail. Entry names are not translated |
| NOT-21 | J4, K6 | unit | Names in a mail are shown as text | A subscription named `<b>Plan</b><script>x</script>` | The mail shows those exact characters |
| NOT-22 | J4, A2 | unit | The scheduled jobs answer only to the scheduler | Call each job address with no secret, then with a wrong one | Refused both times. No mail and no forecast is made |
| NOT-23 | M1 | demo | The logging reminder can be set and turned off | Set 19:45 and reload. Then turn it off and reload | 19:45 stays. Then it stays off and keeps the time |
| NOT-24 | M1 | unit | No reminder when it is turned off | Reminder off, nothing logged today, 20:30 passes | No mail |
| NOT-25 | M2 | unit | A day with an entry is not reminded | One entry dated today | No mail |
| NOT-26 | M2 | unit | An entry for yesterday does not count for today | Today the user logs one entry dated yesterday | The reminder is sent |
| NOT-27 | M3 | unit | The reminder goes out within 10 minutes and once a day | Set to 20:32. The job runs every 5 minutes from 20:30 to 20:50 | One mail, at 20:35 |
| NOT-28 | M3 | unit | Changing the time after the mail does not send a second one | Sent at 20:30. Change the time to 21:00 the same evening | No second mail today. Tomorrow it goes out at 21:00 |
| NOT-29 | M3 | unit | A reminder just before midnight belongs to the day that ended | Set to 23:58, nothing logged on 22 Nov. The job runs at 00:00 on 23 Nov. Then again with a time in the night, 00:30 | One mail about 22 Nov, both times. The reminder for 23 Nov can still go out that evening |
| NOT-30 | M4 | demo | A day without spending can be confirmed | Nothing is logged today. Press No spending today | It is marked and no reminder comes tonight |
| NOT-31 | M4 | demo | A day with spending cannot be marked as no spending | 22 Nov has 3 entries. Press No spending today | It is not marked. The message says 3 entries are already logged |
| NOT-32 | M4 | unit | Logging an expense later removes the mark | Mark today as no spending, then log an expense of 50 today | The mark is gone and the expense counts |
| NOT-33 | N3 | unit | The daily summary goes out at the chosen time | Set to 21:00 on 22 Nov with the November sample | One mail after 21:00: spent 224 today, 9,499 this month, expected saving 838 |
| NOT-34 | N3 | unit | The weekly summary goes out on the last day of the week | Weekly at 21:00, week starts on Monday. Run the job every night from 16 to 22 Nov | One mail, on the night of 22 Nov: spent 1,999 this week, 104 more than the week before, top categories Food 635, Shopping 575, Entertainment 270 |
| NOT-35 | N3 | unit | The monthly summary goes out on the last day of the month | Monthly at 21:00. Run the job every night of October, then again with the month starting on day 25 | One mail, on the night of 31 Oct: spent 12,250, saved 250. With day 25 it goes out on the night of the 24th |
| NOT-36 | N3 | unit | Mail language is separate from the website's | Website in English with mail set to Thai, and a Thai website user who never chose a mail language | Both get Thai mail |
| NOT-37 | N7 | unit | The backup comes only as often as the user chose | Run the daily job every night of a year with off, 1, 3 and 6 months, and once with the month starting on day 25 | 0, 12, 4 and 2 mails, on the first day of the month. With day 25 it comes on the 25th |
| NOT-38 | N7 | unit | The file of the backup holds every entry | Open the attached file of the November sample | The same rows as the export on the site, also for entries of other months. Without any entry there is no mail. The mail says what Import does not read back |
| NOT-39 | N7 | unit | A backup that failed is sent on a later day, once | The mail server is down on 1 and 2 January | One mail, on 3 January |
| NOT-40 | N7 | demo | How often the backup comes can be chosen in Settings | Turn it on, choose every 3 months, save and reload. Then turn it off | Off at first. The choice stays, and the text names the months |
| NOT-41 | J5 | db | An address that nobody confirmed gets no mail | A user with a confirmed address, then the same one without | On the list for mail first, then no longer |
| NOT-42 | J5 | unit | Every mail also comes as plain text, and says where to turn it off | Alerts with a subscription called `<b>Tom & Co</b>`, the backup, the reminder and the summary | Each has the same words without HTML and ends with the address of Settings. The mail program gets that address to unsubscribe |
| NOT-43 | N3 | db | Every kind of mail is off until the user turns it on | A new user with an address, a passed limit and nothing logged today. Run both rounds, then turn on the limit mail and run the daily round again | No mail at first, while the alert is in the bell. Then one mail |
