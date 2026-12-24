import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { editAdjustment, deleteEntry } from '@/domain/commands/entries'
import { editLoan, editRepayment } from '@/domain/commands/loans'
import { accountBalances } from '@/domain/ledger'
import { loanStates } from '@/domain/loans'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, entry, november, refusal } from '../../../support/november'

const nov = november()
const PLOY = 3
const ploy = (ledger: Ledger) => loanStates(ledger).find((s) => s.loan.id === PLOY)!
const { loan, start, repayments } = ploy(nov)
const everyday = (ledger: Ledger) => accountBalances(ledger).get(ACCOUNT.Everyday)! / B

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
  test('a name is needed, a reason is not', () => {
    expect(refusal(() => change({ person: ' ' }))).toBe('Fill this in.')
    expect(ploy(change({ reason: ' ' })).loan.reason).toBeNull()
  })
  test('a share of a subscription keeps its person and reason', () => {
    const { loan: opened, start } = loanStates(nov).find((s) => s.loan.subscription_id)!
    const after = applyChanges(nov, editLoan(nov, { opened, start: start!, person: 'Somebody else', reason: 'Other', amount: '200', accountId: ACCOUNT.Cash }))
    expect(loanStates(after).find((s) => s.loan.id === opened.id)).toMatchObject({ loan: opened, left: 200 * B })
  })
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
test('a balance adjustment keeps its direction', () => {
  const opened = entry({ id: 900, kind: 'adjustment', name: 'Balance adjustment', amount: -50 * B, category_id: null })
  const ledger = { ...nov, transactions: [...nov.transactions, opened] }
  const after = applyChanges(ledger, editAdjustment(ledger, { opened, name: 'Lost', amount: '80', accountId: ACCOUNT.Cash }))
  expect(after.transactions.at(-1)).toMatchObject({ name: 'Lost', amount: -80 * B, account_id: ACCOUNT.Cash, kind: 'adjustment' })
  expect(applyChanges(ledger, deleteEntry(ledger, { id: 900 })).transactions).toHaveLength(57)
})
