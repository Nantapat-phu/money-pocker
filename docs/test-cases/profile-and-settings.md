# Profile and settings


[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| SET-01 | N1 | demo | The name can be changed | Change Pocker to Pim and save. Then try "" and 61 characters | Pim is in the greeting and the profile menu. The other two are refused |
| SET-02 | N1, E3 | demo | A new saving goal is used everywhere | Change the goal from 1,000 to 800 | Overview says 838 of 800 and Pocker is rich. Goals says nothing needs cutting |
| SET-03 | N1 | unit | The saving goal cannot be negative or text | Try -1, "abc" and 0 | Only 0 is accepted |
| SET-04 | N1 | demo | A photo can be added, changed and removed | Add a JPG, change it to a PNG, then to a WebP, then remove it | The menu shows each new photo at once. After removing it, the first letter of the name is shown |
| SET-05 | N1 | unit | A photo is checked by what is inside it, and by size | Try a 5.0 MB JPG, a 5.1 MB JPG, a GIF, an SVG and a text file renamed to .jpg | Only the first is accepted. The others say why |
| SET-06 | N1 | live | A photo is stored small and only its owner can change it | Upload a 4000 x 3000 photo with a location inside it. Then user B tries to replace and read it | It is stored at 320 px at most, without the location. B is refused |
| SET-07 | N2, K3 | demo | Changing the language changes every page | Choose Thai in Settings and open every page | Menus, buttons, messages, month names and chart labels are all in Thai |
| SET-08 | N2 | demo | What the user typed is never translated | Entry "Iced tea" and category "Books", with the site in Thai | They still say Iced tea and Books |
| SET-09 | N2, N6 | live | Language and size are remembered on another device | Choose Thai and Large on a computer. Sign in on a phone | The phone opens in Thai and Large |
| SET-10 | N2 | demo | The language switch is in Settings only | Look on Sign in, in the profile menu and on every page | It is found on Settings and nowhere else |
| SET-11 | N3 | demo | Each kind of mail has its own switch, and times can be typed | Turn on Loans and the money summary, type 07:05 for it, then reload. Then type 25:00. Type 2045 and pick hour 21 from the clock | All are off at first. Then these two are on, the rest are off, and the time is 07:05. 25:00 is refused. 2045 becomes 21:45 |
| SET-12 | N5 | demo | Several paydays can be set and show on the calendar | Paydays are 1 and 20. Add 15, remove 1, then add 15 again | Upcoming shows 15 and 20 Dec. 15 is there once only |
| SET-13 | N5 | unit | A payday is a day from 1 to 31 | Try 0, 1, 31 and 32 | Only 1 and 31 are accepted |
| SET-14 | N6 | demo | Size applies to every page and is remembered | Small is the first choice. Choose Large, open every page, then reload | Text is larger on every page and stays so. Nothing spills out of its box |
| SET-15 | N1 | unit | The month can start on days 1 to 28 only | Try 1, 28 and 29 | 1 and 28 are accepted. 29 is refused, because February may not have it |
| SET-16 | N3 | demo | A setting that failed to save goes back | Turn the network off and switch a mail setting. Turn it on again and press Save changes | The switch returns to where it was, with a message. Nothing says Saved |
| SET-17 | N3 | demo | Mail language and summary frequency can be chosen | Turn on the money summary, choose Thai mail and a weekly summary, save and reload. Then turn the money summary off | Both choices stay, the website's language does not change, the card keeps its size, and the frequency buttons are disabled while the summary is off |
| SET-18 | N1 | db | Nobody can fill the storage with photos | Put 6 photos straight into the own folder, and one in a folder inside it | The sixth and the one in the inner folder are refused. After one is deleted there is room again |
| SET-19 | N1 | unit | Files that stayed behind are cleared away before the next photo | Change the photo with a forgotten file in the folder and lose the answer of the save. Then change it again | The forgotten file is deleted. The new one is not, because it can be in use. After the second change the old photo is deleted |
| SET-20 | N4, N6 | demo | Settings explains itself only where that helps | Open Settings, and point at the icon beside Wants | No line under a title that says the title again. The icon says what a want is. Every category keeps its number of entries, its limit if it has one, and what it is for |
