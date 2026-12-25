import { addDays, eachDay, weekdayOf } from '../dates'
import type { Period } from '../periods'
import type { Day, Satang, Transaction } from '../types'

export const startOfWeek = (day: Day, weekStart: 0 | 1): Day => addDays(day, -((weekdayOf(day) - weekStart + 7) % 7))

/** The days to show for a month in whole weeks, with some of the months around it. */
export const calendarWeeks = ({ start, end }: Period, weekStart: 0 | 1): Day[] => eachDay(startOfWeek(start, weekStart), addDays(startOfWeek(end, weekStart), 6))

export type DayTotal = { income: Satang; spending: Satang }

/** Income and spending of every day that has some. Loans, transfers and adjustments are neither. */
export function dayTotals(transactions: Transaction[]): Map<Day, DayTotal> {
  const totals = new Map<Day, DayTotal>()
  for (const { kind, happened_on, amount } of transactions) {
    if (kind !== 'income' && kind !== 'expense') continue
    const day = totals.get(happened_on) ?? { income: 0, spending: 0 }
    day[kind === 'income' ? 'income' : 'spending'] += amount
    totals.set(happened_on, day)
  }
  return totals
}
