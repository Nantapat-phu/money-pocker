import type { Change } from './changes'
import { insert, remove } from './commands/find'
import type { Day, Ledger, Satang, SpendingLimit } from './types'

const newestIn = (limits: SpendingLimit[], category: number | null, month: Day) =>
  limits.filter((l) => l.category_id === category && l.from_month <= month).reduce<SpendingLimit | null>((a, b) => (a && a.from_month > b.from_month ? a : b), null)

/** The limit of a category in one month, or null when it has none. No category means the limit for all spending. */
export const limitIn = (limits: SpendingLimit[], category: number | null, month: Day): Satang | null => newestIn(limits, category, month)?.amount || null

/** Changes a limit from one month on. Earlier months keep theirs, and a limit that was set for later goes. */
export function setLimit({ spending_limits }: Pick<Ledger, 'spending_limits'>, category: number | null, amount: Satang | null, month: Day): Change[] {
  const now = newestIn(spending_limits, category, month)
  const set = { amount: amount ?? 0 }
  // months change their name when the day they start on does, so there can be a limit for a later one
  const later = spending_limits.filter((l) => l.category_id === category && l.from_month > month).map((l) => remove('spending_limits', l.id))
  if ((now?.amount || null) === (amount || null)) return later
  return now?.from_month === month
    ? [...later, { op: 'update', table: 'spending_limits', match: { id: now.id }, set, count: 1 }]
    : [...later, insert('spending_limits', { category_id: category, from_month: month, ...set })]
}
