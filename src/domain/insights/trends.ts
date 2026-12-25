import { median, sum } from '../money'
import { entriesIn, totalOf } from '../ledger/ledger'
import { daysBetween } from '../dates'
import { periodOf, shiftPeriod, type Period } from '../periods'
import { outlook } from './forecast'
import type { Category, Day, Ledger, Satang } from '../types'

export type Direction = 'up' | 'down' | 'steady'
const MONTHS = 6
const ENOUGH_MONTHS = 3
const SHOWN = 5
/** With this many entries the rest of the month is likely to go on like before. */
const HABIT = 4
/** A month that is this little apart from the one before is about the same. */
export const STEADY = 0.02

/** The usual change a month: the middle one of the changes between every two months, so one unusual month does not decide it. */
export const usualChange = (values: number[]) => median(values.flatMap((from, i) => values.slice(i + 1).map((to, n) => (to - from) / (n + 1))))

/** `steady` is the part of an amount that is too small to call a change. */
export const directionOf = (change: number, of: number, steady: number): Direction =>
  // amounts are satang, so a hair of a satang is only rounding
  Math.abs(change) < of * steady - 1e-6 || change === 0 ? 'steady' : change > 0 ? 'up' : 'down'

/** The months up to one of them, the oldest first. */
export const monthsUpTo = (period: Period, count = MONTHS) => Array.from({ length: count }, (_, i) => shiftPeriod(period, i - count + 1))

export type CategoryTrend = { category: Category; /** A month, in satang with fractions. */ change: number; direction: Direction }

/** The biggest changes, still from more to less. */
export const biggest = (trends: CategoryTrend[]) => {
  const least = trends.map((t) => Math.abs(t.change)).sort((a, b) => b - a)[SHOWN - 1] ?? 0
  return trends.filter((t) => Math.abs(t.change) >= least).slice(0, SHOWN)
}

/** How every category changes over six months, from more to less. The current month counts as if it went on to its end. */
export function categoryTrends({ transactions, categories, profile }: Ledger, today: Day): CategoryTrend[] {
  const thisMonth = periodOf(today, profile.month_start_day)
  const daysGone = daysBetween(thisMonth.start, today) + 1
  const months = monthsUpTo(thisMonth).map((period) => entriesIn(transactions, period).filter((t) => t.kind === 'expense'))

  const trends = categories.flatMap((category): CategoryTrend[] => {
    const byMonth = months.map((entries) => entries.filter((t) => t.category_id === category.id))
    // payments with a due date come once, so they do not go on like the rest
    const chosen = byMonth.at(-1)!.filter((t) => t.due_on === null)
    const isHabit = chosen.length >= HABIT
    // a month that has only begun would look like a fall
    const isTooEarly = byMonth.at(-1)!.length ? !isHabit && daysGone * 2 < thisMonth.days : daysGone < thisMonth.days
    if (isTooEarly) byMonth.pop()
    if (byMonth.filter((entries) => entries.length).length < ENOUGH_MONTHS) return []
    const totals = byMonth.map((entries, i) => {
      const total = sum(entries, (t) => t.amount)
      return i === MONTHS - 1 && isHabit ? total + (sum(chosen, (t) => t.amount) / daysGone) * (thisMonth.days - daysGone) : total
    })
    const values = totals.slice(totals.findIndex((total) => total > 0))
    const change = usualChange(values)
    return [{ category, change, direction: directionOf(change, median(values), 0.04) }]
  })
  return trends.sort((a, b) => b.change - a.change)
}

export type MonthSpending = {
  period: Period
  spent: Satang
  /** The whole month, in satang with fractions. More than `spent` only while the month goes on. */
  expected: number
  /** Next to the month before. */
  direction: Direction
}

/** The spending of six months, the oldest first. */
export function monthlySpending(ledger: Ledger, today: Day): MonthSpending[] {
  const thisMonth = periodOf(today, ledger.profile.month_start_day)
  const { income, saving } = outlook(ledger, today)
  const months = monthsUpTo(thisMonth).map((period) => {
    const spent = totalOf(entriesIn(ledger.transactions, period), 'expense')
    return { period, spent, expected: period.start === thisMonth.start ? Math.max(spent, income - saving) : spent }
  })
  const first = months.findIndex((m) => m.spent > 0)
  // the first month did not rise from nothing
  return months.map((month, i) => {
    const before = months[i - 1]
    return { ...month, direction: before && i > first && first >= 0 ? directionOf(month.expected - before.expected, before.expected, STEADY) : 'steady' }
  })
}

/** How the spending changes from month to month, or null while there are too few months. */
export function spendingTrend(months: MonthSpending[], today: Day) {
  const { period, spent } = months.at(-1)!
  // a month that has only begun would look like a fall
  const isTooEarly = !spent || (daysBetween(period.start, today) + 1) * 2 < period.days
  const known = isTooEarly ? months.slice(0, -1) : months
  const values = known.slice(known.findIndex((m) => m.spent > 0)).map((m) => m.expected)
  if (known.filter((m) => m.spent > 0).length < ENOUGH_MONTHS) return null
  const change = usualChange(values)
  return { change, direction: directionOf(change, median(values), 0.01) }
}
