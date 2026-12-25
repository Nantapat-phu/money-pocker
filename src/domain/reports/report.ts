import { msg } from '../errors'
import { entriesIn, spendingByCategory, totalOf, wantsAndNeeds } from '../ledger/ledger'
import { limitIn, limitState, type LimitUse } from '../insights/limits'
import { sum } from '../money'
import { periodOf, shiftPeriod, type Period } from '../periods'
import type { Category, Day, Ledger, Satang } from '../types'

export type Range = { start: Day; end: Day }

/** From the first entry until today. */
export const everyDay = ({ transactions }: Pick<Ledger, 'transactions'>, today: Day): Range => ({ start: transactions.reduce((first, { happened_on }) => (happened_on < first ? happened_on : first), today), end: today })

/** Why there is nothing to make a file of, or null. */
export function rangeProblem({ transactions }: Pick<Ledger, 'transactions'>, range: Range): string | null {
  if (range.end < range.start) return msg('The last day is before the first.')
  return entriesIn(transactions, range).length ? null : msg('There are no entries in these days.')
}

export type Report = {
  range: Range
  /** The month of these days, or null when they are in more than one. */
  period: Period | null
  /** How many months the limits and the goal are for. */
  months: number
  income: Satang
  spent: Satang
  want: Satang
  need: Satang
  goal: Satang
  /** The limit for all spending. */
  limit: Satang | null
  /** Every category with spending or a limit, the most spent first. */
  categories: (LimitUse & { category: Category })[]
}

/** What Overview says of some days, for one page of paper. */
export function reportOf(ledger: Ledger, range: Range): Report {
  const startDay = ledger.profile.month_start_day
  const periods: Period[] = []
  for (let period = periodOf(range.start, startDay); period.start <= range.end; period = shiftPeriod(period, 1)) periods.push(period)
  const limitOf = (category: number | null) => {
    const limits = periods.map(({ month }) => limitIn(ledger.spending_limits, category, month))
    return limits.includes(null) ? null : sum(limits, (limit) => limit!)
  }
  const entries = entriesIn(ledger.transactions, range)
  const spending = spendingByCategory(entries)
  return {
    range,
    period: periods.length === 1 ? periods[0]! : null,
    months: periods.length,
    income: totalOf(entries, 'income'),
    spent: totalOf(entries, 'expense'),
    ...wantsAndNeeds(entries, ledger.categories),
    goal: ledger.profile.saving_goal * periods.length,
    limit: limitOf(null),
    categories: ledger.categories
      .filter((c) => c.kind === 'expense')
      .map((category) => {
        const spent = spending.get(category.id) ?? 0
        const limit = category.is_hidden && !spent ? null : limitOf(category.id)
        return { category, spent, limit, state: limitState(spent, limit) }
      })
      .filter(({ spent, limit }) => spent || limit)
      .sort((a, b) => b.spent - a.spent),
  }
}
