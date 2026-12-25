# Feedback


[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| FBK-01 | Q1 | demo | Feedback opens from the profile menu on every page | Open the profile menu on each page of the site | Feedback is there every time. It offers A problem, Hard to use and An idea |
| FBK-02 | Q1 | unit | A message has 1 to 1,000 characters | Try "", "   ", 1,000 smiley faces and 1,001 letters | Only the 1,000 faces are accepted. The counter counts each face as one, as the database does |
| FBK-03 | Q2 | demo | The user sees what is attached before sending | Open the form on Goals | It says the page name, screen size and browser are sent, and that money data is not |
| FBK-04 | Q2 | unit | Only the listed details are sent | Send feedback from Transactions with a filter and a search in the address | The saved row holds kind, message, page, screen size and browser. The page is "Transactions", without the search text |
| FBK-05 | Q3 | demo | Closing the window keeps the text until the page changes | Type a message, close, and open again. Then go to another page and open it | The text is still there. On the other page it is empty |
| FBK-06 | Q1 | db | A user can send 10 messages a day | Send 11 in one day. Try again when the first is more than 24 hours old | The 11th is refused with a message that says to try tomorrow. Later it is accepted. Two sent at the same moment do not get past the limit |
| FBK-07 | Q1, A4 | demo | Feedback from the demo is sent too | Open Transactions in the demo with a search, and send feedback without signing in | It says the feedback was sent, and the text is gone. The saved row holds the same details as one from a user, and belongs to nobody. Neither the search nor the made-up entries are in it |
| FBK-08 | Q3 | demo | The window stays until the answer is there | Press Send on a slow connection, then Escape and outside the window. Then the connection fails | The window stays open and the text cannot be changed while it is sending. After that it says it was not sent, and the text is still there |
| FBK-09 | Q2 | unit | The person who runs the site gets a mail about new feedback | An idea "A dark theme" sent from Transactions on a 1440x900 screen in Firefox | Subject "Feedback: An idea, Transactions". Plain text with the message, page, screen and browser, and no name or address of the user |
| FBK-10 | Q2 | unit | The mail says when feedback came from the demo | The idea of FBK-09, sent from the demo | Subject "Feedback from the demo: An idea, Transactions". The text is the same |
| FBK-11 | Q1 | db | The demo can send 20 messages a day, all visitors together | Send 20 without a user, then one more. Then one as a user. Try the demo again when the first is more than 24 hours old. Then try as a visitor and a user without going through the server | The 21st is refused. The user is not held back. Later the demo can send again. A visitor cannot write to the table, and a user can neither send without their own name on it nor read what the demo sent |
| FBK-12 | Q1 | unit | One visitor cannot use up the messages of the demo | From one address 5 messages, then a 6th. Then one from another address. Try the first again after 24 hours | The 6th is refused, the other visitor is not. After 24 hours the first can send again. The address is only held in memory and never saved |
