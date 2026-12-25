import { describe, expect, test } from 'vitest'
import { limitsIn } from '@/domain/insights/limits'
import { entriesIn, totalOf } from '@/domain/ledger/ledger'
import { periodNamed } from '@/domain/periods'
import { rangeProblem, reportOf } from '@/domain/reports/report'
import { B, CATEGORY, november } from '../../support/november'

const nov = november()
const NOVEMBER = { start: '2026-11-01', end: '2026-11-22' }

describe('the report', () => {
  test('RPT-08 it has the totals, the categories and the limits', () => {
    const report = reportOf(nov, NOVEMBER)
    expect(report).toMatchObject({ income: 12_500 * B, spent: 9499 * B, months: 1, period: { month: '2026-11-01' } })
    expect(report.categories).toHaveLength(12)
    expect(report.categories.find((c) => c.category.name === 'Shopping')).toMatchObject({ spent: 690 * B, limit: 500 * B, state: 'over' })
    // the most money first
    const spent = report.categories.map((c) => c.spent)
    expect(spent).toEqual(spent.toSorted((a, b) => b - a))
  })
  test('RPT-10 it says the same as Overview', () => {
    const period = periodNamed('2026-11-01', 1)
    const report = reportOf(nov, period)
    const entries = entriesIn(nov.transactions, period)
    expect([report.income, report.spent]).toEqual([totalOf(entries, 'income'), totalOf(entries, 'expense')])
    for (const { category, spent, limit } of limitsIn(nov, period)) if (spent || limit) expect(report.categories.find((c) => c.category.id === category.id)).toMatchObject({ spent, limit })
    expect(report.want + report.need).toBe(report.spent)
  })
  test('limits of more than one month are added up, and one month without makes it none', () => {
    const limits = [{ id: 1, category_id: CATEGORY.Food!, from_month: '2026-10-01', amount: 3000 * B }, { id: 2, category_id: CATEGORY.Food!, from_month: '2026-11-01', amount: 3300 * B }, { id: 3, category_id: CATEGORY.Drinks!, from_month: '2026-11-01', amount: 500 * B }]
    const report = reportOf({ ...nov, spending_limits: limits }, { start: '2026-10-15', end: '2026-11-22' })
    expect(report).toMatchObject({ months: 2, period: null })
    expect(report.categories.find((c) => c.category.name === 'Food')!.limit).toBe(6300 * B)
    expect(report.categories.find((c) => c.category.name === 'Drinks')).toMatchObject({ limit: null, state: 'none' })
  })
  test('a month that starts on another day is still one month', () => {
    const ledger = { ...nov, profile: { ...nov.profile, month_start_day: 25 } }
    expect(reportOf(ledger, { start: '2026-10-25', end: '2026-11-22' })).toMatchObject({ months: 1, period: { month: '2026-11-01' } })
  })
})
describe('the range', () => {
  test('RPT-06 a range without entries says so', () => {
    expect(rangeProblem(nov, { start: '2026-09-01', end: '2026-10-31' })).toBe('There are no entries in these days.')
    expect(rangeProblem(nov, NOVEMBER)).toBeNull()
  })
  test('RPT-07 the end cannot be before the start', () => {
    expect(rangeProblem(nov, { start: '2026-11-22', end: '2026-11-01' })).toBe('The last day is before the first.')
  })
})
