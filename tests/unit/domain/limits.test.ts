import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { limitIn, setLimit } from '@/domain/insights/limits'
import { B, CATEGORY, november } from '../../support/november'

const Food = CATEGORY.Food!

test('GOL-02 a new limit does not rewrite past months', () => {
  const none = { ...november(), spending_limits: [] }
  const october = applyChanges(none, setLimit(none, Food, 3_300 * B, '2026-10-01'))
  const january = applyChanges(october, setLimit(october, Food, 3_000 * B, '2027-01-01'))
  const at = (month: string) => limitIn(january.spending_limits, Food, month)
  expect(['2026-09-01', '2026-10-01', '2026-12-01', '2027-01-01', '2027-05-01'].map(at)).toEqual([null, 3_300 * B, 3_300 * B, 3_000 * B, 3_000 * B])
})
test('GOL-03 a limit of 0 means no limit, from that month on', () => {
  const nov = november()
  const off = applyChanges(nov, setLimit(nov, CATEGORY.Shopping!, 0, '2026-11-01'))
  expect(limitIn(off.spending_limits, CATEGORY.Shopping!, '2026-11-01')).toBeNull()
})
test('the same limit again saves nothing', () => {
  expect(setLimit(november(), Food, 3_300 * B, '2026-11-01')).toEqual([])
  expect(setLimit(november(), CATEGORY.Travel!, null, '2026-11-01')).toEqual([])
})
test('a limit that was set for a later month goes when a new one is set', () => {
  const nov = november()
  const december = applyChanges(nov, setLimit(nov, Food, 5_000 * B, '2026-12-01'))
  const now = applyChanges(december, setLimit(december, Food, 3_000 * B, '2026-11-01'))
  expect(limitIn(now.spending_limits, Food, '2026-12-01')).toBe(3_000 * B)
})
