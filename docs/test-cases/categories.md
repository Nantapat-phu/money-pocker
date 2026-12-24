# Categories

Entries point to a category by its id, never by its name.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| CAT-01 | N4 | demo | A new category can be used everywhere at once | Add Books, a Want, with an emoji, a description and a limit of 400 | Books is in Add transaction, in the Transactions filter and on Goals with a limit of 400 |
| CAT-02 | N4 | unit | A spending category must be Need or Want | Save a spending category with neither chosen | Refused |
| CAT-03 | N4 | db | An income category has no Need or Want label | Insert an income category labelled Want | Refused |
| CAT-04 | N4 | db | Two spending categories cannot share a name | Add "food" while Food exists. Then add an income category named Food | The first is refused with a clear message. The second is allowed |
| CAT-05 | N4 | unit | A category name has 1 to 40 characters | Try "", "   ", 40 characters and 41 characters | Only the 40-character name is accepted |
| CAT-06 | N4 | demo | A new name shows on every page and changes no amount | Rename Drinks to Cafe | Overview, Goals, Transactions and Add transaction say Cafe. It still has 9 entries and 390 spent |
| CAT-07 | N4, J1 | unit | Changing Need to Want moves its spending | Change Food from Need to Want | Wants 4,399 and needs 5,100. Spending is still 9,499 |
| CAT-08 | N4 | demo | A hidden category leaves the forms, not the past | Hide Drinks | Drinks is not in Add transaction. Its 9 past entries still say Drinks. Settings shows it with a button to show it again |
| CAT-09 | N4 | demo | Deleting a category with entries needs a new home for them | Delete Drinks | It cannot be deleted until another spending category is chosen. Income categories are not offered |
| CAT-10 | N4 | unit | The entries move and the totals stay | Delete Drinks and move its entries to Food | Food 2,810. Drinks is gone. Spending is still 9,499 |
| CAT-11 | N4 | db | Moving and deleting happen together or not at all | Delete Drinks into Food, with an error forced after the entries move | Drinks still exists and still has its 9 entries |
| CAT-12 | N4, F1, G1, C6 | db | Log again items, subscriptions, installments and bills move too | Pets has no entries but is used by one Log again item and one bill. Delete it | It asks for a new category. After choosing Home, both point to Home |
| CAT-13 | N4 | demo | An unused category only asks for confirmation | Delete Travel, which nothing uses. Press Cancel, then delete it again and confirm. Do the same without a network | Without a network a message says it was not saved. After Cancel it is still there. After confirming it is gone, and no new category was asked for |
| CAT-14 | N4 | unit | The last visible category of a kind cannot be deleted or hidden | Leave Food as the only visible spending category. Try to delete it, then hide it | Both are refused, because an expense could no longer be logged |
| CAT-15 | N4 | demo | Each category says what it is for, and the user can change it | Read the line beside Personal care, then change it to "Hair and skin" | Every starter category has a line. The new line is shown after a reload |
