import type { Change } from '../changes'
import { insert, remove } from '../commands/find'
import { entriesIn, spendingByCategory } from '../ledger/ledger'
import { sum } from '../money'
import type { Period } from '../periods'
import type { Category, Day, Ledger, Satang, SpendingLimit } from '../types'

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

export type LimitState = 'none' | 'ok' | 'near' | 'over'
export type LimitUse = { spent: Satang; limit: Satang | null; state: LimitState }

/** Near from 80% on, over above 100%. */
export const limitState = (spent: Satang, limit: Satang | null): LimitState => (!limit ? 'none' : spent > limit ? 'over' : spent * 100 >= limit * 80 ? 'near' : 'ok')

const usedOf = (spending_limits: SpendingLimit[], category: number | null, { month }: Period, spent: Satang): LimitUse => {
  const limit = limitIn(spending_limits, category, month)
  return { spent, limit, state: limitState(spent, limit) }
}
/** What was spent of one limit. No category means all spending. */
export function spendingUse(ledger: Ledger, period: Period, category: number | null): LimitUse {
  const spent = spendingByCategory(entriesIn(ledger.transactions, period))
  return usedOf(ledger.spending_limits, category, period, category === null ? sum(spent.values(), (s) => s) : (spent.get(category) ?? 0))
}
/** Every category of spending, the wants first. A hidden one is only here while it has spending. */
export function limitsIn({ transactions, categories, spending_limits }: Ledger, period: Period): (LimitUse & { category: Category; /** The whole limit went to payments with a due date, such as the rent. */ isPaid: boolean })[] {
  const entries = entriesIn(transactions, period)
  const spent = spendingByCategory(entries)
  const planned = spendingByCategory(entries.filter((t) => t.due_on !== null))
  return categories
    .filter((c) => c.kind === 'expense' && (!c.is_hidden || spent.has(c.id)))
    .map((category) => {
      const use = usedOf(spending_limits, category.id, period, spent.get(category.id) ?? 0)
      return { category, ...use, isPaid: use.spent === use.limit && planned.get(category.id) === use.limit }
    })
    .sort((a, b) => Number(b.category.necessity === 'want') - Number(a.category.necessity === 'want'))
}
