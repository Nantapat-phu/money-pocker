import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import * as commands from '@/domain/commands/entries'
import { accountBalances, entriesIn, spendingByCategory, totalBalance, totalOf, wantsAndNeeds } from '@/domain/ledger/ledger'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, CATEGORY, november, refusal, TODAY } from '../../../support/november'

const nov = november()
const { Drinks, Food, Shopping, Wages } = CATEGORY as Record<string, number>
const LUNCH = { kind: 'expense', amount: '75', name: 'Lunch', categoryId: Food, accountId: ACCOUNT.Cash, day: '2026-11-21', note: 'with friends' }
const MOVE = { kind: 'transfer', amount: '100', name: '', accountId: ACCOUNT.Everyday, toAccountId: ACCOUNT.Cash, day: TODAY, note: '' }
const add = (changed: object = {}, ledger = nov) => applyChanges(ledger, commands.addEntry(ledger, { ...LUNCH, ...changed }, TODAY))
const added = (changed?: object) => add(changed).transactions.at(-1)!
const named = (name: string, day?: string) => nov.transactions.find((t) => t.name === name && (!day || t.happened_on === day))!
const edit = (opened: Ledger['transactions'][number], changed: object, ledger = nov) => {
  const form = { kind: opened.kind, amount: String(opened.amount / B), name: opened.name, categoryId: opened.category_id, accountId: opened.account_id, toAccountId: opened.to_account_id, day: opened.happened_on, note: opened.note ?? '' }
  return applyChanges(ledger, commands.editEntry(ledger, { ...form, opened, ...changed }, TODAY))
}
const month = (ledger: Ledger, start = '2026-11-01', end = TODAY) => entriesIn(ledger.transactions, { start, end })
const balances = (ledger: Ledger) => Object.fromEntries(Object.entries(ACCOUNT).map(([name, id]) => [name, accountBalances(ledger).get(id)! / B]))

describe('adding', () => {
  test('TXN-02 an expense keeps every field that was typed', () => {
    expect(added()).toMatchObject({ kind: 'expense', name: 'Lunch', amount: 75 * B, category_id: Food, account_id: ACCOUNT.Cash, happened_on: '2026-11-21', note: 'with friends', to_check: false })
    expect(balances(add()).Cash).toBe(305)
  })
  test('TXN-03 income adds to the account', () => {
    const ledger = add({ kind: 'income', amount: '500', name: 'Gift', categoryId: CATEGORY.Gift, accountId: ACCOUNT.Wallet, day: TODAY })
    expect(balances(ledger).Wallet).toBe(911)
    expect(totalOf(month(ledger), 'income')).toBe(13_000 * B)
  })
  test('TXN-04 an empty name becomes the category name', () => {
    expect(['', '   '].map((name) => added({ name, categoryId: Drinks }).name)).toEqual(['Drinks', 'Drinks'])
  })
  test('TXN-05 a transfer with no name is called Transfer', () => {
    const ledger = add(MOVE)
    expect(ledger.transactions.at(-1)).toMatchObject({ name: 'Transfer', kind: 'transfer', to_account_id: ACCOUNT.Cash, category_id: null })
    expect([totalBalance(ledger), balances(ledger).Cash]).toEqual([totalBalance(nov), 480])
  })
  test('ACC-32 a transfer needs two different accounts', () => {
    expect(refusal(() => add({ ...MOVE, toAccountId: ACCOUNT.Everyday }))).toBe('Choose two different accounts.')
  })
  test('ACC-26 no new entry can use a removed account', () => {
    const accounts = nov.accounts.map((a) => (a.id === ACCOUNT.Cash ? { ...a, removed_at: '2026-11-20T12:00:00+07:00' } : a))
    const ledger = { ...nov, accounts }
    expect(refusal(() => add({ amount: '50' }, ledger))).toContain('This account was removed.')
    expect(refusal(() => add(MOVE, ledger))).toContain('This account was removed.')
  })
  test('TXN-06, TXN-08, TXN-09 an amount that is not one is refused, never rounded', () => {
    for (const amount of ['', '0', '0.00', '-5', 'abc', '12.3.4']) expect(refusal(() => add({ amount })), amount).toBe('Enter an amount above 0.')
    expect(refusal(() => add({ amount: '12.345' }))).toBe('Use up to 2 decimals.')
    expect(refusal(() => add({ amount: '10,000,000,000' }))).toBe('The largest amount is 9,999,999,999.99.')
    expect(added({ amount: '9,999,999,999.99' }).amount).toBe(999_999_999_999)
  })
  test('TXN-07 normal ways of typing an amount are accepted', () => {
    expect(['0.01', '62.5', '1,290.50'].map((amount) => added({ amount }).amount)).toEqual([1, 6250, 129_050])
  })
  test('TXN-11 an entry cannot be dated in the future', () => {
    expect(refusal(() => add({ day: '2026-11-22' }))).toBeNull()
    expect(refusal(() => add({ day: '2026-11-23' }))).toBe('This date is in the future. Choose today or a day before.')
    expect(refusal(() => add({ day: '2026-02-31' }))).toBe('Choose a date.')
  })
  test('TXN-12 a name can have 120 characters and a note 500', () => {
    expect(refusal(() => add({ name: 'ก'.repeat(120), note: 'ก'.repeat(500) }))).toBeNull()
    expect(refusal(() => add({ name: 'ก'.repeat(121) }))).toBe('Use up to {max} characters.')
    expect(refusal(() => add({ note: 'ก'.repeat(501) }))).toBe('Use up to {max} characters.')
  })
  test('the category has to fit the kind, and cannot be a hidden one', () => {
    expect(refusal(() => add({ categoryId: Wages }))).toBe('Choose a category.')
    expect(refusal(() => add({ categoryId: null }))).toBe('Choose a category.')
    const categories = nov.categories.map((c) => (c.id === Food ? { ...c, is_hidden: true } : c))
    expect(refusal(() => add({}, { ...nov, categories }))).toBe('Choose a category.')
    // an old entry can stay in a category that was hidden later
    expect(refusal(() => edit(named('Groceries', '2026-11-21'), { amount: '290' }, { ...nov, categories }))).toBeNull()
  })
})

describe('changing', () => {
  test('TXN-19 editing an amount updates every number that uses it', () => {
    const ledger = edit(named('Groceries', '2026-11-21'), { amount: '290' })
    expect([balances(ledger).Everyday, totalBalance(ledger) / B, spendingByCategory(month(ledger)).get(Food!)! / B, totalOf(month(ledger), 'expense') / B]).toEqual([3230, 3381, 2520, 9599])
  })
  test('TXN-20 editing the account moves the money between accounts', () => {
    const ledger = edit(named('Chicken rice', TODAY), { accountId: ACCOUNT.Cash })
    expect([balances(ledger).Wallet, balances(ledger).Cash, totalBalance(ledger) / B]).toEqual([476, 315, 3481])
  })
  test('TXN-21 editing the date moves the spending to another month', () => {
    const ledger = edit(named('Groceries', '2026-11-21'), { day: '2026-10-21' })
    expect([totalOf(month(ledger), 'expense') / B, totalOf(month(ledger, '2026-10-01', '2026-10-31'), 'expense') / B, totalBalance(ledger) / B]).toEqual([9309, 190, 3481])
  })
  test('TXN-22 editing the category moves the spending between categories', () => {
    const ledger = edit(named('Shoes'), { categoryId: CATEGORY['Personal care'] })
    const spent = spendingByCategory(month(ledger))
    const { want, need } = wantsAndNeeds(month(ledger), ledger.categories)
    expect([spent.get(Shopping!), spent.get(CATEGORY['Personal care']!), want, need].map((n) => n! / B)).toEqual([115, 705, 1404, 8095])
  })
  test('TXN-23 editing a transfer changes both accounts', () => {
    const ledger = edit(named('Top up wallet', '2026-11-20'), { amount: '300' })
    expect([balances(ledger).Everyday, balances(ledger).Wallet, totalBalance(ledger) / B]).toEqual([3430, 311, 3481])
  })
  test('TXN-24 the kind can change, together with what belongs to it', () => {
    const rent = named('Rent')
    expect(refusal(() => edit(rent, { kind: 'income' }))).toBe('Choose a category.')
    const income = edit(rent, { kind: 'income', categoryId: Wages }).transactions.find((t) => t.id === rent.id)
    expect(income).toMatchObject({ kind: 'income', category_id: Wages, bill_id: null, due_on: null })
    expect(edit(rent, { kind: 'transfer', toAccountId: ACCOUNT.Cash }).transactions.find((t) => t.id === rent.id)).toMatchObject({ kind: 'transfer', category_id: null, to_account_id: ACCOUNT.Cash, bill_id: null })
  })
  test('INS-09 a payment stays with its plan when only its amount changes', () => {
    const rent = named('Rent')
    expect(edit(rent, { amount: '1600' }).transactions.find((t) => t.id === rent.id)).toMatchObject({ amount: 1600 * B, bill_id: 1, due_on: '2026-11-01' })
  })
  test('an entry on an account that was removed later can still be corrected', () => {
    const accounts = nov.accounts.map((a) => (a.id === ACCOUNT.Cash ? { ...a, removed_at: '2026-11-22T12:00:00+07:00' } : a))
    const coffee = nov.transactions.find((t) => t.account_id === ACCOUNT.Cash && t.kind === 'expense')!
    expect(refusal(() => edit(coffee, { amount: '10' }, { ...nov, accounts }))).toBeNull()
    expect(refusal(() => edit(named('Rent'), { accountId: ACCOUNT.Cash }, { ...nov, accounts }))).toContain('This account was removed.')
  })
  test('money that was lent or adjusted has its own way of changing', () => {
    expect(refusal(() => edit(nov.transactions.find((t) => t.kind === 'loan_out')!, { kind: 'expense', categoryId: Food }))).toBe('This entry cannot be changed here.')
  })
  test('TXN-26 deleting gives the money back to the account', () => {
    const ledger = applyChanges(nov, commands.deleteEntry(nov, { id: named('Cinema with friends').id }))
    expect([balances(ledger).Everyday, spendingByCategory(month(ledger)).get(CATEGORY.Entertainment!)! / B, totalOf(month(ledger), 'expense') / B]).toEqual([3600, 350, 9229])
  })
  test('TXN-27 deleting a transfer undoes both sides', () => {
    const ledger = applyChanges(nov, commands.deleteEntry(nov, { id: named('Top up wallet', '2026-11-20').id }))
    expect([balances(ledger).Everyday, balances(ledger).Wallet, totalBalance(ledger) / B]).toEqual([3730, 11, 3481])
  })
})

describe('to check later', () => {
  const quick = add({ toCheck: true })
  const { id } = quick.transactions.at(-1)!
  test('QCK-23 a quick entry counts at once and waits to be checked', () => {
    expect(quick.transactions.at(-1)!.to_check).toBe(true)
    expect(balances(quick).Cash).toBe(305)
  })
  test('QCK-24 marking it as correct changes nothing else', () => {
    const checked = applyChanges(quick, commands.markCorrect(quick, { id }))
    expect(checked.transactions.at(-1)).toEqual({ ...quick.transactions.at(-1), to_check: false })
  })
  test('QCK-25 editing an entry also counts as checking it', () => {
    expect(edit(quick.transactions.at(-1)!, { amount: '60' }, quick).transactions.at(-1)).toMatchObject({ amount: 60 * B, to_check: false })
  })
})

describe('a day without spending', () => {
  const early = { ...nov, transactions: nov.transactions.filter((t) => t.happened_on < TODAY) }
  const marked = applyChanges(early, commands.noSpendingToday(early, {}, TODAY))
  test('NOT-30 it can be marked, once', () => {
    expect(marked.no_spend_days).toEqual([{ day: TODAY }])
    expect(commands.noSpendingToday(marked, {}, TODAY)).toEqual([])
  })
  test('NOT-31 a day with spending cannot be marked', () => {
    expect(refusal(() => commands.noSpendingToday(nov, {}, TODAY))).toBe('Today already has {count} entries, so it is not a no-spending day.')
  })
  test('NOT-32 logging an expense later removes the mark', () => {
    expect(add({ day: TODAY }, marked).no_spend_days).toEqual([])
    expect(add({ day: '2026-11-21' }, marked).no_spend_days).toHaveLength(1)
    expect(add({ ...MOVE }, marked).no_spend_days).toHaveLength(1)
    expect(edit(named('Shoes'), { day: TODAY }, marked).no_spend_days).toEqual([])
  })
})

describe('Log again', () => {
  const item = { name: 'Iced tea', categoryId: Drinks!, amount: '45' }
  const save = (items: object[], ledger = nov) => applyChanges(ledger, commands.saveLogAgain(ledger, { opened: ledger.quick_items, items: items as (typeof item)[] }))
  test('TXN-37 it holds at most 5 items, in the order of the list', () => {
    const five = save(['a', 'b', 'c', 'd', 'e'].map((name) => ({ ...item, name })))
    expect(five.quick_items.map((q) => [q.position, q.name])).toEqual([[1, 'a'], [2, 'b'], [3, 'c'], [4, 'd'], [5, 'e']])
    expect(refusal(() => save(Array(6).fill(item)))).toBe('Up to {max} are allowed.')
    expect(save([item], five).quick_items).toEqual([{ position: 1, name: 'Iced tea', category_id: Drinks, amount: 45 * B }])
  })
  test('a list that was changed on another device in the meantime is not replaced', () => {
    expect(refusal(() => commands.saveLogAgain(save([item]), { opened: [], items: [item] }))).toContain('This was changed or deleted somewhere else.')
  })
  test('TXN-39 an item needs a name and an amount', () => {
    for (const wrong of [{ name: ' ' }, { amount: '' }, { amount: '0' }]) expect(refusal(() => save([{ ...item, ...wrong }]))).toBe('Every item needs a name and an amount.')
  })
})
