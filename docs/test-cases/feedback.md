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
| FBK-07 | Q1, A4 | demo | In the demo nothing is sent, and it says so | Send feedback in the demo | A message says it was not sent and to sign in first. No request leaves the browser |
| FBK-08 | Q3 | demo | The window stays until the answer is there | Press Send on a slow connection, then Escape and outside the window. Then the connection fails | The window stays open and the text cannot be changed while it is sending. After that it says it was not sent, and the text is still there |
| FBK-09 | Q2 | unit | The person who runs the site gets a mail about new feedback | An idea "A dark theme" sent from Transactions on a 1440x900 screen in Firefox | Subject "Feedback: An idea, Transactions". Plain text with the message, page, screen and browser, and no name or address of the user |
