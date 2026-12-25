import { describe, expect, test } from 'vitest'
import { compareMonths } from '@/domain/insights/compare'
import { entriesByDay, longBack } from '@/domain/ledger/activity'
import { calendarWeeks, dayTotals } from '@/domain/calendar/month-calendar'
import { addMonths } from '@/domain/dates'
import { balanceLine, outlook } from '@/domain/insights/forecast'
import { belowZero, dailyBalances, entriesIn, totalOf } from '@/domain/ledger/ledger'
import { limitsIn } from '@/domain/insights/limits'
import { pockerMood } from '@/domain/insights/mood'
import { sum } from '@/domain/money'
import { periodNamed, periodOf, shiftPeriod } from '@/domain/periods'
import { monthlySpending, spendingTrend } from '@/domain/insights/trends'
import type { Ledger, Transaction } from '@/domain/types'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'
import { excelSample } from '../../support/excel'

const nov = november()
const NOV = periodOf(TODAY)
const spent = (happened_on: string, amount: number, name = 'Food') => entry({ happened_on, amount: amount * B, category_id: CATEGORY[name] })
const compare = (transactions: Transaction[], today: string, month = periodOf(today)) => compareMonths({ ...nov, transactions }, month, today)

describe('compared with the month before', () => {
  const october = [spent('2026-10-05', 2000), spent('2026-10-08', 200, 'Shopping'), spent('2026-10-22', 400, 'Drinks')]
  const riseOf = ({ rise }: ReturnType<typeof compare>) => rise && [rise.category.name, rise.amount / B]

  test('OVW-04 the category that rose the most', () => {
    const now = [spent('2026-11-05', 2420), spent('2026-11-08', 690, 'Shopping'), spent('2026-11-22', 390, 'Drinks')]
    // what came later in October does not count yet
    expect(riseOf(compare([...october, spent('2026-10-23', 5000, 'Shopping'), ...now], TODAY))).toEqual(['Shopping', 490])
  })
  test('OVW-05 nothing rose', () => {
    const same = october.map((t) => ({ ...t, happened_on: addMonths(t.happened_on, 1) }))
    expect(riseOf(compare([...october, ...same], TODAY))).toBe(null)
    expect(compare([...october, ...same], TODAY).hasBefore).toBe(true)
  })
  test('OVW-06 without a month before there is nothing to compare', () => {
    expect(compare([spent('2026-11-03', 100)], TODAY)).toMatchObject({ hasBefore: false, rise: null })
    // it started after the days that are compared
    expect(compare([spent('2026-10-28', 100), spent('2026-11-03', 100)], TODAY).hasBefore).toBe(false)
  })
  test('OVW-07 the same days of last month', () => {
    const all = compare([...nov.transactions, spent('2026-10-22', 9000), spent('2026-10-23', 3250)], TODAY)
    expect([all.spent / B, all.before / B, all.days]).toEqual([9499, 9000, 22])
  })
  test('OVW-08 a shorter month goes up to its last day', () => {
    const on = (day: string) => spent(day, 1)
    expect(compare([on('2026-11-01'), on('2026-11-30'), on('2026-12-31')], '2026-12-31').before / B).toBe(2)
    expect(compare([on('2027-01-31'), on('2027-02-01'), on('2027-02-28'), on('2027-03-01')], '2027-03-30').before / B).toBe(2)
  })
  test('a month that is over is compared as a whole', () => {
    const all = compare([spent('2027-01-31', 5), spent('2027-02-28', 3)], '2027-03-05', periodNamed('2027-02-01'))
    expect([all.spent / B, all.before / B, all.days]).toEqual([3, 5, 28])
  })
  test('days without wants', () => {
    // wants on 4, 6, 8, 9, 12, 13, 14, 15, 16, 17, 18, 20 and 22 November
    expect(compare(nov.transactions, TODAY).daysWithoutWants).toBe(9)
  })
})

test('OVW-11 the month before January is December of the year before', () => {
  expect(shiftPeriod(periodNamed('2027-01-01'), -1).month).toBe('2026-12-01')
})

describe('the same as the Excel dashboard', () => {
  const sample = excelSample()
  const months = ['2026-09-01', '2026-10-01', '2026-11-01'].map((month) => periodNamed(month))
  test('OVW-12 totals', () => {
    const totals = months.map((period) => {
      const entries = entriesIn(sample.transactions, period)
      const [income, spending] = [totalOf(entries, 'income'), totalOf(entries, 'expense')]
      return [income, spending, income - spending, dailyBalances(sample, period).at(-1)!.balance].map((n) => n / B)
    })
    expect(totals).toEqual([[12500, 12800, -300, 2385], [12500, 12250, 250, 2635], [12500, 11850, 650, 3285]])
  })
  test('OVW-13 days below zero', () => {
    expect(months.map((period) => {
      const days = dailyBalances(sample, period)
      return [belowZero(days).length, Math.min(...days.map((d) => d.balance)) / B]
    })).toEqual([[5, -945], [6, -1190], [2, -335]])
  })
  test('OVW-14 categories over their limit', () => {
    const over = limitsIn(sample, months[2]!).filter((use) => use.state === 'over')
    expect(Object.fromEntries(over.map((use) => [use.category.name, use.spent / B]))).toEqual({ Shopping: 879, Food: 3645, 'Personal care': 586, Entertainment: 740, Drinks: 535 })
    expect(sum(over, (use) => use.spent - use.limit!) / B).toBe(885)
  })
})

describe('the calendar', () => {
  test('OVW-15 only income and spending', () => {
    const days = dayTotals(nov.transactions)
    const on = (day: string) => Object.values(days.get(day)!).map((n) => n / B)
    expect(['2026-11-01', '2026-11-02', '2026-11-20'].map(on)).toEqual([[8000, 1500], [0, 810], [4500, 270]])
  })
  test('OVW-18 under the right weekday', () => {
    const columnOf = (weekStart: 0 | 1) => calendarWeeks(NOV, weekStart).findIndex((day) => day === '2026-11-01')
    expect([columnOf(1), columnOf(0)]).toEqual([6, 0])
    expect([calendarWeeks(NOV, 1).length, calendarWeeks(NOV, 0).length]).toEqual([42, 35])
    expect(calendarWeeks(NOV, 1).at(-1)).toBe('2026-12-06')
  })
})

describe('entries per day', () => {
  test('OVW-19 counts every entry', () => {
    const days = entriesByDay(nov, '2026-11-01', '2026-11-30')
    expect([2, 8, 10, 23].map((day) => days[day - 1]!.count)).toEqual([5, 4, 1, 0])
  })
  test('OVW-20 goes back 3, 6 or 12 months from today', () => {
    expect([3, 6, 12].map((months) => longBack(TODAY, months))).toEqual(['2026-08-23', '2026-05-23', '2025-11-23'])
  })
  test('OVW-21 a day marked as no spending', () => {
    const days = entriesByDay({ ...nov, no_spend_days: [{ day: '2026-10-12' }] }, '2026-10-12', '2026-10-13')
    expect(days).toEqual([{ day: '2026-10-12', count: 0, isNoSpend: true }, { day: '2026-10-13', count: 0, isNoSpend: false }])
  })
})

describe('six months of spending', () => {
  /** One entry a month, the last one in November. */
  const monthly = (...amounts: number[]) => amounts.map((amount, i) => spent(addMonths('2026-11-02', i - amounts.length + 1), amount))
  const months = (transactions: Transaction[]) => monthlySpending({ ...nov, transactions, subscriptions: [], installments: [], bills: [] }, '2026-11-30')
  const trend = (...amounts: number[]) => {
    const found = spendingTrend(months(monthly(...amounts)), '2026-11-30')
    return found && [Math.round(found.change) / B, found.direction]
  }
  const sample = { ...nov, transactions: [...monthly(13000, 12200, 11900, 12800, 12250, 1).slice(0, 5), ...nov.transactions] }

  test('OVW-22 every month, and what November comes to', () => {
    const six = monthlySpending(sample, TODAY)
    expect(six.map((m) => m.spent / B)).toEqual([13000, 12200, 11900, 12800, 12250, 9499])
    expect(Math.round(six[5]!.expected / B)).toBe(11662)
    expect(six[4]!.expected).toBe(six[4]!.spent)
    expect(Math.round(six[5]!.expected)).toBe(Math.round(12500 * B - outlook(sample, TODAY).saving))
  })
  test('OVW-23 compared with the month before', () => {
    expect(monthlySpending(sample, TODAY).map((m) => m.direction)).toEqual(['steady', 'down', 'down', 'up', 'down', 'down'])
  })
  test('OVW-24 under 2% is steady', () => {
    expect([10199, 10200, 9801, 9800].map((amount) => months(monthly(10000, amount)).at(-1)!.direction)).toEqual(['steady', 'up', 'steady', 'down'])
  })
  test('the first month with entries did not rise from nothing', () => {
    expect(months(monthly(5000, 5000, 5000)).map((m) => m.direction)).toEqual(['steady', 'steady', 'steady', 'steady', 'steady', 'steady'])
  })
  test('OVW-25 the change each month', () => expect(trend(12000, 11800, 11600, 11400, 11200, 11000)).toEqual([-200, 'down']))
  test('OVW-26 one unusual month', () => expect(trend(12000, 12000, 20000, 12000, 12000, 12000)).toEqual([0, 'steady']))
  test('OVW-27 under 1% a month is steady', () => {
    expect(trend(10000, 10100, 10200, 10300, 10400, 10500)).toEqual([100, 'steady'])
    expect(trend(10000, 10150, 10300, 10450, 10600, 10750)).toEqual([150, 'up'])
  })
  test('the first days of a month are not a fall', () => {
    const early = (today: string) => spendingTrend(monthlySpending({ ...nov, subscriptions: [], installments: [], bills: [], transactions: monthly(12000, 12000, 12000, 100) }, today), today)?.change
    expect([early('2026-11-02'), early('2026-11-14')]).toEqual([0, 0])
    expect(early('2026-11-30')).toBeLessThan(0)
  })
  test('OVW-28 at least 3 months are needed', () => {
    expect(trend(10000, 12000)).toBe(null)
    expect(months(monthly(10000, 12000)).filter((m) => m.spent)).toHaveLength(2)
  })
})

describe('the balance line', () => {
  test('OVW-29 what happened, and an estimate until the end of the month', () => {
    const { days, estimate } = balanceLine(nov, outlook(nov, TODAY), NOV, TODAY)
    expect([days.length, days.at(-1)!.day, days.at(-1)!.balance / B]).toEqual([22, TODAY, 3481])
    expect(belowZero(days).map((d) => d.day)).toEqual(['2026-11-18', '2026-11-19'])
    expect([estimate.length, estimate[0]!.day, estimate.at(-1)!.day]).toEqual([8, '2026-11-23', '2026-11-30'])
    const { moreWants, moreNeeds } = outlook(nov, TODAY)
    expect(estimate.at(-1)!.balance).toBeCloseTo(3481 * B - moreWants - moreNeeds)
  })
  test('income that is still to come is in the estimate', () => {
    const ledger: Ledger = { ...nov, transactions: [entry({ happened_on: '2026-10-20', kind: 'income', amount: 900 * B }), entry({ happened_on: '2026-11-02', kind: 'income', amount: 300 * B })] }
    const { days, estimate } = balanceLine(ledger, outlook(ledger, '2026-11-10'), NOV, '2026-11-10')
    const { moreWants, moreNeeds } = outlook(ledger, '2026-11-10')
    expect(estimate.at(-1)!.balance).toBeCloseTo(days.at(-1)!.balance + 600 * B - moreWants - moreNeeds)
  })
  test('a month that is over has no estimate', () => {
    const { days, estimate } = balanceLine(nov, outlook(nov, '2026-12-03'), NOV, '2026-12-03')
    expect([days.length, estimate.length]).toEqual([30, 0])
  })
})

describe('Pocker', () => {
  const mood = (total: number, saving: number, more = {}) => pockerMood({ total: total * B, saving: saving * B, goal: 1000 * B, hasEntries: true, ...more })
  test('OVW-30 a balance below zero beats a reached goal', () => expect(mood(-1, 2000)).toBe('angry'))
  test('OVW-31 no saving expected', () => expect([mood(500, 0), mood(500, -10)]).toEqual(['angry', 'angry']))
  test('OVW-32 some saving', () => expect([mood(500, 1), mood(500, 999.99)]).toEqual(['normal', 'normal']))
  test('OVW-33 the goal is reached', () => expect([mood(500, 1000), mood(500, 1500)]).toEqual(['rich', 'rich']))
  test('OVW-34 nothing entered yet', () => expect(mood(0, 0, { hasEntries: false })).toBe('normal'))
  test('without a goal there is none to reach', () => expect(mood(500, 200, { goal: 0 })).toBe('normal'))
})
