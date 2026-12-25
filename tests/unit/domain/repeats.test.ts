import { describe, expect, test } from 'vitest'
import { repeatingCosts } from '@/domain/calendar/repeats'
import type { Ledger } from '@/domain/types'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
type Paid = [day: string, amount?: number]
const found = (name: string, paid: Paid[], today = TODAY, more: Partial<Ledger> = {}) => {
  const transactions = paid.map(([happened_on, amount = 500]) => entry({ name, happened_on, amount: amount * B, category_id: CATEGORY.Health }))
  return repeatingCosts({ ...nov, ...more, transactions }, today).map((cost) => [cost.name, cost.amount / B, cost.day, cost.months])
}
const GYM: Paid[] = [['2026-09-05'], ['2026-10-05'], ['2026-11-05']]

test('GES-17 the same cost for 3 months in a row is found', () => expect(found('Gym', GYM)).toEqual([['Gym', 500, 5, 3]]))
test('GES-18 two months, or months with a gap, are not enough', () => {
  expect(found('Gym', GYM.slice(1))).toEqual([])
  expect(found('Gym', [['2026-08-05'], ['2026-09-05'], ['2026-11-05']])).toEqual([])
})
test('GES-19 a cost that comes twice in a month is not monthly', () => expect(found('Gym', [...GYM, ['2026-11-20']])).toEqual([]))
test('GES-20 amounts are within 15% of the middle one', () => {
  const with_ = (last: number) => found('Gym', [['2026-09-05'], ['2026-10-05'], ['2026-11-05', last]])
  expect([with_(575).length, with_(576).length]).toEqual([1, 0])
})
test('GES-21 days are within 2 of each other', () => {
  expect(found('Gym', [['2026-09-07'], ['2026-10-06'], ['2026-11-05']])).toHaveLength(1)
  expect(found('Gym', [['2026-09-08'], ['2026-10-06'], ['2026-11-05']])).toEqual([])
})
test('GES-22 costs under 100 baht are left out', () => {
  const parking = (amount: number) => found('Parking', GYM.map(([day]) => [day, amount] as const).map(([day, n]) => [day, n]))
  expect([parking(99).length, parking(100).length]).toEqual([0, 1])
})
test('GES-23 a cost that has stopped is not suggested', () => {
  const months = (day: string): Paid[] => [[`2026-08-${day}`], [`2026-09-${day}`], [`2026-10-${day}`]]
  expect(found('Gym', months('05'))).toEqual([])
  expect(found('Gym', months('25'))).toEqual([['Gym', 500, 25, 3]])
})
describe('GES-24 what the site already knows is left out', () => {
  test.each(['Rent', 'Phone bill', 'Laptop', 'Video plan', 'Video plan, your share'])('%s', (name) => expect(found(name, GYM)).toEqual([]))
  test('also when the bill got another name', () => {
    const [bill] = nov.bills
    const fitness = { ...bill!, name: 'Fitness', amount: 500 * B, due_day: 5, category_id: CATEGORY.Health! }
    expect(found('Gym', GYM, TODAY, { bills: [fitness] })).toEqual([])
    expect(found('Gym', GYM, TODAY, { bills: [{ ...fitness, category_id: CATEGORY.Food! }] })).toHaveLength(1)
  })
  test('but not something that only starts with the same letters', () => expect(found('Rental car', GYM)).toHaveLength(1))
})
test('GES-26 what was marked as not regular stays away', () => {
  expect(found('Gym', [...GYM, ['2026-12-05']], '2026-12-06', { dismissed_suggestions: [{ name_key: 'gym' }] })).toEqual([])
})
test('an older month that does not fit only shortens the row, and the dearest comes first', () => {
  expect(found('gym ', [['2026-07-05', 900], ['2026-08-05'], ...GYM])).toEqual([['gym ', 500, 5, 4]])
  const names = repeatingCosts({ ...nov, transactions: [...GYM.map(([happened_on]) => entry({ name: 'A', happened_on, amount: 200 * B })), ...GYM.map(([happened_on]) => entry({ name: 'B', happened_on, amount: 300 * B }))] }, TODAY)
  expect(names.map((c) => c.name)).toEqual(['B', 'A'])
})
