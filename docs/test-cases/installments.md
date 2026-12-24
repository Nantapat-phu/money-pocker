# Installments

The sample has a Laptop of 10 payments of 1,500, due on the 5th, with 4 paid.

[How to read these tables](README.md)

| ID | Covers | Level | What it proves | Given and when | Then |
|---|---|---|---|---|---|
| INS-01 | G1 | demo | A new installment shows its total and what is left | Add Laptop, 1,500 a payment, 10 payments, day 5, 4 already paid | Total 15,000. 6 payments and 9,000 left. Next one on 5 Dec |
| INS-02 | G1 | unit | Numbers outside the rules are refused | Try 0 and 61 payments, an amount of 0, day 32, and 10 already paid out of 10 | All five are refused |
| INS-03 | G2 | demo | Paying once lowers what is left and adds one expense | Press Pay on 5 Dec | 5 payments and 7,500 left. One expense of 1,500 in Installments on 5 Dec |
| INS-04 | G2 | db | Paying twice records one payment | Send the same payment twice at the same moment, as from two open tabs | One expense. 5 payments left |
| INS-05 | G2 | unit | The oldest unpaid payment is settled first | The payments due 5 Nov and 5 Dec are both unpaid. Pay one on 6 Dec | The one due 5 Nov is settled. 5 Dec is still due |
| INS-06 | G2 | unit | A payment counts in the month it is paid | The payment due 5 Dec is paid on 28 Nov | 1,500 is in November's spending. December shows it as already paid |
| INS-07 | G2, H1 | unit | After the last payment it is finished | 9 of 10 are paid. Pay one more | 0 left and marked as finished. Nothing more on the calendar |
| INS-08 | G2 | unit | Nobody can pay more payments than there are | 10 of 10 are paid. Send one more payment to the server | Refused |
| INS-09 | G2, C1 | demo | A payment can be undone | Pay on 5 Dec, then undo it | The expense is gone and 6 payments are left again |
| INS-10 | G1 | demo | Deleting an installment keeps the money already spent | Delete Laptop and confirm | It is gone from Upcoming. November's 1,500 is still in spending |
