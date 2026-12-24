# Thai inputs

This is the only file here with Thai text, because it is the input being tested. The rest of the documentation is in English.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| THA-01 | C7 | unit | A Thai line gives name, amount, date, account and category | "กาแฟ 65 เมื่อวาน KBank", then the same with "กสิกร" | กาแฟ, 65, 21 Nov, Everyday, Drinks both times |
| THA-02 | C7 | unit | "N days ago" in Thai is not read as the amount | "ข้าวมันไก่ 50 3 วันก่อน เงินสด" | ข้าวมันไก่, 50, 19 Nov, Cash, Food |
| THA-03 | C7 | unit | Thai digits and the word for baht are read | "ชานม ๔๕ บาท" | ชานม, 45, today, Drinks |
| THA-04 | C7 | unit | Two days ago has its own Thai word | "ก๋วยเตี๋ยว 60 เมื่อวานซืน" | 20 Nov, Food |
| THA-05 | C7 | unit | A Thai weekday means the last one | "BTS 45 วันศุกร์" | 20 Nov, Transport |
| THA-06 | C7 | unit | A Thai short month is a date, not part of the name | "ค่าไฟ 580 20 ต.ค." | ค่าไฟ, 580, 20 Oct, Utilities |
| THA-07 | C7 | unit | "On the 5th" in Thai means the last 5th | "ค่าน้ำ 120 วันที่ 5" on 22 Nov, then on 3 Nov | 5 Nov, then 5 Oct. Utilities |
| THA-08 | C7 | unit | The Thai word for "got" means income | "ได้ 500 ของขวัญ" | ของขวัญ, 500, income |
| THA-09 | C7 | unit | A count in the name is not the amount | "น้ำเปล่า 2 ขวด 14" | น้ำเปล่า 2 ขวด, 14, Drinks |
| THA-10 | J6 | unit | The longer Thai word wins | "น้ำเปล่า", "น้ำหอม", "ชานมไข่มุก", "อาหารแมว" | Drinks, Personal care, Drinks, Pets |
| THA-11 | J6 | unit | A short Thai word inside another word does not match | "ชาม" (bowl) holds "ชา" (tea) | No guess |
| THA-12 | J6 | unit | Words about giving come before the rest | "ทำบุญค่าไฟวัด", then "ค่าไฟ" | Family and giving, then Utilities |
| THA-13 | J6 | unit | Other everyday Thai names get the right category | "ผ่อนบ้าน", "ให้ยาย", "ซื้อยา" | Rent, Family and giving, Health |
| THA-14 | J6 | unit | Money moving between accounts is not guessed | "โอนเงิน", "จ่ายบัตรเครดิต", "ถอนเงิน", "คืนเพื่อน" | No guess for any of them |
| THA-15 | C5 | unit | Search finds part of a Thai name | An entry named "ข้าวมันไก่". Search "มันไก่" | It is found |
| THA-16 | L3 | unit | Thai notes are the same in Excel | An entry with the note "กินกับเพื่อนที่ตลาดน้ำ". Export and read the file back | The note is the same, character by character |
| THA-17 | L3 | check | Thai text in the PDF wraps between words and keeps its marks | Export a report in Thai with a long category name, such as "ค่าใช้จ่ายสำหรับครอบครัวและการทำบุญ" | No tone mark or vowel is missing or misplaced. Lines break between words, with no hyphen, inside the box |
| THA-18 | P1 | unit | A Thai CSV is read in the common file codings | The same file saved as UTF-8, UTF-8 with a mark at the start, and Windows-874 | "กาแฟ" is read the same way in all three. The first column name has no stray character |
| THA-19 | P1 | unit | Thai column names and Thai months are matched | Columns วันที่, รายการ, หมวด, จำนวนเงิน and a date "22 พ.ย. 2026" | Date, Item name, Category, Amount, and 22 Nov 2026 |
| THA-20 | N2, K3 | unit | Thai pages show Thai month names and the Buddhist year | 22 Nov 2026 with the site in Thai | 22 พ.ย. 2569. The saved date is still 2026-11-22 |
