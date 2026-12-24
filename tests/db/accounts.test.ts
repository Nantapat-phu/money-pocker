import { afterAll, beforeEach, expect, test } from 'vitest'
import { plan } from '@/domain/commands'
import { changeToBaht } from '@/lib/money-columns'
import { apply, as, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

let user: string
let id: Record<string, number>
beforeEach(async () => {
  user = await newUser()
  id = await idsOf(user)
})
const NEW = { name: 'everyday', kind: 'bank', bank: '', balance: '' }

test('ACC-08 two active accounts cannot share a name', async () => {
  await expect(run(user, 'addAccount', NEW)).rejects.toThrow('You already have an account with this name.')
  // two tabs at once get past that check, so the database looks as well
  await expect(as(user, `insert into public.accounts (name, kind) values ('EVERYDAY', 'cash')`)).rejects.toThrow('duplicate key')
})
test('ACC-09 there is always one main account', async () => {
  await run(user, 'addAccount', { ...NEW, name: 'Wallet', kind: 'e_wallet' })
  const wallet = (await ledgerOf(user)).accounts.find((a) => a.name === 'Wallet')!
  await run(user, 'makeMain', { id: wallet.id })
  expect((await ledgerOf(user)).accounts.filter((a) => a.is_main).map((a) => a.name)).toEqual(['Wallet'])
})
test('ACC-15 a first sign-in creates two accounts at 0 and the starter categories', async () => {
  const { accounts, categories } = await ledgerOf(user)
  expect(accounts.map((a) => [a.name, a.kind, a.is_main, a.opening_balance])).toEqual([['Everyday', 'bank', true, 0], ['Cash', 'cash', false, 0]])
  expect([categories.filter((c) => c.kind === 'expense').length, categories.filter((c) => c.kind === 'income').length]).toEqual([17, 4])
})
test('ACC-21 the database never deletes an account', async () => {
  await expect(as(user, 'delete from public.accounts where id = $1', [id.Cash])).rejects.toThrow('permission denied')
  expect((await ledgerOf(user)).accounts).toHaveLength(2)
})
test('a removed account and its plans are saved together', async () => {
  await run(user, 'adjustBalance', { id: id.Cash!, balance: '20' })
  await expect(run(user, 'removeAccount', { id: id.Cash! })).rejects.toThrow('There is still {amount} in it.')
  await run(user, 'adjustBalance', { id: id.Cash!, balance: '0' })
  await run(user, 'removeAccount', { id: id.Cash! })
  const { accounts, transactions } = await ledgerOf(user)
  expect(accounts.find((a) => a.id === id.Cash)?.removed_at).toBeTruthy()
  expect(transactions.map((t) => t.amount)).toEqual([2000, -2000])
})
test('the same adjustment from two tabs at once is recorded once', async () => {
  const changes = plan('adjustBalance', await ledgerOf(user), { id: id.Cash, balance: '20' }, '2026-11-22').map(changeToBaht)
  await apply(user, changes)
  await expect(apply(user, changes)).rejects.toThrow('changed_elsewhere')
  expect((await ledgerOf(user)).transactions.map((t) => t.amount)).toEqual([2000])
})
test('ACC-34 an account that gets money at the same moment is not removed', async () => {
  const changes = plan('removeAccount', await ledgerOf(user), { id: id.Cash }, '2026-11-22').map(changeToBaht)
  await run(user, 'adjustBalance', { id: id.Cash!, balance: '500' })
  await expect(apply(user, changes)).rejects.toThrow('changed_elsewhere')
  expect((await ledgerOf(user)).accounts.find((a) => a.id === id.Cash)?.removed_at).toBeNull()
})
