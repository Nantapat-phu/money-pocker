import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import * as commands from '@/domain/commands/accounts'
import { GONE } from '@/domain/commands/find'
import { accountDays } from '@/domain/ledger/accounts'
import { accountBalances, totalBalance, totalOf } from '@/domain/ledger/ledger'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, entry, november, refusal, TODAY } from '../../../support/november'

const nov = november()
const { Everyday, Wallet, Cash } = ACCOUNT
const CARD = ACCOUNT['Credit card']
const balance = (ledger: Ledger, id: number) => accountBalances(ledger).get(id)! / B
const adjust = (ledger: Ledger, id: number, real: string) => applyChanges(ledger, commands.adjustBalance(ledger, { id, balance: real }, TODAY))
const emptyCash = adjust(nov, Cash, '0')
const without = (ledger: Ledger, id: number) => applyChanges(ledger, commands.removeAccount(ledger, { id }, TODAY))

describe('adding', () => {
  const account = { name: 'Savings', kind: 'bank', bank: 'SCB', balance: '1,000' }
  const card = { name: 'Campus card', last4: '1234', colour: 'grey', accountId: Everyday }
  const creditCard = { name: 'Second card', last4: '1234', billDay: 5 }
  test('ACC-04 the starting balance is not income', () => {
    const after = applyChanges(nov, commands.addAccount(nov, account))
    expect((totalBalance(after) - totalBalance(nov)) / B).toBe(1000)
    expect(after.transactions).toEqual(nov.transactions)
  })
  test('ACC-05 a debit card has no balance of its own', () => {
    const after = applyChanges(nov, commands.addCard(nov, card))
    expect(after.cards.at(-1)).toMatchObject({ name: 'Campus card', account_id: Everyday })
    expect(totalBalance(after)).toBe(3481 * B)
  })
  test('ACC-08 two active accounts cannot share a name', () => {
    expect(refusal(() => commands.addAccount(nov, { ...account, name: ' everyday ' }))).toBe('You already have an account with this name.')
    expect(refusal(() => commands.addCreditCard(nov, { ...creditCard, name: 'WALLET' }))).toBe('You already have an account with this name.')
  })
  test('ACC-11 the last 4 digits must be exactly 4 digits', () => {
    const refused = (last4: string) => refusal(() => commands.addCard(nov, { ...card, last4 })) !== null
    expect(['123', '12345', '12a4', '0123'].map(refused)).toEqual([true, true, true, false])
    expect(applyChanges(nov, commands.addCard(nov, { ...card, last4: '0123' })).cards.at(-1)!.last4).toBe('0123')
  })
  test('ACC-12 and ACC-13 a credit card needs a bill day from 1 to 31', () => {
    const refused = (billDay: unknown) => refusal(() => commands.addCreditCard(nov, { ...creditCard, billDay: billDay as number })) !== null
    expect(['', 0, 1, 31, 32].map(refused)).toEqual([true, true, false, false, true])
  })
  test('a card cannot be linked to a credit card', () => {
    expect(refusal(() => commands.addCard(nov, { ...card, accountId: CARD }))).not.toBeNull()
  })
})

describe('changing', () => {
  const wallet = nov.accounts[1]!
  test('ACC-07 a new name keeps the balance', () => {
    const after = applyChanges(nov, commands.editAccount(nov, { opened: wallet, name: 'Daily wallet', bank: 'TrueMoney', last4: '', billDay: null }))
    expect([after.accounts[1]!.name, balance(after, Wallet)]).toEqual(['Daily wallet', 411])
  })
  test('an account may keep its own name', () => {
    expect(refusal(() => commands.editAccount(nov, { opened: wallet, name: 'wallet', bank: '', last4: '', billDay: null }))).toBeNull()
  })
  test('ACC-09 there is always one main account', () => {
    const after = applyChanges(nov, commands.makeMain(nov, { id: Wallet }))
    expect(after.accounts.filter((a) => a.is_main).map((a) => a.name)).toEqual(['Wallet'])
    expect(refusal(() => commands.makeMain(nov, { id: CARD }))).not.toBeNull()
  })
})

describe('adjusting the balance', () => {
  test.each([
    ['ACC-28 down', Everyday, '3,200', -130, 3200],
    ['ACC-29 up', Wallet, '450', 39, 450],
    ['ACC-31 to 0', Cash, '0', -380, 0],
  ])('%s records the difference', (_, id, real, difference, after) => {
    const next = adjust(nov, id, real)
    expect(next.transactions.at(-1)).toMatchObject({ kind: 'adjustment', amount: difference * B, account_id: id, category_id: null })
    expect(balance(next, id)).toBe(after)
    expect([totalOf(next.transactions, 'income'), totalOf(next.transactions, 'expense')]).toEqual([12_500 * B, 9_499 * B])
  })
  test('ACC-30 the same balance records nothing', () => {
    expect(refusal(() => adjust(nov, Wallet, '411'))).toBe('It already matches.')
  })
  test('a credit card is typed as what is owed', () => {
    expect(balance(adjust(nov, CARD, '700'), CARD)).toBe(-700)
  })
})

describe('removing', () => {
  test('ACC-17 and ACC-18 an account that holds or owes money cannot be removed', () => {
    expect(refusal(() => without(nov, Cash))).toBe('There is still {amount} in it. Transfer it to another account, or adjust the balance to 0.')
    const below = { ...emptyCash, transactions: [...emptyCash.transactions, entry({ account_id: Cash, amount: 50 * B })] }
    expect(refusal(() => without(below, Cash))).not.toBeNull()
  })
  test('ACC-20 a removed account keeps its past', () => {
    const after = without(emptyCash, Cash)
    expect(after.accounts.find((a) => a.id === Cash)!.removed_at).not.toBeNull()
    expect(after.transactions).toEqual(emptyCash.transactions)
  })
  test('ACC-22 the main account cannot be removed', () => {
    expect(refusal(() => without(adjust(nov, Everyday, '0'), Everyday))).toBe('This is your main account. Choose another main account first.')
  })
  test('SUB-22 a plan that was paid from it still says so, so it can ask for another one', () => {
    const ledger = { ...emptyCash, bills: emptyCash.bills.map((b) => ({ ...b, account_id: Cash })) }
    expect(without(ledger, Cash).bills.map((b) => b.account_id)).toEqual([Cash, Cash])
  })
  test('ACC-23 and ACC-24 bringing it back asks for a new name when the old one is taken', () => {
    const gone = without(emptyCash, Cash)
    const back = (ledger: Ledger, name: string) => applyChanges(ledger, commands.bringBack(ledger, { id: Cash, name }))
    expect(back(gone, 'Cash').accounts.find((a) => a.id === Cash)!.removed_at).toBeNull()
    const taken = applyChanges(gone, commands.addAccount(gone, { name: 'Cash', kind: 'cash', bank: '', balance: '' }))
    expect(refusal(() => back(taken, 'Cash'))).toBe('You already have an account with this name.')
    expect(back(taken, 'Old cash').accounts.filter((a) => !a.removed_at).map((a) => a.name)).toContain('Old cash')
  })
  test('ACC-27 money never disappears with a removed account', () => {
    const gone = without(emptyCash, Cash)
    const old = gone.transactions.find((t) => t.account_id === Cash && t.kind === 'expense' && t.amount >= 50 * B)!
    const changed = { ...gone, transactions: gone.transactions.map((t) => (t === old ? { ...t, amount: t.amount - 10 * B } : t)) }
    expect(balance(changed, Cash)).toBe(10)
    expect(totalBalance(changed) - totalBalance(gone)).toBe(10 * B)
  })
})

describe('paying a credit card', () => {
  const PAY = { id: CARD, owed: 640 * B, from: Everyday }
  const paid = applyChanges(nov, commands.payCreditCard(nov, PAY, TODAY))
  test('is a transfer from the main account, not spending', () => {
    expect([balance(paid, CARD), balance(paid, Everyday), totalBalance(paid) / B]).toEqual([0, 2690, 3481])
    expect(totalOf(paid.transactions, 'expense')).toBe(9_499 * B)
    expect(refusal(() => commands.payCreditCard(paid, PAY, TODAY))).toBe('Nothing to pay.')
  })
  test('is refused when the button said another amount or account', () => {
    expect(refusal(() => commands.payCreditCard(nov, { ...PAY, owed: 500 * B }, TODAY))).toBe(GONE)
    expect(refusal(() => commands.payCreditCard(nov, { ...PAY, from: Wallet }, TODAY))).toBe(GONE)
  })
  test('CAL-15 pays only what is late, when that is what the button said', () => {
    const more = { ...nov, transactions: [...nov.transactions, entry({ id: 900, amount: 1000 * B, happened_on: '2026-12-10', account_id: CARD })] }
    expect(balance(applyChanges(more, commands.payCreditCard(more, PAY, '2026-12-11')), CARD)).toBe(-1000)
    expect(balance(applyChanges(more, commands.payCreditCard(more, { ...PAY, owed: 1640 * B }, '2026-12-11')), CARD)).toBe(0)
  })
  test('can be undone', () => {
    const undone = applyChanges(paid, commands.undoCardPayment(paid, { id: paid.transactions.at(-1)!.id }))
    expect(balance(undone, CARD)).toBe(-640)
    expect(refusal(() => commands.undoCardPayment(nov, { id: 1 }))).not.toBeNull()
  })
})

test('the balance of one account, day by day', () => {
  const days = accountDays(nov, Wallet, { start: '2026-11-01', end: TODAY })
  expect(days).toHaveLength(22)
  expect(days.at(-1)).toEqual({ day: TODAY, balance: 411 * B })
})
