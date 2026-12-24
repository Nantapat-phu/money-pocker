import { describe, expect, test } from 'vitest'
import { addDays, addMonths, dayIn, isDay } from '@/domain/dates'
import { periodNamed, periodOf, shiftPeriod, weeksOf } from '@/domain/periods'

test('LED-19 a month can start on another day', () => {
  expect(periodOf('2026-11-24', 25)).toEqual({ start: '2026-10-25', end: '2026-11-24', month: '2026-11-01', days: 31 })
  expect(periodOf('2026-11-25', 25)).toEqual({ start: '2026-11-25', end: '2026-12-24', month: '2026-12-01', days: 30 })
})
test('LED-21 every month has exactly one name', () => {
  expect(periodOf('2026-02-15', 15).month).toBe('2026-02-01')
  expect(['2026-02-16', '2026-03-16', '2026-04-16'].map((day) => periodOf(day, 16).month)).toEqual(['2026-03-01', '2026-04-01', '2026-05-01'])
  for (let startDay = 1; startDay <= 28; startDay++) {
    let period = periodOf('2026-01-01', startDay)
    for (let i = 0; i < 24; i++) {
      const next = periodOf(addDays(period.end, 1), startDay)
      expect(next.month).toBe(addMonths(period.month, 1))
      expect(shiftPeriod(period, 1)).toEqual(next)
      expect(periodNamed(next.month, startDay)).toEqual(next)
      period = next
    }
  }
})
test('OVW-11 the month before January is December of the year before', () => {
  expect(shiftPeriod(periodOf('2027-01-10'), -1).month).toBe('2026-12-01')
})
test('CAL-07 day 31 moves to the last day of a shorter month and comes back', () => {
  expect(['2026-11-01', '2026-12-01', '2027-02-01', '2028-02-01'].map((month) => dayIn(month, 31))).toEqual(['2026-11-30', '2026-12-31', '2027-02-28', '2028-02-29'])
})

describe('weeks of a month', () => {
  const ranges = (weekStart: 0 | 1) => weeksOf(periodOf('2026-11-22'), weekStart).map((w) => [w.start, w.end].map((d) => Number(d.slice(8))))
  test('start on Monday', () => expect(ranges(1)).toEqual([[1, 1], [2, 8], [9, 15], [16, 22], [23, 29], [30, 30]]))
  test('start on Sunday', () => expect(ranges(0)).toEqual([[1, 7], [8, 14], [15, 21], [22, 28], [29, 30]]))
})
test('a day that does not exist is not a day', () => {
  expect(['2026-02-31', '2026-2-3', 'x', null, '2026-02-28'].map(isDay)).toEqual([false, false, false, false, true])
})
