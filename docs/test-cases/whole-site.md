# Whole site


[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| WEB-01 | K1 | check | The site costs 0 baht | Read the plans of Vercel, Supabase, Google Cloud and Gmail | All are free plans with no card that could be charged |
| WEB-02 | K2 | live | The public link works on a phone and a computer | Open the link on a real phone and a real computer, signed out | Sign in opens with no error, and Watch demo works on both |
| WEB-03 | K2, N6 | demo | No page scrolls sideways or cuts text | Open every page at 320, 360, 390, 768, 1024, 1050 and 1440 px, in both languages and both sizes | Nothing is wider than the screen and no text leaves its box |
| WEB-04 | K3 | unit | Every text exists in both languages | Compare the English and Thai text files | The same keys on both sides, none empty, and the same placeholders in each pair |
| WEB-05 | K3 | demo | The first visit is in English | Open the site in a new browser whose language is Thai | English |
| WEB-06 | K4 | unit | Rules do not depend on the screen or the database | Read every import in `src/domain` | None points to React, Next.js, Supabase, `src/features` or `src/app` |
| WEB-07 | K4 | check | Each feature has its own folder | Read `src/features` | One folder per module in the system design. A feature uses another only through what it exports |
| WEB-08 | K5 | check | The README explains the project and can be followed | Follow the README on a clean computer | It has the problem, features, system structure, how to run it and the live link. The site runs by following it |
| WEB-09 | K6 | check | No secret or real data is in the repository | Scan every commit for keys, passwords, e-mail addresses and private files | Nothing is found. `.env` files are ignored and only names of settings are listed |
| WEB-10 | K6 | check | No server secret reaches the browser | Build the site and search the browser files for the server key, the mail password and the job secret | None is there |
| WEB-11 | K2 | demo | The site uses its own pickers | Look for `select` and for date, time and month inputs on every page | There are none. The site's own list, date and time pickers work with a mouse, a finger and a keyboard |
| WEB-12 | K2 | demo | Everything can be used with a keyboard | Add an expense, open the bell and close a window without a mouse | The focus can always be seen. Escape closes a window and returns to the button that opened it |
| WEB-13 | K2 | demo | Pages pass an automatic accessibility check | Run axe on every page, in both languages | No serious or critical problem |
| WEB-14 | K2 | demo | Reduced motion is respected | Turn on reduced motion and open every page | Nothing slides, jumps or counts up. Every number and card is still shown |
| WEB-15 | K2 | demo | A wrong address and a server error have their own pages | Open an address that does not exist. Then force an error on Overview | Both pages explain what happened and offer a way back. No code details are shown |
| WEB-16 | K3 | unit | Money is written the same way everywhere | 1234.5, -640, 0 and 0.4 as whole baht. 1234.5 with satang | ฿1,235, -฿640, ฿0 and ฿0. Then ฿1,234.50 |
| WEB-17 | K2 | demo | Cancel goes back to where the visitor came from | On Accounts choose Wallet, press Transfer money, then Cancel. Then open Add transaction directly and press Cancel | Back on Accounts with Wallet still open. The second time Overview opens |
| WEB-18 | K2 | demo | Coins come out of what was pressed | Press Pocker on Overview. On Goals press Set it to reach. On Upcoming pay the card bill, whose button is gone after it | Coins start at Pocker, at the amount that reaches the goal, and at the button. Never in the corner |
| WEB-19 | K2 | demo | Printing shows every card | Open Overview, do not scroll, and print | No card is blank |
| WEB-20 | K2 | unit | A big change is announced before it counts | A notice posted on 1 January for a change on 8 January. Open the site on 31 December, 1 January, 8 January, 7 February and 8 February | Nothing, "From 8 January 2027", "Since 8 January 2027", the same, nothing |
| WEB-21 | A6 | unit | The terms do not change without a notice of 7 days | Compare the text of the terms with the last known version, and read every notice | The text is the same, or a notice starts on the day of the new version. Every notice starts at least 7 days after it was posted |
| WEB-22 | K2 | unit | A thrown coin moves the way a real one does | The path of one coin, cut in 28 steps | It goes sideways at one speed and speeds up downwards by the same amount in every step, so there is no jolt at the top or at the end |
| WEB-23 | K2 | demo | A page opens without waiting for the server | Sign in, let the page load, stop the server from answering, then press Transactions, Goals and Upcoming | Every page opens |
| WEB-24 | K2 | demo | Every worked-out number says how it is worked out | On a phone 360 pixels wide, tap every small i on Overview, Goals, Upcoming, Borrow and lend, Accounts and Add transaction | 8, 4, 3, 2, 1 and 1 of them. Each text is whole inside the screen, and Escape closes it |
| WEB-25 | K2 | demo | Parts that belong together stay together | Open Overview on screens 1920, 1280, 820, 390 and 360 pixels wide, and Email alerts in Settings | The thought starts at most a third of a cloud away from Pocker, does not cover any part of Pocker and stays inside the card. Every tick box starts level with the letters of the first line beside it |
| WEB-26 | K2 | demo | A chosen button stays readable under the mouse | On every page of the demo, point at each button that is already chosen, such as English in Settings | Its words keep their color. White on black does not turn into black on black |
| WEB-27 | K2 | demo | A page that stays open past midnight shows the new day | Open Overview at 23:59:30 and wait a minute | The day card goes from Today, 22 November to Yesterday, 22 November |
| WEB-28 | K2 | demo | Every page ends with the same line | Open every page of the demo and the two pages about the site on a computer and a phone, scroll to the end, press Privacy, then Back | The name, Privacy, Terms and "Free to use" are at the bottom, also on a page with little on it, and nothing covers them. Back returns to the page the visitor came from |
| WEB-29 | K2 | demo | The name in the last line opens Overview | Open Goals in the demo and press Money Pocker at the bottom | Overview of the demo |
| WEB-30 | K2 | demo | Pressing beside the menu of a phone only closes it | On a phone, open Menu and press Previous month under it. Open it again and press Transactions | The menu closes and the month stays. Then Transactions opens and the menu is closed |
| WEB-31 | K2 | demo | A phone does not zoom in on a field | Open every page on a phone and measure the letters in every field | 16 pixels or more. An iPhone zooms in on less |
| WEB-32 | K2 | demo | The demo opens when its Thai words do not load | Choose Thai, block the file with the Thai words, then open Goals | The page opens in English instead of staying blank |
| WEB-33 | K2 | demo | What is chosen does not get wider | Look at the menu, the menu of a phone, a list, a day, a month and a time, chosen and not chosen | The letters are as heavy in both, so nothing moves when it is pressed. A colour shows what is chosen |
| WEB-34 | K2 | demo | An explanation waits until somebody stops at its icon | Move the pointer over an icon without stopping. Then rest on it. Then go to the icon of another card | Nothing opens the first time. It opens after about a third of a second. The next one opens at once. A press or the keyboard never waits |
| WEB-35 | K2 | demo | A panel grows out of its button | Open a list, a date and an explanation, near the top and the bottom of the window. Then open the profile menu | It starts at the button, also when it opens upward or from the right. The corners of the profile menu follow the item inside them |
| WEB-36 | K2 | demo | Names and links beside each other have space between them | Look at the two links under Continue with Google, and at the friends of Music family | No dot and no line between them, and enough space to see two things |
| WEB-37 | K2 | demo | The title stands at the same height on every page | Open every page on a computer, some with buttons beside the title and some without | The first line of the title is at the same height everywhere |
