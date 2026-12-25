# Sign in and demo

Sign in uses Google only. There is no guest account: Watch demo opens the whole site on sample data.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| AUT-01 | A1 | live | Anyone with a Google account can sign up | Sign in with a Google account that is not on any list | Overview opens for a new user, with Everyday and Cash at 0 |
| AUT-02 | A1 | live | Cancelling at Google returns to Sign in | Press Sign in with Google, then cancel at Google | The Sign in page is back with a short message. No account is made |
| AUT-03 | A1 | live | The user stays signed in until they sign out | Sign in, close the browser and open the site again. Then press Sign out and press Back | Still signed in after opening again. After signing out, Back shows no data |
| AUT-04 | A2 | demo | Every page sends a signed-out visitor to Sign in | Open the address of each page without signing in | Sign in opens each time. The first answer from the server holds no money data |
| AUT-05 | A2 | demo | Every data address refuses a signed-out visitor | Call each API address and server action without signing in | 401 each time, with no data |
| AUT-06 | A2 | unit | After signing in, the user can only be sent to a page of this site | Return address "/goals". Then "https://evil.example" and "//evil.example" | Goals. Then Overview for the other two |
| AUT-07 | A3 | demo | Watch demo opens every page without signing in | Press Watch demo on Sign in, then open every page from the menu | Overview, Accounts, Transactions, Add transaction, Goals, Upcoming, Borrow and lend, Import data, Profile and Settings all open |
| AUT-08 | A4 | demo | Every demo page says it is a demo | Open every page in the demo | Each one has the demo label and a way to sign in |
| AUT-09 | A4 | demo | Nothing done in the demo is saved | Add an expense of 100, leave the demo and open it again | The entry shows while the demo is open. On opening again it is gone and the balances are the sample's |
| AUT-10 | A4 | demo | The demo never talks to the database | Record every network request while adding, editing, importing and exporting in the demo | No request to the database or to any address that saves data |
| AUT-11 | A4 | unit | Demo data covers 12 months up to the day it is opened | Build the demo for 22 Nov 2026, then for 15 Mar 2027 | Entries from Dec 2025 to 22 Nov 2026. Then from Apr 2026 to 15 Mar 2027. None is in the future |
| AUT-12 | A4 | demo | Every chart in the demo has data | Open the demo on the 1st of a month and on the last day | No card on Overview, Goals or Upcoming says there is nothing yet |
| AUT-13 | A4, K6 | check | Demo data is invented | Read the demo data in the repository | Only made-up names and amounts. No real person, account number or e-mail address |
| AUT-14 | A5 | db | One user reads nothing of another user's | Users A and B each have rows in every table and view. B reads all of them | B sees only B's rows. Asking for A's row by its id returns nothing |
| AUT-15 | A5 | db | One user changes nothing of another user's | B updates and deletes A's rows by id in every table | No row changes. A's data is the same as before |
| AUT-16 | A5 | db | One user cannot attach an entry to another user's account | B adds an expense on A's account id, then a repayment on A's loan id, then a row with A as its owner | All three are refused |
| AUT-17 | A6 | live | Deleting the account removes everything | Confirm Delete my account for a user with rows in every table and a photo | No row and no photo is left. The user is signed out. Signing in again starts as a new user |
| AUT-18 | A6 | demo | Deleting the account needs a clear confirmation | Press Delete my account, then Cancel | The window says it cannot be undone and offers to export first. After Cancel nothing changes |
| AUT-19 | A6 | demo | A page says what the site keeps | Open the privacy page without signing in | It lists what is stored, why, who can read it and how to delete it |
| AUT-20 | A1, K2 | demo | The Sign in slides move by themselves and can be stopped | Wait 3 seconds, press Pause and wait 6 seconds, then press Next and Previous | It moves to slide 2, stays there while paused, then goes to 3 and back to 2. There are 5 slides |
| AUT-21 | A5 | demo | No script can read the session or call another site | Sign in, read the cookies from a script, then call another address from a script | The session is not among the cookies. The call is refused |
| AUT-22 | A5 | demo | A token made for another browser does not sign in | Send the token of one visitor to the sign-in address without the cookie of that visitor, then with a wrong one | Back on Sign in with a message, both times. No session is given |
| AUT-23 | A1, A4 | demo | The button in the demo opens Google at once | Open Accounts in the demo and press Sign in with Google. Then do it again while signed in | Google opens, without the Sign in page in between. After it, Overview shows the visitor's own data. The second time Overview opens without Google |
| AUT-24 | A6 | demo | Anyone can read the terms | Open Terms from Sign in without signing in | The terms open, with a way to What we store and back |
| AUT-25 | A1 | demo | A tab that was left open does not stay in after signing out in another | Open the site in two tabs, sign out in one and go back to the other | Sign in is shown there too |
| AUT-26 | A1, A5 | demo | A tab of one person does not touch the data of the next one | Open the site in two tabs, sign out in the second and sign in there as somebody else. Save an entry in the first tab, then go back to it once more | The save is refused and the second person has no new entry. Going back to the first tab shows the pages of the second person |
| AUT-27 | A1 | unit | No answer from the sign-in service is not the same as signed out | Open Goals while the sign-in service does not answer, then with no session | First a message that the visitor is still signed in and to try again. Then Sign in, with the way back to Goals |
| AUT-28 | A4 | unit, demo | The demo shows what notes are for | Open Transactions in the demo, on any day of the year | Some entries of the current month and of every earlier month have a note, most have none. One of them is too long for one line. The amounts are the same as without notes |
