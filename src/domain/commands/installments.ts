import type { Change } from '../changes'
import { firstOfMonth } from '../dates'
import { msg, refuseIf } from '../errors'
import { MOST_PAYMENTS } from '../calendar/plans'
import { monthsBetween, nextInstallment, nextOn, paymentsMade } from '../calendar/schedule'
import type { Day, Installment, Ledger, Satang } from '../types'
import { edit, find, GONE, insert, remove } from './find'
import { ALREADY_PAID, expense, PAY_IN_ORDER, paymentIn, planIn, type PayInput, type PlanInput } from './plan-form'
import { read } from './read'

/** `paid` counts every payment made so far. */
export type InstallmentInput = PlanInput & { amount: string; count: string; paid: string; dueDay: string }

function installmentIn(ledger: Ledger, input: InstallmentInput, kept?: Installment, paidNow?: number) {
  const form = read(input)
  const payment_count = form.whole('count', 1, MOST_PAYMENTS)
  const paid = paidNow ?? form.whole('paid', 0, MOST_PAYMENTS)
  // one that is finished can still get another name
  const isFinished = kept !== undefined && paid === payment_count && paymentsMade(kept, ledger) === kept.payment_count
  refuseIf(paid >= payment_count && !isFinished, msg('Already paid has to be less than the number of payments.'), {}, 'paid')
  return { values: { ...planIn(ledger, input, kept), payment_amount: form.amount('amount'), payment_count, due_day: form.whole('dueDay', 1, 31) }, paid }
}

export function addInstallment(ledger: Ledger, input: InstallmentInput, today: Day): Change[] {
  const { values, paid } = installmentIn(ledger, input)
  return [insert('installments', { ...values, paid_before: paid, first_month: firstOfMonth(nextOn(values.due_day, today)) })]
}
/** `openedPaid` is how many were paid when the form was opened. */
export function editInstallment(ledger: Ledger, input: InstallmentInput & { opened: Installment; openedPaid: number }): Change[] {
  const plan = find(ledger, 'installments', input.opened?.id)
  // a payment made while the form was open stays, unless the user typed another number over it
  const now = paymentsMade(plan, ledger)
  const isUntouched = Number(input.paid) === input.openedPaid
  refuseIf(!isUntouched && now !== input.openedPaid, GONE)
  const { values, paid } = installmentIn(ledger, input, plan, isUntouched ? now : undefined)
  const months = ledger.transactions.filter((t) => t.installment_id === plan.id).map((t) => firstOfMonth(t.due_on!))
  refuseIf(paid < months.length, msg('{count} of them were paid here, so it cannot be less than that.'), { count: months.length }, 'paid')
  const paid_before = paid - months.length
  // a payment that was taken back leaves a gap, and the ones after it still have their place
  const last = months.toSorted().at(-1)
  const needed = paid_before + (last ? monthsBetween(plan.first_month, last).length : 0)
  refuseIf(values.payment_count < needed, msg('A later payment is made already. Use {count} or more.'), { count: needed }, 'count')
  return [edit('installments', input.opened, { ...values, paid_before })]
}
/** What was paid stays spending. */
export const removeInstallment = (ledger: Ledger, input: { id: number }): Change[] => [remove('installments', find(ledger, 'installments', input.id).id)]

/** `amount` is what the user saw. */
export function payInstallment(ledger: Ledger, input: PayInput & { amount: Satang }, today: Day): Change[] {
  const plan = find(ledger, 'installments', input.id)
  const next = nextInstallment(plan, ledger)
  refuseIf(!next, msg('All of it is paid.'))
  refuseIf(input.dueOn < next!.day, ALREADY_PAID)
  refuseIf(input.dueOn > next!.day, PAY_IN_ORDER)
  refuseIf(input.amount !== plan.payment_amount, GONE)
  return expense(ledger, { ...paymentIn(ledger, input, today), name: plan.name, amount: plan.payment_amount, category_id: plan.category_id, installment_id: plan.id, due_on: next!.day })
}
