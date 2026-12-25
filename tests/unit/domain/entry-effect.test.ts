import { expect, test } from 'vitest'
import { effectOf } from '@/domain/ledger/entry-effect'
import { outlook } from '@/domain/insights/forecast'
import { ACCOUNT, B, CATEGORY, november, TODAY } from '../../support/november'

const nov = november()
const tea = (changed: object = {}) => ({ kind: 'expense', amount: '85', name: 'Iced tea', categoryId: CATEGORY.Drinks!, accountId: ACCOUNT.Everyday, day: TODAY, note: '', ...changed })
const effect = (changed?: object, opened?: (typeof nov.transactions)[number]) => effectOf(nov, tea(changed), TODAY, opened)

test('TXN-17 the form says what is left before saving', () => {
  expect(effect()).toMatchObject({ refusal: null, isThisMonth: true, limit: 500 * B, spentBefore: 390 * B, spent: 475 * B, balance: 3_396 * B })
  expect(effect({ amount: '150' }).spent).toBe(540 * B)
  expect(effect().saving).toBeLessThan(outlook(nov, TODAY).saving)
})
test('TXN-17 with nothing typed yet it says how things are', () => {
  expect(effect({ amount: '' })).toMatchObject({ spentBefore: 390 * B, spent: 390 * B, balance: 3_481 * B, refusal: expect.objectContaining({ field: 'amount' }) })
})
test("TXN-18 an entry in a past month does not touch this month's limit", () => {
  expect(effect({ day: '2026-10-20' })).toMatchObject({ isThisMonth: false, month: '2026-10-01', spent: 390 * B })
})
test('editing counts the entry once', () => {
  const opened = nov.transactions.find((t) => t.name === 'Iced tea' && t.happened_on === TODAY)!
  expect(effect({ amount: '50' }, opened)).toMatchObject({ spentBefore: 345 * B, spent: 395 * B, wasThisMonth: true })
  expect(effect({ day: '2026-10-20' }, opened)).toMatchObject({ spent: 345 * B, isThisMonth: false, wasThisMonth: true })
})
