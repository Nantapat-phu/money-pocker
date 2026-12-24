import { addDays, addMonths, dayOfMonth, daysBetween, firstOfMonth, weekdayOf } from './dates'
import type { Day } from './types'

/** One of the user's months. `month` is the first day of the calendar month it is named after. */
export type Period = { start: Day; end: Day; month: Day; days: number }

// A month that starts after the 15th has most of its days in the next calendar month, so it takes that name.
const nameShift = (startDay: number) => (startDay > 15 ? 1 : 0)

function startingOn(start: Day, startDay: number): Period {
  const next = addMonths(start, 1)
  return { start, end: addDays(next, -1), month: addMonths(firstOfMonth(start), nameShift(startDay)), days: daysBetween(start, next) }
}

export function periodOf(day: Day, startDay = 1): Period {
  const start = addDays(firstOfMonth(day), startDay - 1)
  return startingOn(dayOfMonth(day) >= startDay ? start : addMonths(start, -1), startDay)
}
export const periodNamed = (month: Day, startDay = 1): Period =>
  startingOn(addDays(addMonths(month, -nameShift(startDay)), startDay - 1), startDay)
export const shiftPeriod = (period: Period, n: number): Period => {
  const shift = (day: Day) => addMonths(day, n)
  const start = shift(period.start)
  const next = addMonths(start, 1)
  return { start, end: addDays(next, -1), month: shift(period.month), days: daysBetween(start, next) }
}
export const isWithin = (day: Day, { start, end }: { start: Day; end: Day }) => day >= start && day <= end

/** The weeks of a month. The first and last are cut where the month starts and ends. */
export function weeksOf({ start, end }: Period, weekStart: 0 | 1): { start: Day; end: Day }[] {
  const weeks = []
  for (let from = start; from <= end; ) {
    const last = addDays(from, 6 - ((weekdayOf(from) - weekStart + 7) % 7))
    weeks.push({ start: from, end: last < end ? last : end })
    from = addDays(last, 1)
  }
  return weeks
}
