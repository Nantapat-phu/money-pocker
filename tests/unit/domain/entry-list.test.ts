import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { editEntry, deleteEntry } from '@/domain/commands/entries'
import { ALL_ENTRIES, listEntries, type EntryFilter } from '@/domain/ledger/entry-list'
import { accountBalances, entriesIn, spendingByCategory, totalBalance, totalOf, wantsAndNeeds } from '@/domain/ledger/ledger'
import { periodNamed } from '@/domain/periods'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, CATEGORY, november, TODAY } from '../../support/november'

const nov = november()
const NOVEMBER = periodNamed('2026-11-01')
const list = (filter: Partial<EntryFilter> = {}, ledger: Ledger = nov) => listEntries(ledger, NOVEMBER, { ...ALL_ENTRIES, ...filter }, TODAY)
const totalSpent = (found: ReturnType<typeof list>) => found.total / B

describe('the list of a month', () => {
  test('without a filter it has every entry, the newest first', () => {
    const { entries, total, isFiltered } = list()
    expect([entries.length, total, isFiltered]).toEqual([57, 9_499 * B, false])
    expect(entries.map((e) => e.happened_on)).toEqual(entries.map((e) => e.happened_on).toSorted().reverse())
  })
  test('TXN-28 filters by category and account work together', () => {
    const drinks = list({ categoryId: CATEGORY.Drinks })
    expect([drinks.entries.length, totalSpent(drinks)]).toEqual([9, 390])
    const cash = list({ categoryId: CATEGORY.Drinks, accountId: ACCOUNT.Cash })
    expect([cash.entries.length, totalSpent(cash)]).toEqual([7, 276])
  })
  test('TXN-29 an account has the transfers on both sides', () => {
    const { entries } = list({ accountId: ACCOUNT.Cash })
    expect(entries).toHaveLength(14)
    expect(entries.filter((e) => e.kind === 'transfer')).toHaveLength(2)
  })
  test('TXN-30 search ignores capital letters', () => {
    expect(list({ search: ' bts ' }).entries).toHaveLength(7)
  })
  test('TXN-44 search finds a note', () => {
    const transactions = nov.transactions.map((e) => (e.name === 'Groceries' && e.happened_on === '2026-11-21' ? { ...e, note: 'Eggs and rice, enough for a week' } : e))
    expect(list({ search: 'Enough for' }, { ...nov, transactions }).entries.map((e) => e.name)).toEqual(['Groceries'])
  })
  test('THA-15 search finds part of a Thai name', () => {
    const transactions = nov.transactions.map((e, i) => (i ? e : { ...e, name: 'ข้าวมันไก่' }))
    expect(list({ search: 'มันไก่' }, { ...nov, transactions }).entries).toHaveLength(1)
  })
  test('search also looks at the category and the account, in the words on the screen', () => {
    expect(list({ search: 'drinks' }).entries).toHaveLength(9)
    const search = (text: string) => listEntries(nov, NOVEMBER, { ...ALL_ENTRIES, search: text }, TODAY, { name: (name) => (name === 'Drinks' ? 'เครื่องดื่ม' : name), entry: (e) => (e.loan_id ? 'ยืม' : e.name) }).entries
    expect(search('เครื่องดื่ม')).toHaveLength(9)
    expect(search('ยืม').every((e) => e.loan_id)).toBe(true)
    expect(search('ยืม').length).toBeGreaterThan(0)
  })
  test('the types add up to the whole month', () => {
    const [want, need, income, transfer] = (['want', 'need', 'income', 'transfer'] as const).map((type) => list({ type }))
    expect(totalSpent(want!) + totalSpent(need!)).toBe(9_499)
    expect(totalSpent(income!)).toBe(12_500)
    expect(transfer!.entries.every((e) => e.kind === 'transfer')).toBe(true)
    expect(transfer!.categories).toEqual([])
  })
  test('categories are listed with the most spent first, and choosing one keeps the others', () => {
    const { categories } = list({ categoryId: CATEGORY.Drinks })
    expect(categories.slice(0, 3).map((c) => [c.category.name, c.total / B])).toEqual([['Food', 2_420], ['Rent', 1_500], ['Installments', 1_500]])
  })
})
describe('weeks', () => {
  const weeks = (ledger: Ledger) => list({}, ledger).weeks.map((week) => [week.start.slice(8), week.end.slice(8), week.total / B])
  test('TXN-31 weeks run Monday to Sunday and Week 1 is the start of the month', () => {
    expect(weeks(nov)).toEqual([['01', '01', 1500], ['02', '08', 4105], ['09', '15', 1895], ['16', '22', 1999]])
  })
  test('TXN-32 weeks follow the week start setting', () => {
    expect(weeks({ ...nov, profile: { ...nov.profile, week_start_day: 0 } })).toEqual([['01', '07', 4715], ['08', '14', 2595], ['15', '21', 1965], ['22', '28', 224]])
  })
  test('TXN-33 a week has its own entries, total and categories', () => {
    const week = list({ week: '2026-11-16' })
    expect([week.entries.length, totalSpent(week)]).toEqual([17, 1_999])
    expect(week.categories.reduce((sum, c) => sum + c.total, 0)).toBe(1_999 * B)
  })
})
describe('changing an entry', () => {
  const named = (name: string, day?: string) => nov.transactions.find((e) => e.name === name && (!day || e.happened_on === day))!
  const change = (opened: ReturnType<typeof named>, changed: object) =>
    applyChanges(nov, editEntry(nov, {
      opened, kind: opened.kind, amount: String(opened.amount / B), name: opened.name, categoryId: opened.category_id, accountId: opened.account_id, toAccountId: opened.to_account_id,
      day: opened.happened_on, note: '', ...changed,
    }, TODAY)) // prettier-ignore
  const balances = (ledger: Ledger) => Object.fromEntries(Object.entries(ACCOUNT).map(([name, id]) => [name, accountBalances(ledger).get(id)! / B]))
  const month = (ledger: Ledger, day = '2026-11-01') => entriesIn(ledger.transactions, periodNamed(day))

  test('TXN-20 the account moves the money between accounts', () => {
    const after = change(named('Chicken rice', TODAY), { accountId: ACCOUNT.Cash })
    expect(balances(after)).toMatchObject({ Wallet: 476, Cash: 315 })
    expect(totalBalance(after)).toBe(3_481 * B)
  })
  test('TXN-21 the date moves the spending to another month', () => {
    const after = change(named('Groceries', '2026-11-21'), { day: '2026-10-21' })
    expect([totalOf(month(after), 'expense'), totalOf(month(after, '2026-10-01'), 'expense')]).toEqual([9_309 * B, 190 * B])
    expect(totalBalance(after)).toBe(3_481 * B)
  })
  test('TXN-22 the category moves the spending between categories', () => {
    const after = change(named('Shoes'), { categoryId: CATEGORY['Personal care'] })
    const spent = spendingByCategory(month(after))
    expect([spent.get(CATEGORY.Shopping!), spent.get(CATEGORY['Personal care']!)]).toEqual([115 * B, 705 * B])
    expect(wantsAndNeeds(month(after), after.categories)).toEqual({ want: 1_404 * B, need: 8_095 * B })
  })
  test('TXN-23, TXN-27 a transfer changes both accounts, and deleting it undoes both', () => {
    const topUp = named('Top up wallet', '2026-11-20')
    expect(balances(change(topUp, { amount: '300' }))).toMatchObject({ Everyday: 3_430, Wallet: 311 })
    const without = applyChanges(nov, deleteEntry(nov, { id: topUp.id }))
    expect(balances(without)).toMatchObject({ Everyday: 3_730, Wallet: 11 })
    expect(totalBalance(without)).toBe(3_481 * B)
  })
})
