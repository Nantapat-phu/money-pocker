import { expect, test } from 'vitest'
import { timesUsual, usualAmount } from '@/domain/ledger/usual-amount'
import { B, CATEGORY, entry, november } from '../../support/november'

const nov = november()
const usual = (category: string) => usualAmount(nov.transactions, CATEGORY[category]!)
const odd = (amount: number, usual: number | null) => timesUsual(amount * B, usual) !== null
const sixty = (...amounts: number[]) => usualAmount(amounts.map((amount) => entry({ amount: amount * B, category_id: 1 })), 1)

test('GES-11 an amount of 4 times the middle amount or more gets a warning', () => {
  expect(usual('Food')).toBe(120 * B)
  expect([479, 480].map((amount) => odd(amount, usual('Food')))).toEqual([false, true])
  expect(timesUsual(480 * B, 120 * B)).toBe(4)
})
test('GES-12 it must also be at least 200 baht more', () => {
  expect(usual('Drinks')).toBe(50 * B)
  expect([249, 250].map((amount) => odd(amount, usual('Drinks')))).toEqual([false, true])
})
test('GES-13 a category with fewer than 5 entries gives no warning', () => {
  expect(odd(9_000, usual('Shopping'))).toBe(false)
  expect(odd(400, sixty(100, 100, 100, 100, 100))).toBe(true)
})
test('GES-14 with an even number of entries the middle is the average of the two', () => {
  const middle = sixty(100, 100, 100, 300, 300, 300)
  expect(middle).toBe(200 * B)
  expect([799, 800].map((amount) => odd(amount, middle))).toEqual([false, true])
})
