import { expect, test } from 'vitest'
import { addDays } from '@/domain/dates'
import type { Ledger, Transaction } from '@/domain/types'
import { wantsHistory } from '@/domain/insights/wants-history'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const with_ = (transactions: Transaction[], more: Partial<Ledger> = {}): Ledger => ({ ...nov, ...more, transactions })
const want = (happened_on: string, amount: number, more: Partial<Transaction> = {}) => entry({ happened_on, amount: amount * B, category_id: CATEGORY.Shopping, ...more })
const first = entry({ happened_on: addDays(TODAY, -60), amount: 50 * B, category_id: CATEGORY.Food })

test('FCT-09 the history starts at the first entry, and says nothing before 60 days', () => {
  expect(wantsHistory(with_([{ ...first, happened_on: addDays(TODAY, -59) }]), TODAY)).toBeNull()
  expect(wantsHistory(with_([]), TODAY)).toBeNull()
  const history = wantsHistory(with_([first]), TODAY)!
  expect(history.first).toBe('2026-09-23')
  expect(history.totals).toEqual(Array(60).fill(0))
})
test('FCT-19 the model gets the wants of each day and nothing else', () => {
  const history = wantsHistory(with_([
    first,
    want('2026-11-20', 100, { name: 'Shoes', note: 'for Mint' }),
    want('2026-11-20', 20),
    want('2026-11-21', 35, { category_id: CATEGORY.Subscriptions, subscription_id: 3, due_on: '2026-11-21' }),
    // paid for a due date, so it comes once and is no habit
    want('2026-11-19', 1500, { installment_id: 1, due_on: '2026-11-19' }),
    entry({ happened_on: '2026-11-21', amount: 900 * B, kind: 'income', category_id: CATEGORY.Wages }),
    // today is not over
    want(TODAY, 700),
  ]), TODAY)!
  expect(history.totals.slice(-3)).toEqual([0, 120 * B, 35 * B])
  expect(Object.keys(history)).toEqual(['first', 'totals', 'months', 'paydays'])
  expect(JSON.stringify(history)).not.toMatch(/Shoes|Mint/)
})
test('the months and paydays reach until the end of this month', () => {
  const { months, paydays } = wantsHistory(with_([first]), TODAY)!
  expect(months).toEqual(['2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'])
  expect(paydays).toEqual(['2026-09-01', '2026-09-20', '2026-10-01', '2026-10-20', '2026-11-01', '2026-11-20'])
  const late = wantsHistory(with_([first], { profile: { ...nov.profile, month_start_day: 25 }, paydays: [{ day: 31 }] }), TODAY)!
  expect(late.months).toEqual(['2026-08-25', '2026-09-25', '2026-10-25', '2026-11-25'])
  expect(late.paydays).toEqual(['2026-08-31', '2026-09-30', '2026-10-31'])
})
test('two years are enough, however old the first entry is', () => {
  const history = wantsHistory(with_([{ ...first, happened_on: '1990-01-01' }]), TODAY)!
  expect(history.totals).toHaveLength(730)
  expect(history.first).toBe(addDays(TODAY, -730))
})
