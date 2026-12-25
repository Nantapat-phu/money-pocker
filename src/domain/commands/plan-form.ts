import type { Change } from '../changes'
import { msg, refuseIf } from '../errors'
import { PLAN_NAME_LENGTH } from '../calendar/plans'
import type { Day, Ledger, Transaction } from '../types'
import { activeAccount, insert, spentOn } from './find'
import { pastDay, read } from './read'

export const ALREADY_PAID = msg('This is already paid.')
export const PAY_IN_ORDER = msg('Pay the one before it first.')

export type PlanInput = { name: string; accountId: number; categoryId: number }
/** What every plan has: a name, the account it is paid from, and a spending category. */
export function planIn(ledger: Ledger, input: PlanInput, kept?: { category_id: number }) {
  const form = read(input)
  const category = ledger.categories.find((c) => c.id === form.id('categoryId') && c.kind === 'expense' && (!c.is_hidden || c.id === kept?.category_id))
  refuseIf(!category, msg('Choose a category.'), {}, 'categoryId')
  return {
    name: form.text('name', PLAN_NAME_LENGTH, msg('Enter a name.')),
    account_id: activeAccount(ledger, form.id('accountId'), 'accountId').id,
    category_id: category!.id,
  }
}

export type PayInput = { id: number; dueOn: Day; day: Day; accountId: number }
/** Where and when the money left. */
export const paymentIn = (ledger: Ledger, input: PayInput, today: Day) => ({
  happened_on: pastDay(input, today),
  account_id: activeAccount(ledger, read(input).id('accountId'), 'accountId').id,
})
export const expense = (ledger: Ledger, entry: Partial<Transaction> & { happened_on: Day }): Change[] => [insert('transactions', { ...entry, kind: 'expense' }), ...spentOn(ledger, entry.happened_on)]
