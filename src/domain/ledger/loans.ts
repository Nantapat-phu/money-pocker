import { daysBetween } from '../dates'
import { fill, msg } from '../errors'
import { sum } from '../money'
import type { Day, Ledger, Loan, Satang, Transaction } from '../types'

export const PERSON_LENGTH = 40
export const REASON_LENGTH = 80

export type LoanState = {
  loan: Loan
  total: Satang
  left: Satang
  /** The entry that started it, and what was paid back since. */
  start: Transaction | undefined
  repayments: Transaction[]
}

/** Money out starts a loan to a friend and pays back a loan from one. */
export const startKind = (loan: Pick<Loan, 'direction'>) => (loan.direction === 'lent' ? 'loan_out' : 'loan_in')
export const repayKind = (loan: Pick<Loan, 'direction'>) => (loan.direction === 'lent' ? 'loan_in' : 'loan_out')

/** What a friend still owes for a subscription. Its person and reason come from there. */
export const isShare = (loan: Pick<Loan, 'subscription_due_on'>) => loan.subscription_due_on !== null

/** What an entry of a loan is called, as a sentence to translate. */
export function loanEntryTitle(loan: Omit<Loan, 'id'>, kind: Transaction['kind']) {
  const isLent = loan.direction === 'lent'
  if (kind === repayKind(loan)) return isLent ? msg('{person} paid back') : msg('Paid back {person}')
  if (isShare(loan)) return msg('{reason}, paid for {person}')
  return isLent ? msg('Lent to {person}') : msg('Borrowed from {person}')
}
export const loanEntryName = (loan: Omit<Loan, 'id'>, kind: Transaction['kind']) => fill(loanEntryTitle(loan, kind), { person: loan.person, reason: loan.reason ?? '' })

export function loanStates({ loans, transactions }: Pick<Ledger, 'loans' | 'transactions'>): LoanState[] {
  const entries = Map.groupBy(transactions.filter((t) => t.loan_id !== null), (t) => t.loan_id!)
  return loans.map((loan) => {
    const own = entries.get(loan.id) ?? []
    const [starts, repayments] = [own.filter((t) => t.kind === startKind(loan)), own.filter((t) => t.kind === repayKind(loan))]
    const total = sum(starts, (t) => t.amount)
    return { loan, total, left: total - sum(repayments, (t) => t.amount), start: starts[0], repayments }
  })
}
/** How many days a loan is past its date: 0 on the day itself, below 0 before it. Nothing when it is settled or has no date. */
export const daysLate = ({ loan, left }: LoanState, today: Day) => (left > 0 && loan.due_on ? daysBetween(loan.due_on, today) : null)

export const owedTotals = (states: LoanState[]) => ({
  toUser: sum(states, (s) => (s.loan.direction === 'lent' ? s.left : 0)),
  byUser: sum(states, (s) => (s.loan.direction === 'borrowed' ? s.left : 0)),
})
