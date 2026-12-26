# Guessing, odd amounts and repeating costs

Order of the guess: the user's own choice, then the last category used for the same name, then the word list where the longest match wins, then the starter model when it is at least 45% sure.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| GES-01 | J6 | unit | A known word gives its category | "Tea", "Movies", "TAXI", "Netflix" | Drinks, Entertainment, Transport, Subscriptions |
| GES-02 | J6 | unit | The longer match wins | "GrabFood lunch" and "Grab to campus". "LINE MAN" and "LINE MAN Ride home" | Food and Transport. Food and Transport |
| GES-03 | J6 | unit | A word inside another word does not match | "Teapot", "Barber" | No guess for either. They must not become Drinks and Entertainment |
| GES-04 | J6 | unit | Names that do not say what was bought are not guessed | "7-Eleven", "Lotus's", "Big C", "Transfer" | No guess |
| GES-05 | J6 | unit | An unknown name gives no guess, not a wrong one | "Xyzzy", when the starter model is 44% sure of Food. Then a name it is 45% sure of | No guess, then Food |
| GES-06 | J6 | unit | A name logged before uses the last category chosen | Log LINE MAN as Food on 10 Nov and as Transport on 12 Nov. Type "line man" | Transport |
| GES-07 | J6 | demo | A category the user picked is never changed | Pick Shopping, then type the name "Coffee" | The category stays Shopping |
| GES-08 | J6 | unit | Income is never guessed as a spending category | Type "Coffee refund" with the type set to Income | No spending category is chosen |
| GES-09 | J6, N4 | unit | A hidden category is not guessed | Hide Drinks, then type "Tea" | No guess |
| GES-10 | J6, N4 | unit | A renamed category still works for names logged before | Rename Drinks to Cafe, then type "Iced tea", which is in the past entries | Cafe |
| GES-11 | J7 | unit | An amount of 4 times the middle amount or more gets a warning | Food has 16 entries and a middle amount of 120. Try 479 and 480 | No warning, then a warning that says the usual is 120 |
| GES-12 | J7 | unit | It must also be at least 200 baht more | Drinks has a middle amount of 50. Try 249 and 250 | No warning, although 249 is more than 4 times 50. Then a warning |
| GES-13 | J7 | unit | A category with fewer than 5 entries gives no warning | Shopping has 2 entries. Try 9,000. Then try a category with 5 entries of 100 and an amount of 400 | No warning, then a warning |
| GES-14 | J7 | unit | With an even number of entries the middle is the average of the two | Six entries: 100, 100, 100, 300, 300, 300. Try 799 and 800 | The middle is 200. No warning, then a warning |
| GES-15 | J7 | demo | The warning does not stop the user from saving | Type 480 in Food and press Save | The warning shows. The entry is saved with 480 |
| GES-16 | J8 | demo | The page says when these helpers become accurate | Open Add transaction and press the icon beside Category | It says category guesses and amount warnings get better after about 3 months of entries |
| GES-17 | J9 | unit | The same cost for 3 months in a row is found | Gym 500 on 5 Sep, 5 Oct and 5 Nov | Gym is suggested: 500, around the 5th, 3 months |
| GES-18 | J9 | unit | Two months, or months with a gap, are not enough | Gym on 5 Oct and 5 Nov. Then Gym on 5 Aug, 5 Sep and 5 Nov | No suggestion for either |
| GES-19 | J9 | unit | A cost that comes twice in a month is not monthly | Gym 500 on 5 Sep, 5 Oct, 5 Nov and 20 Nov | No suggestion |
| GES-20 | J9 | unit | Amounts must be within 15% of the middle amount | Gym 500, 500, 575. Then 500, 500, 576 | Suggested, then not suggested |
| GES-21 | J9 | unit | Days must be within 2 of each other | Gym on 7 Sep, 6 Oct and 5 Nov. Then 8 Sep, 6 Oct and 5 Nov | Suggested, then not suggested |
| GES-22 | J9 | unit | Costs under 100 baht are left out | Parking 99 for 3 months. Then 100 for 3 months | Not suggested, then suggested |
| GES-23 | J9 | unit | A cost that has stopped is not suggested | Gym on 5 Aug, 5 Sep and 5 Oct, nothing by 22 Nov. Then the same with day 25 | Not suggested, because the 5th has passed. Then suggested, because the 25th has not come yet |
| GES-24 | J9 | unit | Costs the site already knows are left out | Rent (a bill), Laptop (an installment) and Video plan (a subscription), each paid 3 months in a row | No suggestion |
| GES-25 | J9, H1 | demo | Nothing goes on the calendar until the user agrees | Open Upcoming with Gym suggested. Then press Add to calendar | Gym is not on the calendar at first. After the press it is there on the 5th of December for 500 |
| GES-26 | J9 | demo | Not a regular cost stops the suggestion for good | Press Not a regular cost on Gym, reload, then log Gym again next month | Gym is not suggested again |
