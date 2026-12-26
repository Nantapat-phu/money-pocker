# Every page

How a person gets to each page, what they see first, and why it was made that way. All amounts are from the demo, on Sunday 22 November 2026.

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
  signin["Sign in"] -->|Continue with Google<br>or Watch demo| overview["Overview"]
  overview -->|what should I do?| insights["Insights"]
  overview -->|that day's entries| transactions["Transactions"]
  overview -->|what is due?| upcoming["Upcoming"]
  overview -->|where is it?| accounts["Accounts"]
  overview -->|who owes whom?| loans["Borrow and lend"]
  insights -->|change the goal<br>or a limit| goals["Goals"]
  add["Add transaction"] -->|saved, everything<br>is counted again| overview
  transactions --> import["Import data"]
```

On a computer and a tablet the seven pages are in the menu at the top, with **Add transaction** beside them. A phone has five buttons at the bottom, with the plus in the middle.

**Pages:** [Sign in](#sign-in) · [The demo](#the-demo) · [Overview](#overview) · [Insights](#insights) · [Add transaction](#add-transaction) · [Transactions](#transactions) · [Accounts](#accounts) · [Goals](#goals) · [Upcoming](#upcoming) · [Borrow and lend](#borrow-and-lend) · [Import data](#import-data) · [Profile and Settings](#profile-and-settings) · [What we store and Terms](#what-we-store-and-terms) · [Windows that open anywhere](#windows-that-open-anywhere)

## Sign in

One sentence about the site, next to five moving examples of what is inside. **Continue with Google** goes to the Overview, or to the page the person was trying to open. **Watch demo** opens the whole site without an account. Links to what the site stores and to the terms are under the buttons, so they can be read before signing in.

Somebody new starts with two accounts, Everyday and Cash, both at ฿0, and 21 categories. They can log right away.

## The demo

A black bar at the top says that the data is made up and nothing is saved. Everything works as on the real site: adding, paying, importing. Leaving the demo forgets it all. The one thing that is really sent is Feedback.

## Overview

<img src="images/overview.png" alt="The Overview page" width="100%">

**The question:** how am I doing right now?

1. Pocker, the balance, and how much can be spent a day. What is due and the saving goal are already taken off.
2. This week against the weeks before, and the three categories most of it went to. Pointing at a bar shows the same for that week.
3. The saving expected at the end of the month, against the goal.
4. The next four times money will move.
5. The month as a calendar, with the entries of the chosen day beside it.
6. Accounts, and who owes whom.

Every card leads to the page with the full story. **Share** makes pictures of the month, and **Export** makes a file.

**Why:** the first version also held every analysis, and nothing stood out. What answers "right now" stayed. The rest became Insights. The card of the day opens on the last day with entries, because people log in the evening and today is still empty in the morning.

## Insights

<img src="images/insights.png" alt="The Insights page" width="100%">

**The question:** what should I do next?

1. **Do this first.** The one thing that helps most, the purchase behind it, and what is left if it stops.
2. Three questions with their answers beside them. Pressing one scrolls to the card that explains it, and that card bounces a little to show which one it is.
3. **Where to cut.** Wants that are close to their limit or over it.
4. **Balance.** Day by day, with a dashed line for the forecast and the answer in words at the top right.
5. Six months of spending, and entries per day.

A month that is over can't be changed any more, so there the first card says how it ended.

**Why:** a chart says what happened. Somebody who is running out of money wants to know what to do, so the answer comes before the charts. The advice comes from written rules, and each piece of it can be traced back to its entries.

## Add transaction

**The question:** what will this purchase do to my month?

<img src="images/quick.png" alt="Quick add with one line read into an item, an amount, an account, a date and a category" width="400" align="right">

1. Choose expense, income or transfer, and type the amount. A card beside the form shows the new balance and the new expected saving before anything is saved.
2. Type a name. The category fills itself in from what was logged before, and each category shows how much of its limit is left.
3. The account and the date are already filled in. A note is optional.
4. **Save** counts every page again and clears the form for the next entry.
5. **Recently added** shows the last entries beside the form, the newest first, so it is clear what is in already. Five fit, and scrolling the card shows up to twenty. Pressing one opens it again to correct it.

**Quick add** reads one line, in English or Thai. **Log again** keeps the five things that are bought most often. **No spending today** marks a day as logged. An amount far above the usual one brings up a warning, but it can always be saved.

**Why:** at this moment people still remember what they bought, and may still change their mind about it.

<br clear="right">

## Transactions

**The question:** where is that entry I got wrong?

The latest entries come first, grouped by day with the total of each day. They can be filtered by wants, needs, income or transfers, searched by name, or narrowed down to one week or category. Pressing a row opens it for editing in place. Deleting always asks first.

**Why:** people come here because they remember a mistake. Finding it and fixing it on the spot is the whole job.

## Accounts

<img src="images/accounts.png" alt="The Accounts page" width="100%">

**The question:** how much do I have, and where is it?

One sentence says how much there is, how much is owed and what remains. Below it are the cards and the accounts. Choosing one shows its balance over time and its latest entries. **Adjust balance** takes the amount that is really there and logs the difference.

An account with money in it can't be taken away until the money is moved. After that it is hidden, and its history can bring it back.

**Why:** a full card number, an expiry date and a security code have no field here. What is never stored can't leak.

## Goals

<img src="images/goals.png" alt="The Goals page" width="100%">

**The question:** how much less do I have to spend, and on what?

The slider asks what happens at another amount a day. It can be moved freely, because nothing is saved. **Where to cut** splits the same question over categories, and **Use this plan** turns the answer into limits. Limits can also be changed one by one, and save themselves.

If every cut together is still not enough, the page says so and offers a goal that can be reached. Trends need three months of entries, and say so until then.

**Why:** "spend less" doesn't help anybody. ฿21 less a day is something a person can say yes or no to.

## Upcoming

<img src="images/upcoming.png" alt="The Upcoming page" width="100%">

**The question:** what still has to be paid, and when?

One sentence warns about the days when a lot leaves at once, above five weeks of calendar. Choosing a day shows what is due. **Pay** logs the expense and moves the date on to the next round, and can be taken back. What was not paid in time stays, marked as late.

A subscription can be shared with friends. One press on Pay logs the user's own part as spending and the friends' parts as money they owe. The site also notices costs that repeat every month and offers to add them, but never adds them by itself.

**Why:** what pushes a balance below zero is often a large payment that everybody knew about and nobody remembered.

## Borrow and lend

<img src="images/loans.png" alt="The Borrow and lend page" width="100%">

**The question:** who owes me, and whom do I owe?

Two sides, sorted by the day the money should come back. Paying back in parts works, paying back more than is owed does not. Settled loans are hidden until asked for.

**Why:** a loan changes the balance, but it is neither income nor spending. Counting it as spending would make a month look expensive because of a favour to a friend.

## Import data

1. Choose an Excel or CSV file. It is read on the person's own device.
2. Check it before anything is saved. Uncertain categories come first. Rows that are repeated or have a wrong date are left out, with the reason. A card shows the balance before and after.
3. Import, and tick the entries off one by one or all at once. **Edit** opens any of them right there.
4. Files from before stay in a list under the first step. Open one to look back, change its entries or undo it.

If a column is unclear, the page asks which one holds the date and the amount. **Undo the import** removes the whole file again.

**Why:** a wrong import takes longer to repair by hand than to log again, so it can be checked first and taken back later.

## Profile and Settings

Profile has the name, the picture, the saving goal and the paydays. Deleting the account is in a card of its own at the bottom, offers a copy of the data first and says that it can't be undone.

Settings starts with the categories, since that is what people change most. Below are the email alerts, which are all off until somebody ticks the ones they want, a backup file every month or every few months, the language, the size of the site, and the days on which a week and a month start. Emails have their own language setting.

## What we store and Terms

What the site keeps and why, who can open it, how to delete it, and what the site is not responsible for. Both open without signing in. Big changes are announced on the site at least 7 days before they count.

## Windows that open anywhere

| Window | From | What it does |
|---|---|---|
| Notifications | The bell | Limits, payments and loans in groups. Each one leads to its page |
| Export | Overview, Transactions, Settings | One month, chosen days or everything, with every entry or only some categories. As a statement with the balance after each entry (PDF), a one-page summary (PDF) or Excel |
| Share | Overview | Five pictures of the month or a single one. Amounts stay hidden until they are ticked |
| Feedback | The profile menu | A problem, something hard to use, or an idea. It shows what is sent along |
| Notice bar | Appears by itself | Only when something important is going to change, with the date |
