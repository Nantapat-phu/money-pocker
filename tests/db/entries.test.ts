import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, expect, test } from 'vitest'
import type { Change } from '@/domain/changes'
import { checkBalance } from '@/domain/commands/find'
import type { Transaction } from '@/domain/types'
import { apply, as, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

const TODAY = '2026-11-22'
let user: string
let id: Record<string, number>
beforeEach(async () => {
  user = await newUser()
  id = await idsOf(user)
})
const lunch = () => ({ kind: 'expense', amount: '50', name: 'Lunch', categoryId: id.Food!, accountId: id.Cash!, day: TODAY, note: '' })
const spend = (amount: number, category: string) =>
  as(user, `insert into public.transactions (name, kind, happened_on, amount, account_id, category_id) values ('Test', 'expense', '2026-11-10', $1, $2, $3)`, [amount, id.Everyday, id[category]])

test('TXN-10 the database also refuses a zero or negative amount', async () => {
  await expect(spend(0, 'Food')).rejects.toThrow('violates check constraint')
  await expect(spend(-5, 'Food')).rejects.toThrow('violates check constraint')
})
test('TXN-16 an expense cannot use an income category', async () => {
  await expect(spend(50, 'Wages')).rejects.toThrow('violates foreign key constraint')
  await expect(run(user, 'addEntry', { ...lunch(), categoryId: id.Wages! })).rejects.toThrow('Choose a category.')
})
test('DBS-08 the server refuses a removed account and a future date, past the form', async () => {
  await run(user, 'removeAccount', { id: id.Cash! })
  await expect(run(user, 'addEntry', lunch())).rejects.toThrow('This account was removed.')
  await expect(run(user, 'addEntry', { ...lunch(), accountId: id.Everyday!, day: '2026-11-23' })).rejects.toThrow('This date is in the future.')
  expect((await ledgerOf(user)).transactions).toEqual([])
})
test('DBS-09 two edits at once do not lose one in silence', async () => {
  await run(user, 'addEntry', lunch())
  const opened = (await ledgerOf(user)).transactions[0] as Transaction
  await run(user, 'editEntry', { ...lunch(), opened, amount: '100' })
  await expect(run(user, 'editEntry', { ...lunch(), opened, amount: '200' })).rejects.toThrow()
  expect((await ledgerOf(user)).transactions).toEqual([expect.objectContaining({ amount: 10_000 })])
})
test('QCK-23, QCK-24 a quick entry is kept as one to check until it is marked', async () => {
  await run(user, 'addEntry', { ...lunch(), toCheck: true })
  const [quick] = (await ledgerOf(user)).transactions
  expect(quick!.to_check).toBe(true)
  await run(user, 'markCorrect', { id: quick!.id })
  expect((await ledgerOf(user)).transactions).toEqual([{ ...quick, to_check: false }])
})
test('NOT-32 logging an expense removes the mark of a day without spending', async () => {
  await run(user, 'noSpendingToday', {})
  await run(user, 'noSpendingToday', {})
  expect((await ledgerOf(user)).no_spend_days).toEqual([{ day: TODAY }])
  await run(user, 'addEntry', lunch())
  expect((await ledgerOf(user)).no_spend_days).toEqual([])
})
test('TXN-37 the Log again list is saved in its own order', async () => {
  const items = ['BTS', 'Lunch', 'Iced tea'].map((name) => ({ name, categoryId: id.Food!, amount: '45' }))
  await run(user, 'saveLogAgain', { opened: [], items })
  await run(user, 'saveLogAgain', { opened: (await ledgerOf(user)).quick_items, items: items.slice(1).toReversed() })
  expect((await ledgerOf(user)).quick_items).toEqual([1, 2].map((position) => ({ position, name: ['Iced tea', 'Lunch'][position - 1], category_id: id.Food, amount: 4500 })))
})
test('LON-01 and LON-08 a loan is saved, and two repayments at once cannot go past what is owed', async () => {
  await run(user, 'addLoan', { direction: 'lent', person: 'Fah', amount: '300', reason: 'Taxi', dueOn: '2026-12-01', accountId: id.Cash!, day: TODAY })
  const { loans, transactions } = await ledgerOf(user)
  expect(loans).toMatchObject([{ person: 'Fah', reason: 'Taxi', due_on: '2026-12-01' }])
  expect(transactions).toMatchObject([{ kind: 'loan_out', amount: 30_000, loan_id: loans[0]!.id }])
  const repay = () => run(user, 'repayLoan', { id: loans[0]!.id, amount: '200', accountId: id.Cash!, day: TODAY })
  const both = await Promise.allSettled([repay(), repay()])
  expect(both.map((r) => r.status).toSorted()).toEqual(['fulfilled', 'rejected'])
  expect((await ledgerOf(user)).transactions.map((e) => e.amount)).toEqual([30_000, 20_000])
})
test('LON-11, LON-13 a loan, its entries and their names change and go together', async () => {
  const moved = (name: string, kind: string, amount: number) => ({ op: 'insert' as const, table: 'transactions' as const, refs: { loan_id: 'l' }, rows: [{ happened_on: TODAY, name, kind, amount, account_id: id.Cash }] })
  await apply(user, [
    { op: 'insert', table: 'loans', ref: 'l', rows: [{ direction: 'lent', person: 'Mint' }] },
    moved('Lent to Mint', 'loan_out', 300),
    moved('Mint paid back', 'loan_in', 100),
  ])
  const { loans, transactions } = await ledgerOf(user)
  const [start, repayment] = transactions
  const form = { opened: loans[0]!, start: start!, person: 'Min', reason: '', amount: '200', accountId: id.Cash! }
  await run(user, 'editLoan', form)
  await run(user, 'editRepayment', { opened: { ...repayment!, name: 'Min paid back' }, amount: '200', accountId: id.Cash! })
  expect((await ledgerOf(user)).transactions.map((e) => [e.name, e.amount])).toEqual([['Lent to Min', 20_000], ['Min paid back', 20_000]])
  await expect(run(user, 'editLoan', form)).rejects.toThrow('changed_elsewhere')
  await run(user, 'deleteEntry', { id: start!.id })
  expect(await ledgerOf(user)).toMatchObject({ loans: [], transactions: [] })
})
test('DBS-10 a save that is tried again is saved once', async () => {
  const lunches = async (of: string) => (await ledgerOf(of)).transactions.length
  const request = randomUUID()
  const change: Change = { op: 'insert', table: 'no_spend_days', rows: [{ day: TODAY }] }
  const both = await Promise.all([apply(user, [change], request), apply(user, [change], request)])
  expect(both.map((answer) => answer === null).sort()).toEqual([false, true])
  // a refused save can be tried again with the same id
  const other = randomUUID()
  const entry = (kind: string) => [{ op: 'insert', table: 'transactions', rows: [{ happened_on: TODAY, name: 'Lunch', kind, amount: 50, account_id: id.Cash, category_id: id.Food }] }] as Change[]
  await expect(apply(user, entry('income'), other)).rejects.toThrow('violates')
  await apply(user, entry('expense'), other)
  expect(await lunches(user)).toBe(1)
  // asking whether it was saved answers yes or no, and saves nothing
  const ask = [checkBalance(0, 0)]
  expect(await apply(user, ask, request)).toBeNull()
  const never = randomUUID()
  await expect(apply(user, ask, never)).rejects.toThrow('changed_elsewhere')
  await expect(apply(user, ask, never)).rejects.toThrow('changed_elsewhere')
  // the ids of somebody else do not matter
  const friend = await newUser()
  expect(await apply(friend, [change], request)).not.toBeNull()
  await expect(as(user, 'select * from private.saved_requests')).rejects.toThrow('permission denied')
})
