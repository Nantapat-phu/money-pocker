import type { Change } from '../changes'
import { msg, refuseIf } from '../errors'
import { limitIn, setLimit } from '../limits'
import { periodOf } from '../periods'
import type { Category, Day, Ledger, Satang } from '../types'
import { edit, find, GONE } from './find'
import { read } from './read'

const onlySpending = (ledger: Ledger, id: number) => refuseIf(find(ledger, 'categories', id).kind === 'income', msg('This is only for categories of spending.'))

/** The limit of a category from this month on, or of all spending when there is no category. Empty or 0 takes it away. */
export function setSpendingLimit(ledger: Ledger, input: { categoryId: number | null; amount: string; /** What it was on the screen. */ opened: Satang | null }, today: Day): Change[] {
  const form = read(input)
  const category = form.optionalId('categoryId')
  if (category !== null) onlySpending(ledger, category)
  const amount = String(input.amount ?? '').trim() ? form.amount('amount', { allowZero: true }) : 0
  const { month } = periodOf(today, ledger.profile.month_start_day)
  refuseIf(limitIn(ledger.spending_limits, category, month) !== (input.opened || null), GONE)
  return setLimit(ledger, category, amount, month)
}

export function setNecessity(ledger: Ledger, input: { opened: Category; necessity: string }): Change[] {
  onlySpending(ledger, input.opened?.id)
  return [edit('categories', input.opened, { necessity: read(input).oneOf('necessity', ['want', 'need']) })]
}
