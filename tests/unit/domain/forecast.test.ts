import { expect, test } from 'vitest'
import { lessADay, outlook, savingParts } from '@/domain/insights/forecast'
import type { Ledger } from '@/domain/types'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const baht = (n: number) => Number((n / B).toFixed(2))
const bill = { id: 9, name: 'Water', amount: 200 * B, due_day: 28, account_id: 1, category_id: CATEGORY.Utilities!, created_at: '2026-11-20T00:00:00Z' }
/** A ledger with some spending on wants and nothing planned. */
const wantsOnly = (on: string, amount: number): Ledger => ({ ...nov, subscriptions: [], installments: [], bills: [], paydays: [], transactions: amount ? [entry({ happened_on: on, amount: amount * B, category_id: CATEGORY.Shopping })] : [] })

test('FCT-01 the formula continues the daily average', () => {
  const o = outlook(nov, TODAY)
  expect([o.daysGone, o.daysLeft, baht(o.moreWants), baht(o.wantsTotal)]).toEqual([22, 8, 719.64, 2698.64])
})
test('FCT-02 and FCT-03 expected saving takes away everything still to come', () => {
  const o = outlook(nov, TODAY)
  expect([o.income, o.spent].map(baht)).toEqual([12_500, 9_499])
  expect([o.moreNeeds, o.saving].map(baht)).toEqual([1443.64, 837.73])
})
test('FCT-04 a payment still due is taken away once', () => {
  const withBill = { ...nov, bills: [...nov.bills, bill] }
  expect(baht(outlook(withBill, TODAY).saving)).toBe(637.73)
  const paid = { ...withBill, transactions: [...nov.transactions, entry({ happened_on: '2026-11-28', amount: 200 * B, category_id: bill.category_id, bill_id: 9, due_on: '2026-11-28' })] }
  const [before, after] = [outlook(nov, '2026-11-28'), outlook(paid, '2026-11-28')]
  expect(baht(before.saving - after.saving)).toBe(200)
})
test('FCT-05 a large unpaid want subscription is not missed', () => {
  const plan = { id: 7, name: 'Plan', price: 219 * B, next_due_on: '2026-11-29', account_id: 1, category_id: CATEGORY.Subscriptions! }
  const o = outlook({ ...wantsOnly('2026-11-10', 140), subscriptions: [plan] }, '2026-11-28')
  expect([o.moreWants, o.wantsTotal].map(baht)).toEqual([219, 359])
})
test('FCT-06 before a payday, income uses last month', () => {
  const income = (happened_on: string, amount: number) => entry({ happened_on, amount: amount * B, kind: 'income', category_id: CATEGORY.Wages })
  const ledger = { ...nov, paydays: [{ day: 1 }, { day: 20 }], transactions: [income('2026-10-01', 8000), income('2026-10-20', 4500), income('2026-11-01', 8000)] }
  expect(baht(outlook(ledger, '2026-11-10').income)).toBe(12_500)
  expect(baht(outlook(ledger, '2026-11-21').income)).toBe(8_000)
})
test('FCT-07 the first and last day of the month', () => {
  expect(outlook(wantsOnly('2026-11-01', 0), '2026-11-01').wantsTotal).toBe(0)
  expect(baht(outlook(wantsOnly('2026-11-05', 2000), '2026-11-30').wantsTotal)).toBe(2000)
})
test("today's model answer is used, an old one is not", () => {
  // 45 of it is the iced tea of today
  const forecast = { wants_to_come: 706 * B, method: 'ml' as const, days_of_data: 145 }
  expect(outlook({ ...nov, forecasts: [{ ...forecast, made_on: TODAY }] }, TODAY)).toMatchObject({ wantsTotal: 2640 * B, method: 'ml', daysOfData: 145 })
  expect(outlook({ ...nov, forecasts: [{ ...forecast, made_on: '2026-11-20' }] }, TODAY).method).toBe('formula')
  // an answer of today that says the average is better
  expect(outlook({ ...nov, forecasts: [{ ...forecast, method: 'formula', wants_to_come: 0, made_on: TODAY }] }, TODAY)).toMatchObject(outlook(nov, TODAY))
})
test('FCT-17 the answer of the morning gets smaller with every want of the day, and never below what is due', () => {
  const ledger = (wants: number, subscriptions = [] as Ledger['subscriptions']): Ledger => ({
    ...wantsOnly('2026-11-10', 100),
    subscriptions,
    forecasts: [{ made_on: TODAY, wants_to_come: 300 * B, method: 'ml', days_of_data: 90 }],
    transactions: [entry({ happened_on: '2026-11-10', amount: 100 * B, category_id: CATEGORY.Shopping }), entry({ happened_on: TODAY, amount: wants * B, category_id: CATEGORY.Shopping })],
  })
  expect(outlook(ledger(80), TODAY)).toMatchObject({ moreWants: 220 * B, wantsTotal: 400 * B })
  expect(outlook(ledger(500), TODAY)).toMatchObject({ moreWants: 0, wantsTotal: 600 * B })
  const plan = { id: 7, name: 'Plan', price: 219 * B, next_due_on: '2026-11-29', account_id: 1, category_id: CATEGORY.Subscriptions! }
  expect(outlook(ledger(80, [plan]), TODAY).moreWants).toBe(220 * B)
  expect(outlook(ledger(100, [plan]), TODAY).moreWants).toBe(219 * B)
  // a want with a due date that comes once was never in the answer
  const phone = { ...nov.installments[0]!, category_id: CATEGORY.Shopping!, first_month: '2026-11-01', due_day: 25, paid_before: 0 }
  expect(outlook({ ...ledger(80), installments: [phone] }, TODAY).moreWants).toBe(220 * B + phone.payment_amount)
  const paid = entry({ happened_on: TODAY, amount: 900 * B, category_id: CATEGORY.Shopping, installment_id: 1, due_on: TODAY })
  expect(outlook({ ...ledger(80), transactions: [...ledger(80).transactions, paid] }, TODAY).moreWants).toBe(220 * B)
})
test('deleting a plan that was paid this month does not change what is still expected', () => {
  const deleted = { ...nov, installments: [], transactions: nov.transactions.map((t) => ({ ...t, installment_id: null })) }
  expect(outlook(deleted, TODAY).saving).toBe(outlook(nov, TODAY).saving)
})
test('a bill or an installment among the wants is counted once, not every day', () => {
  const phone = { ...nov.installments[0]!, category_id: CATEGORY.Shopping! }
  const plan = { ...wantsOnly('', 0), installments: [phone] }
  expect(baht(outlook(plan, '2026-11-04').moreWants)).toBe(1500)
  const paid = { ...plan, transactions: [entry({ happened_on: '2026-11-05', amount: 1500 * B, category_id: CATEGORY.Shopping, installment_id: 1, due_on: '2026-11-05' })] }
  expect(outlook(paid, '2026-11-05')).toMatchObject({ moreWants: 0, wantsTotal: 1500 * B })
})
test('OVW-02 and OVW-03 how much less a day', () => {
  const { saving, daysLeft } = outlook(nov, TODAY)
  expect(lessADay(1000 * B - saving, daysLeft)).toBe(21 * B)
  expect([lessADay(160 * B, 8), lessADay(-5, 8), lessADay(100, 0)]).toEqual([20 * B, 0, null])
})
test('FCT-16 the parts of the forecast add up in whole baht', () => {
  const parts = savingParts(outlook(nov, TODAY))
  expect(Object.values(parts).map((n) => n / B)).toEqual([12_500, 9_499, 720, 1_443, 838])
  // nothing more is expected, and the satang alone would be a baht of needs
  const last = savingParts({ income: 100.5 * B, spent: 50.25 * B, moreWants: 0, moreNeeds: 0, saving: 50.25 * B })
  expect(Object.values(last).map((n) => n / B)).toEqual([101, 51, 0, 0, 50])
  // half a baht below zero is shown as 51
  const minus = savingParts({ income: 100 * B, spent: 150.5 * B, moreWants: 0, moreNeeds: 0, saving: -50.5 * B })
  expect(minus.saving).toBe(-51 * B)
  expect(minus.income - minus.spent).toBe(minus.saving)
})
