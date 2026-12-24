import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import type { Change } from '@/domain/changes'
import type { ListName } from '@/domain/types'
import { november } from '../../support/november'

const nov = november()
const without = (table: ListName, id: number) => applyChanges(nov, [{ op: 'delete', table, match: { id } }])

test('deleting a loan or an import takes its entries with it, as in the database', () => {
  expect(without('loans', 3).transactions).toEqual(nov.transactions.filter((t) => t.loan_id !== 3))
  const imported = { ...nov, import_batches: [{ id: 5, file_name: 'a.csv', row_count: 2, created_at: '' }], transactions: nov.transactions.map((t, i) => (i < 2 ? { ...t, import_batch_id: 5 } : t)) }
  expect(applyChanges(imported, [{ op: 'delete', table: 'import_batches', match: { id: 5 } }]).transactions).toHaveLength(nov.transactions.length - 2)
})
test('deleting a plan keeps its entries and lets go of them', () => {
  const after = without('subscriptions', 2)
  expect(after.transactions).toHaveLength(nov.transactions.length)
  expect(after.transactions.filter((t) => t.subscription_id === 2)).toEqual([])
  expect(after.loans.map((l) => l.subscription_id)).toEqual([null, null, null])
  expect(after.subscription_members.map((m) => m.person)).toEqual(['Bank', 'Fah', 'Jane'])
  expect(without('bills', 1).transactions.some((t) => t.bill_id === 1)).toBe(false)
  expect(without('categories', 1).spending_limits.some((l) => l.category_id === 1)).toBe(false)
})
test('FCT-18 a forecast of other wants or of another month is thrown away', () => {
  const learned = { ...nov, import_batches: [{ id: 1, file_name: 'a.csv', row_count: 0, created_at: '' }], forecasts: [{ made_on: '2026-11-22', wants_to_come: 100, method: 'ml' as const, days_of_data: 90 }] }
  const isKept = (change: Change) => applyChanges(learned, [change]).forecasts.length === 1
  expect(nov.categories[0]).toMatchObject({ id: 1, necessity: 'need' })
  expect(isKept({ op: 'update', table: 'categories', match: { id: 1 }, set: { necessity: 'want' } })).toBe(false)
  expect(isKept({ op: 'update', table: 'profiles', match: {}, set: { month_start_day: 25 } })).toBe(false)
  for (const table of ['categories', 'subscriptions', 'import_batches'] as const) expect(isKept({ op: 'delete', table, match: { id: 1 } }), table).toBe(false)
  // a new name is sent together with the rest of the form
  expect(isKept({ op: 'update', table: 'categories', match: { id: 1 }, set: { name: 'Rice', necessity: 'need' } })).toBe(true)
  expect(isKept({ op: 'update', table: 'profiles', match: {}, set: { language: 'th', month_start_day: 1 } })).toBe(true)
  expect(isKept({ op: 'delete', table: 'bills', match: { id: 1 } })).toBe(true)
})
