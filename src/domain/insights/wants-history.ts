import { addDays, dayIn, daysBetween } from '../dates'
import { wantHabits } from '../ledger/ledger'
import { periodOf, shiftPeriod } from '../periods'
import { monthsBetween } from '../calendar/schedule'
import type { Day, Ledger, Satang } from '../types'

/** With fewer days of entries the daily average is all there is. The model has the same number, in ml/forecast.py. */
export const ENOUGH_DAYS = 60
/** What somebody bought longer ago says little about today. */
const LONG_AGO = 730

/** All that the model gets to know: no names, no accounts and no single entry. */
export type WantsHistory = {
  /** The day of the first number in `totals`, which has one for every day until yesterday. */
  first: Day
  totals: Satang[]
  /** The first day of each month, and of the one after this month. */
  months: Day[]
  paydays: Day[]
}

/** What the model learns from, or null when there are too few days. */
export function wantsHistory({ transactions, categories, paydays, profile }: Ledger, today: Day): WantsHistory | null {
  const opened = transactions.reduce((min, t) => (t.happened_on < min ? t.happened_on : min), today)
  const days = Math.min(daysBetween(opened, today), LONG_AGO)
  if (days < ENOUGH_DAYS) return null

  const first = addDays(today, -days)
  const totals = Array<Satang>(days).fill(0)
  for (const { happened_on, amount } of wantHabits(transactions, categories)) {
    const i = daysBetween(first, happened_on)
    if (i >= 0 && i < days) totals[i]! += amount
  }

  const { end } = periodOf(today, profile.month_start_day)
  const months: Day[] = []
  for (let period = periodOf(first, profile.month_start_day); ; period = shiftPeriod(period, 1)) {
    months.push(period.start)
    if (period.start > end) break
  }
  const start = months[0]!
  const allPaydays = monthsBetween(start, end).flatMap((month) => paydays.map(({ day }) => dayIn(month, day)))
  return { first, totals, months, paydays: allPaydays.filter((day) => day >= start && day <= end).sort() }
}
