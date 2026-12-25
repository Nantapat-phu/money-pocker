import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import * as commands from '@/domain/commands/categories'
import { GONE } from '@/domain/commands/find'
import { entriesIn, spendingByCategory, totalOf, wantsAndNeeds } from '@/domain/ledger/ledger'
import { limitIn, setLimit } from '@/domain/insights/limits'
import type { Ledger } from '@/domain/types'
import { B, CATEGORY, november, refusal, TODAY } from '../../../support/november'

const nov = november()
const { Food, Drinks, Travel } = CATEGORY as Record<'Food' | 'Drinks' | 'Travel', number>
const BOOKS = { name: 'Books', emoji: '📖', description: 'Novels', kind: 'want', limit: '400' }
const month = (ledger: Ledger) => entriesIn(ledger.transactions, { start: '2026-11-01', end: TODAY })
const category = (ledger: Ledger, id: number) => ledger.categories.find((c) => c.id === id)
const asForm = (id: number) => {
  const c = category(nov, id)!
  return { opened: c, name: c.name, emoji: c.emoji, description: c.description ?? '', kind: c.necessity ?? 'income', limit: '3300', openedLimit: 3_300 * B }
}
const add = (changed: object) => applyChanges(nov, commands.addCategory(nov, { ...BOOKS, ...changed }, TODAY))

describe('adding and changing', () => {
  test('CAT-01 a new category starts with its limit this month', () => {
    const ledger = add({})
    const books = ledger.categories.at(-1)!
    expect(books).toMatchObject({ name: 'Books', kind: 'expense', necessity: 'want', description: 'Novels', is_hidden: false })
    expect(limitIn(ledger.spending_limits, books.id, '2026-11-01')).toBe(400 * B)
  })
  test('CAT-02 a spending category must be Need or Want', () => {
    expect(refusal(() => add({ kind: 'expense' }))).toBe('Choose one.')
    expect(add({ kind: 'income' }).categories.at(-1)).toMatchObject({ kind: 'income', necessity: null })
  })
  test('CAT-05 a category name has 1 to 40 characters', () => {
    expect(['', '   ', 'x'.repeat(40), 'x'.repeat(41)].map((name) => refusal(() => add({ name })) === null)).toEqual([false, false, true, false])
  })
  test('CAT-04 the same name is refused for the same kind only', () => {
    expect(refusal(() => add({ name: 'food' }))).toBe('You already have a category with this name.')
    expect(refusal(() => add({ name: 'Food', kind: 'income' }))).toBeNull()
  })
  test('CAT-07 changing Need to Want moves its spending', () => {
    const ledger = applyChanges(nov, commands.editCategory(nov, { ...asForm(Food), kind: 'want' }, TODAY))
    expect(wantsAndNeeds(month(ledger), ledger.categories)).toEqual({ want: 4_399 * B, need: 5_100 * B })
    expect(refusal(() => commands.editCategory(nov, { ...asForm(Food), kind: 'income' }, TODAY))).not.toBeNull()
  })
  test('an empty limit takes the limit away from this month on', () => {
    const ledger = applyChanges(nov, commands.editCategory(nov, { ...asForm(Food), limit: '' }, TODAY))
    expect(limitIn(ledger.spending_limits, Food, '2026-11-01')).toBeNull()
  })
  test('DBS-09 a limit changed somewhere else is not put back', () => {
    const elsewhere = applyChanges(nov, setLimit(nov, Food, 3_000 * B, '2026-11-01'))
    const ledger = applyChanges(elsewhere, commands.editCategory(elsewhere, { ...asForm(Food), emoji: '🍚' }, TODAY))
    expect(limitIn(ledger.spending_limits, Food, '2026-11-01')).toBe(3_000 * B)
    expect(refusal(() => commands.editCategory(elsewhere, { ...asForm(Food), limit: '4000' }, TODAY))).toBe(GONE)
  })
})

describe('hiding and deleting', () => {
  test('CAT-10 the entries move and the totals stay', () => {
    const ledger = applyChanges(nov, commands.deleteCategory(nov, { id: Drinks, moveTo: Food }))
    expect(spendingByCategory(month(ledger)).get(Food)).toBe(2_810 * B)
    expect(category(ledger, Drinks)).toBeUndefined()
    expect(totalOf(month(ledger), 'expense')).toBe(9_499 * B)
  })
  test('CAT-09 a category with entries needs a new home for them, of the same kind', () => {
    const into = (moveTo: number | null) => refusal(() => commands.deleteCategory(nov, { id: Drinks, moveTo }))
    expect(into(null)).toBe('Choose the category its entries move to.')
    expect(into(CATEGORY.Wages!)).toBe('Choose another category of the same kind.')
    expect(into(Drinks)).toBe('Choose another category of the same kind.')
  })
  test('CAT-13 an unused category can go at once', () => {
    expect(category(applyChanges(nov, commands.deleteCategory(nov, { id: Travel, moveTo: null })), Travel)).toBeUndefined()
  })
  test('CAT-14 the last visible category of a kind cannot be deleted or hidden', () => {
    const only = { ...nov, categories: nov.categories.map((c) => ({ ...c, is_hidden: c.kind === 'expense' && c.id !== Food })) }
    expect(refusal(() => commands.deleteCategory(only, { id: Food, moveTo: Drinks }))).toContain('last category for spending')
    expect(refusal(() => commands.hideCategory(only, { id: Food, hide: true }))).toContain('last category for spending')
    expect(category(applyChanges(only, commands.hideCategory(only, { id: Drinks, hide: false })), Drinks)?.is_hidden).toBe(false)
  })
})
