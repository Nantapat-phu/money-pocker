import { afterAll, beforeEach, expect, test } from 'vitest'
import { plan } from '@/domain/commands'
import { changeToBaht } from '@/lib/money-columns'
import { apply, as, asAdmin, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

let user: string
let id: Record<string, number>
beforeEach(async () => {
  user = await newUser()
  id = await idsOf(user)
})
const BOOKS = { name: 'Books', emoji: '📖', description: '', kind: 'want', limit: '400' }
const countIn = async (table: string, category: string) => (await asAdmin(`select 1 from public.${table} where user_id = $1 and category_id = $2`, [user, id[category]])).length

test('CAT-03 an income category has no Need or Want label', async () => {
  await expect(as(user, `insert into public.categories (name, emoji, kind, necessity) values ('Tips', '🪙', 'income', 'want')`)).rejects.toThrow('violates check constraint')
})
test('CAT-04 two spending categories cannot share a name', async () => {
  await expect(run(user, 'addCategory', { ...BOOKS, name: 'food' })).rejects.toThrow('You already have a category with this name.')
  // two tabs at once get past that check, so the database looks as well
  await expect(as(user, `insert into public.categories (name, emoji, kind, necessity) values ('FOOD', '🍜', 'expense', 'need')`)).rejects.toThrow('duplicate key')
  await run(user, 'addCategory', { ...BOOKS, name: 'Food', kind: 'income' })
})
test('CAT-01 a new category is saved together with its limit', async () => {
  await run(user, 'addCategory', BOOKS)
  const { categories, spending_limits } = await ledgerOf(user)
  const books = categories.find((c) => c.name === 'Books')!
  expect(spending_limits).toEqual([expect.objectContaining({ category_id: books.id, from_month: '2026-11-01', amount: 40_000 })])
})
test('CAT-11 moving and deleting happen together or not at all', async () => {
  const spend = `insert into public.transactions (name, kind, happened_on, amount, account_id, category_id) values ('Iced tea', 'expense', '2026-11-10', 45, $1, $2)`
  for (let i = 0; i < 9; i++) await as(user, spend, [id.Everyday, id.Drinks])
  const steps = plan('deleteCategory', await ledgerOf(user), { id: id.Drinks!, moveTo: id.Food! }, '2026-11-22').map(changeToBaht)
  await expect(apply(user, [...steps, { op: 'delete', table: 'categories', match: { id: 0 }, count: 1 }])).rejects.toThrow()
  expect([await countIn('transactions', 'Drinks'), (await ledgerOf(user)).categories.some((c) => c.id === id.Drinks)]).toEqual([9, true])
  await apply(user, steps)
  expect([await countIn('transactions', 'Food'), (await ledgerOf(user)).categories.some((c) => c.id === id.Drinks)]).toEqual([9, false])
})
test('CAT-12 Log again items and bills move too', async () => {
  await as(user, `insert into public.quick_items (position, name, amount, category_id) values (1, 'Cat food', 120, $1)`, [id.Pets])
  await as(user, `insert into public.bills (name, amount, due_day, category_id, account_id) values ('Vet', 500, 1, $1, $2)`, [id.Pets, id.Everyday])
  await expect(run(user, 'deleteCategory', { id: id.Pets!, moveTo: null })).rejects.toThrow('Choose the category its entries move to.')
  await run(user, 'deleteCategory', { id: id.Pets!, moveTo: id.Home! })
  expect([await countIn('quick_items', 'Home'), await countIn('bills', 'Home')]).toEqual([1, 1])
})
