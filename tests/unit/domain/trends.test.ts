import { describe, expect, test } from 'vitest'
import { addMonths } from '@/domain/dates'
import { categoryTrends } from '@/domain/trends'
import type { Ledger, Transaction } from '@/domain/types'
import { B, CATEGORY, entry, november } from '../../support/november'

const nov = november()
const END = '2026-11-30'
/** One entry of each amount in the months up to November, the last one in November. */
const monthly = (name: string, amounts: number[]): Transaction[] =>
  amounts.map((amount, i) => entry({ happened_on: addMonths('2026-11-10', i - amounts.length + 1), amount: amount * B, category_id: CATEGORY[name] }))
const trends = (transactions: Transaction[], today = END) =>
  categoryTrends({ ...nov, transactions } as Ledger, today).map((t) => [t.category.name, Math.round(t.change) / B, t.direction])

describe('trend by category', () => {
  test('GOL-18 the usual change per month', () => {
    expect(trends(monthly('Food', [2000, 2100, 2200, 2300, 2400, 2500]))).toEqual([['Food', 100, 'up']])
  })
  test('GOL-19 one unusual month does not change it', () => {
    expect(trends(monthly('Food', [400, 400, 3000, 400, 400, 400]))).toEqual([['Food', 0, 'steady']])
  })
  test('GOL-20 a change under 4% of the middle month is steady', () => {
    expect(trends(monthly('Food', [961, 1000, 1039]))).toEqual([['Food', 39, 'steady']])
    expect(trends(monthly('Food', [960, 1000, 1040]))).toEqual([['Food', 40, 'up']])
  })
  test('GOL-21 spending less goes down', () => {
    expect(trends(monthly('Food', [900, 800, 700, 600, 500, 400]))).toEqual([['Food', -100, 'down']])
  })
  test('GOL-22 the current month is scaled up to a full month', () => {
    const before = (name: string, amount: number) => monthly(name, [amount, amount, 1]).slice(0, 2)
    const now = nov.transactions.filter((t) => t.category_id === CATEGORY.Drinks || t.category_id === CATEGORY.Entertainment)
    // two equal months, so the usual change is half of the step to this month
    expect(trends([...before('Drinks', 331.82), ...before('Entertainment', 420), ...now], '2026-11-22').toSorted()).toEqual([['Drinks', 100, 'up'], ['Entertainment', 100, 'up']])
  })
  test('GOL-23 at least 3 months are needed', () => {
    expect(trends(monthly('Food', [300, 420]))).toEqual([])
    expect(trends(monthly('Food', [300, 360, 420]))).toEqual([['Food', 60, 'up']])
  })
  test('GOL-24 only the 5 biggest changes, from up to down', () => {
    const change = (name: string, by: number) => monthly(name, [1000, 1000 + by, 1000 + 2 * by])
    const found = trends([...change('Food', -5), ...change('Travel', 10), ...change('Shopping', 120), ...change('Drinks', -150), ...change('Health', 80), ...change('Home', -60)])
    expect(found.map(([, by]) => by)).toEqual([120, 80, 10, -60, -150])
  })
  test('a category without an entry this month yet is not going down for that', () => {
    expect(trends(monthly('Food', [500, 500, 500, 1]).slice(0, 3), '2026-11-02')).toEqual([['Food', 0, 'steady']])
  })
})
