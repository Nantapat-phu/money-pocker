import { describe, expect, test } from 'vitest'
import { todayInThailand } from '@/domain/dates'
import { accountBalances, belowZero, dailyBalances, entriesIn, spendingByCategory, totalBalance, totalOf, wantsAndNeeds } from '@/domain/ledger/ledger'
import { periodOf } from '@/domain/periods'
import type { Ledger, Transaction } from '@/domain/types'
import { ACCOUNT, B, CATEGORY, entry, november } from '../../support/november'

const NOV = periodOf('2026-11-22')
const plus = (ledger: Ledger, ...entries: Partial<Transaction>[]): Ledger => ({ ...ledger, transactions: [...ledger.transactions, ...entries.map(entry)] })
/** How much each account and total moved between two ledgers, in baht. */
function moved(before: Ledger, after: Ledger) {
  const [a, b] = [accountBalances(before), accountBalances(after)]
  const by = (name: keyof typeof ACCOUNT) => (b.get(ACCOUNT[name])! - a.get(ACCOUNT[name])!) / B
  const of = (kind: 'income' | 'expense') => (totalOf(after.transactions, kind) - totalOf(before.transactions, kind)) / B
  return { everyday: by('Everyday'), wallet: by('Wallet'), cash: by('Cash'), card: by('Credit card'), total: (totalBalance(after) - totalBalance(before)) / B, income: of('income'), spending: of('expense') }
}
const { Everyday, Cash } = ACCOUNT
const card = ACCOUNT['Credit card']
const nov = november()

describe('what counts as income and spending', () => {
  test('LED-01 a transfer', () => {
    const after = plus(nov, { kind: 'transfer', amount: 500 * B, account_id: Everyday, to_account_id: Cash, category_id: null })
    expect(moved(nov, after)).toMatchObject({ everyday: -500, cash: 500, total: 0, income: 0, spending: 0 })
  })
  test('LED-02 money moved to savings', () => {
    const savings = 99
    const before = { ...nov, accounts: [...nov.accounts, { ...nov.accounts[0]!, id: savings, name: 'Savings', opening_balance: 0 }] }
    const after = plus(before, { kind: 'transfer', amount: 1_000 * B, account_id: Everyday, to_account_id: savings, category_id: null })
    expect(accountBalances(after).get(savings)).toBe(1_000 * B)
    expect(moved(before, after)).toMatchObject({ everyday: -1_000, total: 0, income: 0, spending: 0 })
  })
  test('LED-03 an adjustment', () => {
    const adjust = { kind: 'adjustment' as const, category_id: null }
    const after = plus(nov, { ...adjust, amount: -130 * B }, { ...adjust, amount: 85 * B, account_id: Cash })
    expect(moved(nov, after)).toMatchObject({ everyday: -130, cash: 85, total: -45, income: 0, spending: 0 })
  })
  test('LED-04 a credit card purchase', () => {
    const after = plus(nov, { happened_on: '2026-11-18', amount: 575 * B, account_id: card, category_id: CATEGORY.Shopping })
    expect(moved(nov, after)).toMatchObject({ everyday: 0, card: -575, spending: 575 })
  })
  test('LED-05 and LED-06 paying the card bill, in full or in part', () => {
    const bill = { happened_on: '2026-12-05', kind: 'transfer' as const, account_id: Everyday, to_account_id: card, category_id: null }
    const full = plus(nov, { ...bill, amount: 640 * B })
    expect(accountBalances(full).get(card)).toBe(0)
    expect(moved(nov, full)).toMatchObject({ everyday: -640, spending: 0 })
    expect(accountBalances(plus(nov, { ...bill, amount: 400 * B })).get(card)).toBe(-240 * B)
  })
  test('LED-08 and LED-09 loans and repayments', () => {
    const loan = { category_id: null, loan_id: 1 }
    expect(moved(nov, plus(nov, { ...loan, kind: 'loan_out', amount: 300 * B }, { ...loan, kind: 'loan_in', amount: 500 * B }))).toMatchObject({ everyday: 200, income: 0, spending: 0 })
    expect(moved(nov, plus(nov, { ...loan, kind: 'loan_in', amount: 300 * B, account_id: Cash }, { ...loan, kind: 'loan_out', amount: 200 * B }))).toMatchObject({ everyday: -200, cash: 300, income: 0, spending: 0 })
  })
})

describe('the November sample', () => {
  const entries = entriesIn(nov.transactions, NOV)
  test('ACC-01 and ACC-02 balances', () => {
    expect(Object.fromEntries(accountBalances(nov))).toEqual({ 1: 3330 * B, 2: 411 * B, 3: 380 * B, 4: -640 * B })
    expect(totalBalance(nov)).toBe(3481 * B)
  })
  test('LED-12 totals', () => {
    expect(totalOf(entries, 'income')).toBe(12_500 * B)
    expect(totalOf(entries, 'expense')).toBe(9_499 * B)
    expect(wantsAndNeeds(entries, nov.categories)).toEqual({ want: 1_979 * B, need: 7_520 * B })
  })
  test('LED-13 spending by category', () => {
    const expected = { Food: 2420, Rent: 1500, Installments: 1500, Shopping: 690, Entertainment: 620, Utilities: 580, Transport: 560, Phone: 550, Drinks: 390, Health: 280, Subscriptions: 279, 'Personal care': 130 }
    expect(Object.fromEntries(spendingByCategory(entries))).toEqual(Object.fromEntries(Object.entries(expected).map(([name, v]) => [CATEGORY[name], v * B])))
  })
  test('LED-14 days below zero', () => {
    expect(belowZero(dailyBalances(nov, { start: NOV.start, end: '2026-11-22' }))).toEqual([{ day: '2026-11-18', balance: -100 * B }, { day: '2026-11-19', balance: -335 * B }])
  })
})

describe('the balance at the end of each day', () => {
  const only = (...entries: Partial<Transaction>[]) => ({ accounts: [{ ...nov.accounts[0]!, opening_balance: 0 }], transactions: entries.map(entry) })
  test('LED-15 a day without entries keeps the day before', () => {
    const ledger = only({ happened_on: '2026-11-16', amount: 50 * B }, { happened_on: '2026-11-18', kind: 'income', amount: 100 * B })
    const days = dailyBalances(ledger, { start: '2026-11-16', end: '2026-11-18' })
    expect(days.map((d) => d.balance / B)).toEqual([-50, -50, 50])
    expect(belowZero(days)).toHaveLength(2)
  })
  test('LED-16 the order within a day does not matter', () => {
    const ledger = only({ amount: 100 * B }, { kind: 'income', amount: 100 * B })
    expect(belowZero(dailyBalances(ledger, { start: '2026-11-22', end: '2026-11-22' }))).toEqual([])
  })
  test('LED-17 satang add up exactly', () => {
    const total = (...amounts: number[]) => totalOf(amounts.map((amount) => entry({ amount })), 'expense')
    expect(total(10, 20)).toBe(30)
    expect(total(...Array<number>(100).fill(10))).toBe(10 * B)
  })
})

test('LED-18 today follows Thai time', () => {
  expect(todayInThailand(new Date('2026-11-30T17:00:00Z'))).toBe('2026-12-01')
  expect(todayInThailand(new Date('2026-11-30T16:59:00Z'))).toBe('2026-11-30')
})
test('LED-20 a hidden category still counts', () => {
  const hidden = { ...nov, categories: nov.categories.map((c) => ({ ...c, is_hidden: c.name === 'Shopping' })) }
  const entries = entriesIn(hidden.transactions, NOV)
  expect(totalOf(entries, 'expense')).toBe(9_499 * B)
  expect(spendingByCategory(entries).get(CATEGORY.Shopping!)).toBe(690 * B)
})
