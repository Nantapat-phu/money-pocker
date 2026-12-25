import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { deleteEntry, editAdjustment, editEntry } from '@/domain/commands/entries'
import { addLoan, editLoan, editRepayment, repayLoan } from '@/domain/commands/loans'
import { accountBalances } from '@/domain/ledger/ledger'
import { daysLate, loanStates } from '@/domain/ledger/loans'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, entry, november, refusal, TODAY } from '../../../support/november'

const nov = november()
const PLOY = 3
const ploy = (ledger: Ledger) => loanStates(ledger).find((s) => s.loan.id === PLOY)!
const { loan, start, repayments } = ploy(nov)
const everyday = (ledger: Ledger) => accountBalances(ledger).get(ACCOUNT.Everyday)! / B

describe('a new loan', () => {
  const FAH = { direction: 'lent' as const, person: 'Fah', amount: '150', reason: 'Taxi', dueOn: '2026-12-01', accountId: ACCOUNT.Cash, day: TODAY }
  const add = (changed: object = {}) => applyChanges(nov, addLoan(nov, { ...FAH, ...changed }, TODAY))
  test('LON-01 money lent leaves the account and is not spending', () => {
    const ledger = add()
    expect(loanStates(ledger).at(-1)).toMatchObject({ loan: { direction: 'lent', person: 'Fah', reason: 'Taxi', due_on: '2026-12-01', subscription_id: null }, total: 150 * B, left: 150 * B })
    expect(ledger.transactions.at(-1)).toMatchObject({ kind: 'loan_out', name: 'Lent to Fah', happened_on: TODAY, category_id: null })
    expect(accountBalances(ledger).get(ACCOUNT.Cash)).toBe(230 * B)
  })
  test('LON-02 money borrowed goes the other way round', () => {
    const ledger = add({ direction: 'borrowed', person: 'Bank', amount: '400', accountId: ACCOUNT.Wallet })
    expect(ledger.transactions.at(-1)).toMatchObject({ kind: 'loan_in', name: 'Borrowed from Bank' })
    expect(accountBalances(ledger).get(ACCOUNT.Wallet)).toBe(811 * B)
  })
  test('LON-03 the date and the reason can be left empty, the name and the amount cannot', () => {
    expect(loanStates(add({ dueOn: null, reason: '' })).at(-1)!.loan).toMatchObject({ due_on: null, reason: null })
    expect(refusal(() => add({ person: ' ' }))).toBe('Fill this in.')
    expect(refusal(() => add({ amount: '0' }))).toBe('Enter an amount above 0.')
    expect(refusal(() => add({ direction: 'given' }))).toBe('Choose one.')
  })
  test('it cannot be due back before the day it was lent, or be lent on a day to come', () => {
    expect(refusal(() => add({ dueOn: '2026-11-21' }))).toBe('This is before the day of the loan. Choose a later one.')
    expect(refusal(() => add({ dueOn: '2026-11-21', day: '2026-11-10' }))).toBeNull()
    expect(refusal(() => add({ day: '2026-11-23' }))).toBe('This date is in the future. Choose today or a day before.')
  })
})
describe('late', () => {
  const mint = (ledger: Ledger, today: string) => daysLate(loanStates(ledger).find((s) => s.loan.id === 1)!, today)
  test('LON-09 from the day after its date', () => {
    expect([mint(nov, '2026-11-22'), mint(nov, '2026-11-24'), mint(nov, '2026-11-25')]).toEqual([-2, 0, 1])
  })
  test('LON-10 never when it is settled, or without a date', () => {
    const settled = applyChanges(nov, repayLoan(nov, { id: 1, amount: '300', accountId: ACCOUNT.Everyday, day: '2026-11-23' }, '2026-11-23'))
    expect(mint(settled, '2026-11-30')).toBeNull()
    expect(daysLate(loanStates(nov).find((s) => s.loan.id === 2)!, '2027-11-30')).toBeNull()
  })
})
describe('changing a loan', () => {
  const change = (changed: object, ledger = nov) => applyChanges(ledger, editLoan(ledger, { opened: loan, start: start!, person: 'Ploy', reason: 'Textbooks', amount: '500', accountId: ACCOUNT.Everyday, ...changed }))
  test('LON-11 it cannot be made smaller than what was paid back', () => {
    expect(refusal(() => change({ amount: '150' }))).toBe('{amount} of this is already paid back, so it cannot be less than that.')
    expect(ploy(change({ amount: '400' })).left).toBe(200 * B)
  })
  test('another name also changes the names of its entries', () => {
    const { transactions } = change({ person: 'Praew' })
    expect(transactions.filter((e) => e.loan_id === PLOY).map((e) => e.name)).toEqual(['Borrowed from Praew', 'Paid back Praew'])
  })
  test('its date can move, or go away', () => {
    expect(ploy(change({ dueOn: '2026-12-15' })).loan.due_on).toBe('2026-12-15')
    expect(ploy(change({ dueOn: null })).loan.due_on).toBeNull()
    expect(ploy(change({})).loan.due_on).toBe('2026-11-30')
    expect(refusal(() => change({ dueOn: '2026-11-01' }))).toBe('This is before the day of the loan. Choose a later one.')
  })
  test('a name is needed, a reason is not', () => {
    expect(refusal(() => change({ person: ' ' }))).toBe('Fill this in.')
    expect(ploy(change({ reason: ' ' })).loan.reason).toBeNull()
  })
  test('a share of a subscription keeps its person and reason', () => {
    const { loan: opened, start } = loanStates(nov).find((s) => s.loan.subscription_id)!
    const after = applyChanges(nov, editLoan(nov, { opened, start: start!, person: 'Somebody else', reason: 'Other', amount: '200', accountId: ACCOUNT.Cash }))
    expect(loanStates(after).find((s) => s.loan.id === opened.id)).toMatchObject({ loan: opened, left: 200 * B })
    const dated = applyChanges(nov, editLoan(nov, { opened, start: start!, person: 'Mint', reason: '', amount: '219', accountId: ACCOUNT.Everyday, dueOn: '2026-12-01' }))
    expect(loanStates(dated).find((s) => s.loan.id === opened.id)!.loan).toEqual({ ...opened, due_on: '2026-12-01' })
  })
})
test('nobody pays back before the day of the loan', () => {
  const pay = (day: string) => repayLoan(nov, { id: loan.id, amount: '10', accountId: ACCOUNT.Everyday, day }, TODAY)
  expect(refusal(() => pay('2026-11-01'))).toBe('This is before the day of the loan. Choose a later one.')
  expect(pay('2026-11-02')).toHaveLength(1)
})

describe('changing a repayment', () => {
  const change = (amount: string) => applyChanges(nov, editRepayment(nov, { opened: repayments[0]!, amount, accountId: ACCOUNT.Everyday }))
  test('LON-12 it changes what is left', () => {
    expect([ploy(change('250')).left, everyday(change('250'))]).toEqual([250 * B, 3_280])
  })
  test('LON-07 it cannot be more than what was owed', () => {
    expect(change('500')).toBeTruthy()
    expect(refusal(() => change('500.01'))).toBe('Only {amount} was left to pay back.')
  })
})
describe('deleting', () => {
  test('LON-13 a loan takes its repayments with it, a repayment only itself', () => {
    const without = applyChanges(nov, deleteEntry(nov, { id: start!.id }))
    expect([without.loans.length, without.transactions.length, everyday(without)]).toEqual([2, 55, 3_030])
    expect(ploy(applyChanges(nov, deleteEntry(nov, { id: repayments[0]!.id }))).left).toBe(500 * B)
  })
})
describe('deleting the payment of a subscription', () => {
  const VIDEO = 2
  const paid = nov.transactions.find((e) => e.subscription_id === VIDEO)!
  test('SUB-19 it is due again, and the shares of friends go with it', () => {
    const after = applyChanges(nov, deleteEntry(nov, { id: paid.id }))
    expect(after.subscriptions.find((s) => s.id === VIDEO)!.next_due_on).toBe('2026-11-17')
    expect(after.loans.map((l) => l.id)).toEqual([1, 3])
    expect(everyday(after) - everyday(nov)).toBe(438)
  })
  test('SUB-20 not after a friend has paid back', () => {
    const ledger = { ...nov, transactions: [...nov.transactions, entry({ kind: 'loan_in', loan_id: 2, amount: 100, category_id: null })] }
    expect(refusal(() => deleteEntry(ledger, { id: paid.id }))).toBe('{person} already paid back a share of this. Delete that repayment first.')
  })
  test('an older payment does not bring its date back', () => {
    const older = entry({ id: 901, subscription_id: VIDEO, due_on: '2026-10-17' })
    const ledger = { ...nov, transactions: [older, ...nov.transactions] }
    expect(applyChanges(ledger, deleteEntry(ledger, { id: 901 })).subscriptions).toEqual(nov.subscriptions)
  })
})
test('a balance adjustment keeps its direction', () => {
  const opened = entry({ id: 900, kind: 'adjustment', name: 'Balance adjustment', amount: -50 * B, category_id: null })
  const ledger = { ...nov, transactions: [...nov.transactions, opened] }
  const after = applyChanges(ledger, editAdjustment(ledger, { opened, name: 'Lost', amount: '80', accountId: ACCOUNT.Cash }))
  expect(after.transactions.at(-1)).toMatchObject({ name: 'Lost', amount: -80 * B, account_id: ACCOUNT.Cash, kind: 'adjustment' })
  expect(applyChanges(ledger, deleteEntry(ledger, { id: 900 })).transactions).toHaveLength(57)
})
describe('TXN-43 every kind of entry can have a note', () => {
  const NOTE = 'By PromptPay\nThe rest in December'
  const adjusted = entry({ id: 900, kind: 'adjustment', name: 'Balance adjustment', amount: -50 * B, category_id: null })
  const spent = nov.transactions.find((e) => e.name === 'Groceries' && e.amount === 190 * B)!
  const ledger = { ...nov, transactions: [...nov.transactions, adjusted] }
  const forms = {
    expense: [spent, (note?: string, opened = spent) => editEntry(ledger, { opened, kind: opened.kind, name: opened.name, amount: '190', categoryId: opened.category_id, accountId: opened.account_id, day: opened.happened_on, note: note ?? opened.note ?? '' }, '2026-11-22')],
    adjustment: [adjusted, (note?: string, opened = adjusted) => editAdjustment(ledger, { opened, name: opened.name, amount: '50', accountId: opened.account_id, note })],
    loan: [start!, (note?: string, opened = start!) => editLoan(ledger, { opened: loan, start: opened, person: loan.person, reason: loan.reason ?? '', amount: '500', accountId: opened.account_id, note })],
    repayment: [repayments[0]!, (note?: string, opened = repayments[0]!) => editRepayment(ledger, { opened, amount: '200', accountId: opened.account_id, note })],
  } as const
  test.each(Object.entries(forms))('%s', (_, [was, change]) => {
    const find = (after: typeof ledger) => after.transactions.find((e) => e.id === was.id)!
    const noted = applyChanges(ledger, change(NOTE))
    expect(find(noted)).toEqual({ ...was, note: NOTE })
    // a form without a box for it leaves it as it is
    expect(change(undefined, find(noted)).every((c) => c.op !== 'update' || !('note' in c.set) || c.set.note === NOTE)).toBe(true)
    expect(find(applyChanges(noted, change(' ', find(noted)))).note).toBeNull()
    expect(refusal(() => change('x'.repeat(501)))).toBe('Use up to {max} characters.')
  })
})
