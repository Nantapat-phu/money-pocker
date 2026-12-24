import type { Change } from './changes'
import { insert } from './commands/find'
import type { Day, Ledger, Satang, SpendingLimit } from './types'

const newestIn = (limits: SpendingLimit[], category: number | null, month: Day) =>
  limits.filter((l) => l.category_id === category && l.from_month <= month).reduce<SpendingLimit | null>((a, b) => (a && a.from_month > b.from_month ? a : b), null)

/** The limit of a category in one month, or null when it has none. No category means the limit for all spending. */
export const limitIn = (limits: SpendingLimit[], category: number | null, month: Day): Satang | null => newestIn(limits, category, month)?.amount || null

/** Changes a limit from one month on. Earlier months keep theirs. */
export function setLimit({ spending_limits }: Pick<Ledger, 'spending_limits'>, category: number | null, amount: Satang | null, month: Day): Change[] {
  const now = newestIn(spending_limits, category, month)
  if ((now?.amount || null) === (amount || null)) return []
  const set = { amount: amount ?? 0 }
  return now?.from_month === month
    ? [{ op: 'update', table: 'spending_limits', match: { id: now.id }, set, count: 1 }]
    : [insert('spending_limits', { category_id: category, from_month: month, ...set })]
}
