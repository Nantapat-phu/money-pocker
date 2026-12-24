# Database rules

The approved schema has its own SQL test with 42 checks. These cases are the rules the site leans on, plus the gaps that code must close.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| DBS-01 | A2, A5 | db | Row level security is on for every table | List the tables in the public schema | All 19 have row level security and a policy. A new table without them fails this test |
| DBS-02 | A2 | db | A signed-out visitor reaches no table and no view | Read every table and both views without signing in | Permission denied for all of them |
| DBS-03 | A6 | db | Deleting a user leaves no row behind | A user has rows in all 19 tables. Delete the user | 0 rows are left in every table |
| DBS-04 | J3, Q1 | db | Users cannot change what only the server may change | A user sets emailed_at on an alert, the status of their feedback, and a row in forecasts | All three are refused |
| DBS-05 | B3 | db | The balance view agrees with the ledger rules | Load the November sample and read account_balances | Everyday 3,330, Wallet 411, Cash 380, Credit card -640, the same as the code gives |
| DBS-06 | I2 | db | The loan view agrees with the ledger rules | Load the sample and read loan_balances | Mint 300 and 219, Ploy total 500 and 300 left |
| DBS-07 | B7 | db | A profile without a name still works | Create a user whose Google account gives no name | The name is "You" |
| DBS-08 | B4, C1, F2, G2, I2 | db | Rules the tables do not hold are held by the server | Send these straight to the server, past the forms: an entry on a removed account, a new entry on a future date, a third payment of a 2-payment plan, 150 back on a loan of 100, friend shares above the price, and a credit card without a bill day | All six are refused. The tables alone accept them, so a check in the form is not enough |
| DBS-09 | C1 | db | Two edits at once do not lose one in silence | Open the same entry in two tabs. Save 100 in the first, then 200 in the second | The second is told that the entry has changed since it was opened, and nothing is lost without a word |
| DBS-10 | C1 | db | A save that is tried again is saved once | Send the same changes with the same id twice at the same moment. Send a refused save again, corrected, with its id. Let somebody else use the same id | Saved once, and the second answer says so. The corrected one is saved. The other person is not held back |
