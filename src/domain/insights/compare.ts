import { addDays, daysBetween } from '../dates'
import { entriesIn, spendingByCategory, totalOf } from '../ledger/ledger'
import { BAHT } from '../money'
import { shiftPeriod, type Period } from '../periods'
import type { Category, Day, Ledger, Satang } from '../types'

export type Comparison = {
  spent: Satang
  /** Spent on the same days of the month before. */
  before: Satang
  /** False while nothing was entered yet by those days. */
  hasBefore: boolean
  /** The category that takes the most more than before. */
  rise: { category: Category; amount: Satang } | null
  /** Days of the month so far. */
  days: number
  daysWithoutWants: number
}

/** The spending of a month next to the month before. A month in progress is compared with the same days. */
export function compareMonths({ transactions, categories }: Ledger, period: Period, today: Day): Comparison {
  const isOver = period.end < today
  const days = isOver ? period.days : daysBetween(period.start, today) + 1
  const last = shiftPeriod(period, -1)
  const sameDay = addDays(last.start, days - 1)
  const until = isOver || sameDay > last.end ? last.end : sameDay
  const [now, then] = [entriesIn(transactions, { start: period.start, end: isOver ? period.end : today }), entriesIn(transactions, { start: last.start, end: until })]
  const [byCategory, byCategoryThen] = [spendingByCategory(now), spendingByCategory(then)]
  const hasBefore = transactions.some((t) => t.happened_on <= until)
  const rises = categories.map((category) => ({ category, amount: (byCategory.get(category.id) ?? 0) - (byCategoryThen.get(category.id) ?? 0) }))
  const rise = rises.reduce<Comparison['rise']>((most, r) => (r.amount >= BAHT / 2 && r.amount > (most?.amount ?? 0) ? r : most), null)
  const wants = new Set(categories.filter((c) => c.necessity === 'want').map((c) => c.id))
  const wantDays = new Set(now.filter((t) => t.kind === 'expense' && wants.has(t.category_id!)).map((t) => t.happened_on))
  return { spent: totalOf(now, 'expense'), before: totalOf(then, 'expense'), hasBefore, rise: hasBefore ? rise : null, days, daysWithoutWants: days - wantDays.size }
}
