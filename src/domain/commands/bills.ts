import type { Change } from '../changes'
import { addDays, firstOfMonth, todayInThailand } from '../dates'
import { refuseIf } from '../errors'
import { nameKey } from '../calendar/repeats'
import { firstBillDay, nextBillDay } from '../calendar/schedule'
import type { Bill, Day, Ledger } from '../types'
import { edit, find, insert, remove } from './find'
import { ALREADY_PAID, expense, PAY_IN_ORDER, paymentIn, planIn, type PayInput, type PlanInput } from './plan-form'
import { read } from './read'

export type BillInput = PlanInput & { amount: string; dueDay: number | string }
const startOn = (day: Day) => ({ created_at: `${day}T12:00:00+07:00` })
const billIn = (ledger: Ledger, input: BillInput, kept?: { category_id: number }) => ({ ...planIn(ledger, input, kept), amount: read(input).amount('amount'), due_day: read(input).whole('dueDay', 1, 31) })

/** A cost that comes every month. It starts after its last entry, so that payment is not due again, and can keep the category of it. */
export function addBill(ledger: Ledger, input: BillInput & { lastEntry?: number }, today: Day): Change[] {
  const entryId = read(input).optionalId('lastEntry')
  const last = entryId === null ? null : find(ledger, 'transactions', entryId)
  const kept = last?.category_id ? { category_id: last.category_id } : undefined
  return [insert('bills', { ...billIn(ledger, input, kept), ...startOn(last && last.happened_on >= today ? addDays(last.happened_on, 1) : today) })]
}
export const editBill = (ledger: Ledger, input: BillInput & { opened: Bill }, today: Day): Change[] => {
  const bill = find(ledger, 'bills', input.opened?.id)
  const values = billIn(ledger, input, input.opened)
  // another day does not move it to a month before the first one it was due in, and not past a first one that has come
  const first = firstBillDay(bill)
  const firstMonth = firstOfMonth(first)
  const keepsMonth = values.due_day !== bill.due_day && (firstMonth > todayInThailand(new Date(bill.created_at)) || first <= today)
  return [edit('bills', input.opened, { ...values, ...(keepsMonth && startOn(firstMonth)) })]
}
/** Takes it off the calendar. What was paid stays spending. */
export const removeBill = (ledger: Ledger, input: { id: number }): Change[] => [remove('bills', find(ledger, 'bills', input.id).id)]

/** What a bill costs can be different every month. */
export function payBill(ledger: Ledger, input: PayInput & { amount: string }, today: Day): Change[] {
  const bill = find(ledger, 'bills', input.id)
  const next = nextBillDay(bill, ledger)
  refuseIf(input.dueOn < next, ALREADY_PAID)
  refuseIf(input.dueOn > next, PAY_IN_ORDER)
  return expense(ledger, { ...paymentIn(ledger, input, today), name: bill.name, amount: read(input).amount('amount'), category_id: bill.category_id, bill_id: bill.id, due_on: next })
}

const keyIn = (input: { name: string }) => nameKey(read(input).text('name', 120))
/** Not a regular cost: it is not suggested again. */
export function dismissSuggestion(ledger: Ledger, input: { name: string }): Change[] {
  const name_key = keyIn(input)
  return ledger.dismissed_suggestions.some((d) => d.name_key === name_key) ? [] : [{ op: 'insert', table: 'dismissed_suggestions', rows: [{ name_key }] }]
}
export const restoreSuggestion = (_: Ledger, input: { name: string }): Change[] => [{ op: 'delete', table: 'dismissed_suggestions', match: { name_key: keyIn(input) } }]
