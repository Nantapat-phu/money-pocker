import { cutPlan } from '../insights/cut-plan'
import { addDays } from '../dates'
import { outlook, type Outlook } from '../insights/forecast'
import { entriesIn, spendingByCategory, totalOf } from '../ledger/ledger'
import { startOfWeek } from '../calendar/month-calendar'
import { periodOf, shiftPeriod, type Period } from '../periods'
import type { Category, Day, Ledger, Profile, Satang, Transaction } from '../types'

export type Every = Profile['summary_every']
type Range = { start: Day; end: Day }
export type Summary = {
  every: Every
  range: Range
  period: Period
  entries: Transaction[]
  expenses: Transaction[]
  income: Satang
  spent: Satang
  /** What was spent in the days before, as many or a month. null when nothing was entered by then. */
  before: Satang | null
  /** The three categories that took the most. */
  most: { category: Category; spent: Satang }[]
  now: Outlook
  goal: Satang
  /** What is missing to reach the goal. */
  missing: number
}

/** The days a summary is about, when it goes out at the end of `day`. */
function rangesOf(every: Every, day: Day, profile: Profile): [now: Range, before: Range] {
  if (every === 'daily') return [{ start: day, end: day }, { start: addDays(day, -1), end: addDays(day, -1) }]
  if (every === 'weekly') {
    const start = startOfWeek(day, profile.week_start_day)
    return [{ start, end: addDays(start, 6) }, { start: addDays(start, -7), end: addDays(start, -1) }]
  }
  const period = periodOf(day, profile.month_start_day)
  return [period, shiftPeriod(period, -1)]
}
/** Whether a week or month ends with this day. Every day is the end of a day. */
export const endsWith = (every: Every, day: Day, profile: Profile) => rangesOf(every, day, profile)[0].end === day

export function summaryOf(ledger: Ledger, every: Every, day: Day): Summary {
  const [range, last] = rangesOf(every, day, ledger.profile)
  const entries = entriesIn(ledger.transactions, range)
  const now = outlook(ledger, day)
  return {
    every, range, entries, now,
    period: now.period,
    expenses: entries.filter((t) => t.kind === 'expense'),
    income: totalOf(entries, 'income'),
    spent: totalOf(entries, 'expense'),
    before: ledger.transactions.some((t) => t.happened_on <= last.end) ? totalOf(entriesIn(ledger.transactions, last), 'expense') : null,
    most: [...spendingByCategory(entries)].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, spent]) => ({ category: ledger.categories.find((c) => c.id === id)!, spent })),
    goal: ledger.profile.saving_goal,
    missing: cutPlan(ledger, now).missing,
  } // prettier-ignore
}
