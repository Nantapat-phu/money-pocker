# Accounts and cards

Balances at the end of 22 Nov in the November sample: Everyday 3,330, Wallet 411, Cash 380, Credit card -640.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| ACC-01 | B3 | unit | Each account has its own balance | Load the November sample | Everyday 3,330, Wallet 411, Cash 380, Credit card -640 |
| ACC-02 | B3 | unit | The total takes away what is owed on the credit card | Load the November sample | Total 3,481 |
| ACC-03 | B1 | demo | Every kind of account can be added | Add one bank account, one e-wallet, one cash account and one credit card with bill day 5 | All four are in the account list, each with its own type |
| ACC-04 | B1 | demo | The starting balance is not income | Add a bank account with a starting balance of 1,000 | Total rises by 1,000. This month's income does not change |
| ACC-05 | B1 | demo | A debit card takes money from an account and has no balance of its own | Add a debit card named Campus card, last digits 1234, linked to Everyday | The card is in the card deck. The total is still 3,481 |
| ACC-06 | B1 | demo | Removing a debit card keeps the account and its entries | Remove the debit card linked to Everyday and confirm | The card is gone. Everyday is still 3,330 with all its entries |
| ACC-07 | B1 | demo | A new account name shows everywhere | Rename Wallet to Daily wallet | Accounts, the Transactions filter and past entries all say Daily wallet. Its balance is still 411 |
| ACC-08 | B1 | db | Two active accounts cannot share a name | Add a bank account named "everyday" while Everyday exists | Refused, with a message that the name is taken |
| ACC-09 | B1 | db | There is always one main account | Make Wallet the main account | Wallet is the main account and Everyday no longer is, in one step |
| ACC-10 | B2 | demo | No form asks for a full card number, expiry date or CVV | Open Add account, Add a card and both edit forms | The only number about a card is "last 4 digits". There is no field for a full number, expiry date, PIN or CVV |
| ACC-11 | B2 | unit | The last 4 digits must be exactly 4 digits | Try "123", "12345", "12a4" and "0123" | The first three are refused. "0123" is saved with its zero |
| ACC-12 | B6 | demo | A credit card needs a bill day before it can be saved | Add a credit card and leave the bill day empty | It is not saved. The form asks for the bill day |
| ACC-13 | B6 | unit | The bill day is a day from 1 to 31 | Try 0, 1, 31 and 32 | 1 and 31 are accepted. 0 and 32 are refused |
| ACC-14 | B6 | demo | Only credit cards ask for a bill day | Choose bank account, e-wallet, cash and debit card in turn | The bill day field is not shown for any of them |
| ACC-15 | B7 | db | A first sign-in creates two accounts at 0 and the starter categories | Create a new user | Everyday (bank, main) and Cash, both at 0. 21 categories: 17 for spending and 4 for income |
| ACC-16 | B7 | db | Signing in again does not create a second set | The same user signs out and in again | Still two accounts and 21 categories |
| ACC-17 | B4 | demo | An account that still holds money cannot be removed | Press Remove on Cash, which holds 380 | It is not removed. The message says 380 is left and offers to move it or adjust it to 0 |
| ACC-18 | B4 | unit | An account below zero cannot be removed either | Ask to remove an account at -50 | Refused |
| ACC-19 | B4 | demo | Removing an account always asks first | Move all the money out of Cash, press Remove, then Cancel | A window explains that the account is hidden and can be brought back. After Cancel, Cash is still in the list |
| ACC-20 | B4 | demo | A removed account is hidden and its past stays | Remove Cash at a balance of 0 and confirm | Cash is not in the account list or in any account picker. Its old entries still say Cash. November spending is still 9,499 |
| ACC-21 | B4 | db | The database never deletes an account | A signed-in user sends a delete for their own account straight to the database | Permission denied. The account is still there |
| ACC-22 | B4 | demo | The main account cannot be removed | Bring Everyday to 0, then look for Remove | Remove is not offered. The page says to choose another main account first |
| ACC-23 | B4 | demo | A removed account can be brought back | Open Account history and press Bring back on Cash | The window shows the date it was removed. Cash is back in the list with its old entries |
| ACC-24 | B4 | demo | Bringing back an account whose name is taken asks for a new name | Remove Cash, add a new account named Cash, then bring the old one back | It asks for another name. After typing Old cash, both accounts are in the list |
| ACC-25 | B4 | demo | Reusing the name of a removed account offers the old one | Remove Cash, then type Cash in Add account | A note says a removed account has this name and offers Bring back. Adding a new one is still possible |
| ACC-26 | B4, C1 | unit | No new entry can use a removed account | Save an expense of 50 on a removed account | Refused |
| ACC-27 | B3, B4 | unit | Money never disappears with a removed account | Cash is removed at 0. Then change one of its old expenses from 50 to 40 | Cash holds 10. The total counts it and Account history shows it |
| ACC-28 | B5 | unit | Adjusting down records the difference | Everyday is 3,330. Type 3,200 as the real balance | One adjustment of -130. Everyday is 3,200. Income 12,500 and spending 9,499 do not change |
| ACC-29 | B5 | unit | Adjusting up records the difference | Wallet is 411. Type 450 | One adjustment of +39. Wallet is 450 |
| ACC-30 | B5 | unit | The same balance records nothing | Wallet is 411. Type 411 | No entry is added. Save is off |
| ACC-31 | B5, B4 | unit | An account can be adjusted to 0 | Cash is 380. Type 0 | One adjustment of -380. Cash is 0 and can now be removed |
| ACC-32 | C4 | demo | A transfer needs two different accounts | Choose Everyday in both boxes | It cannot be saved. The form asks for two different accounts |
| ACC-33 | B1 | demo | Choosing a card shows that card's entries | Press the credit card in the deck | The list shows Lunch 65 on 7 Nov and Shoes 575 on 18 Nov, and nothing else |
| ACC-34 | B4 | db | An account with money in it is not removed by accident | Remove Cash while another device adds an income of 500 to it at the same moment | It is refused, and Cash is still there with its 500 |
