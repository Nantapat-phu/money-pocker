import { expect, test } from 'vitest'
import { median, parseAmount } from '@/domain/money'
import { refusal } from '../../support/november'

test('TXN-06 zero, negative and text are refused', () => {
  for (const typed of ['', '0', '0.00', '-5', 'abc', '12.3.4', '.', '1,2', ',5']) expect(refusal(() => parseAmount(typed)), typed).toBe('Enter an amount above 0.')
})
test('TXN-07 normal ways of typing an amount', () => {
  expect(['0.01', '62.5', '1,290.50', ' 65 ', '.5'].map((typed) => parseAmount(typed))).toEqual([1, 6250, 129050, 6500, 50])
})
test('TXN-08 a third decimal is refused', () => expect(refusal(() => parseAmount('12.345'))).toBe('Use up to 2 decimals.'))
test('TXN-09 the largest amount', () => {
  expect(parseAmount('9,999,999,999.99')).toBe(999_999_999_999)
  expect(refusal(() => parseAmount('10,000,000,000'))).toBe('The largest amount is 9,999,999,999.99.')
})
test('GOL-04 a limit may be 0 but not negative or text', () => {
  expect(parseAmount('0', { allowZero: true })).toBe(0)
  for (const typed of ['-1', 'abc']) expect(refusal(() => parseAmount(typed, { allowZero: true }))).not.toBeNull()
})
test('a balance may be below zero', () => expect(parseAmount('-640', { allowZero: true, allowNegative: true })).toBe(-64_000))
test('the middle of an even list is the average of the two', () => expect(median([300, 100, 100, 300, 100, 300])).toBe(200))
