import { entriesIn } from './ledger'
import { sum } from '../money'
import { isWithin, weeksOf, type Period } from '../periods'
import type { Category, Day, Ledger, Satang, Transaction } from '../types'

export const ENTRY_TYPES = ['all', 'want', 'need', 'income', 'transfer'] as const
export type EntryFilter = {
  type: (typeof ENTRY_TYPES)[number]
  search: string
  categoryId: number | null
  accountId: number | null
  /** The first day of a week. */
  week: Day | null
}
export const ALL_ENTRIES: EntryFilter = { type: 'all', search: '', categoryId: null, accountId: null, week: null }

type Shown = { name: (name: string) => string; entry: (entry: Transaction) => string }

/**
 * The entries of one month that match a filter, the newest first, and what they add up to by week and category.
 * The total is spending, or income or money moved when only those are shown. `shown` says what things are called on the screen.
 */
export function listEntries(ledger: Ledger, period: Period, filter: EntryFilter, today: Day, shown: Shown = { name: (name) => name, entry: (entry) => entry.name }) {
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const accounts = new Map(ledger.accounts.map((a) => [a.id, a]))
  const necessity = (entry: Transaction) => (entry.kind === 'expense' ? categories.get(entry.category_id!)?.necessity : null)

  const kind = filter.type === 'income' || filter.type === 'transfer' ? filter.type : 'expense'
  const amountOf = (entry: Transaction): Satang => (entry.kind === kind ? entry.amount : 0)
  const isType = (entry: Transaction) => filter.type === 'all' || entry.kind === filter.type || necessity(entry) === filter.type
  const words = filter.search.trim().toLowerCase()
  const isFound = (entry: Transaction) =>
    !words ||
    [entry.name, shown.entry(entry), entry.note ?? '', ...[categories.get(entry.category_id!), accounts.get(entry.account_id), accounts.get(entry.to_account_id!)].flatMap((row) => (row ? [row.name, shown.name(row.name)] : []))]
      .some((name) => name.toLowerCase().includes(words))
  const isOnAccount = (entry: Transaction) => filter.accountId === null || entry.account_id === filter.accountId || entry.to_account_id === filter.accountId

  const found = entriesIn(ledger.transactions, period)
    .filter((entry) => isType(entry) && isFound(entry) && isOnAccount(entry))
    .sort((a, b) => b.happened_on.localeCompare(a.happened_on) || b.id - a.id)
  const inCategory = filter.categoryId === null ? found : found.filter((entry) => entry.category_id === filter.categoryId)

  const weeks = weeksOf(period, ledger.profile.week_start_day)
    .filter((week) => week.start <= today)
    .map((week) => {
      const entries = entriesIn(inCategory, week)
      return { ...week, entries, total: sum(entries, amountOf), want: sum(entries, (e) => (necessity(e) === 'want' ? e.amount : 0)) }
    })
  const week = weeks.find((w) => w.start === filter.week)
  const entries = week ? week.entries : inCategory

  const totals = new Map<Category, Satang>()
  for (const entry of week ? found.filter((e) => isWithin(e.happened_on, week)) : found) {
    const category = entry.kind === kind && categories.get(entry.category_id!)
    if (category) totals.set(category, (totals.get(category) ?? 0) + entry.amount)
  }
  const chosen = categories.get(filter.categoryId!)
  if (chosen && !totals.has(chosen)) totals.set(chosen, 0)

  return {
    entries,
    total: sum(entries, amountOf),
    /** Only these add up to `total`. */
    kind,
    weeks,
    week,
    categories: [...totals].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total || a.category.id - b.category.id),
    isFiltered: filter.type !== 'all' || Boolean(words) || filter.categoryId !== null || filter.accountId !== null || Boolean(week),
  }
}
export type EntryList = ReturnType<typeof listEntries>
