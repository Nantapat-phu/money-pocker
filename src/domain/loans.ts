import { sum } from './money'
import type { Ledger, Loan, Satang, Transaction } from './types'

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

export function loanStates({ loans, transactions }: Pick<Ledger, 'loans' | 'transactions'>): LoanState[] {
  const entries = Map.groupBy(transactions.filter((t) => t.loan_id !== null), (t) => t.loan_id!)
  return loans.map((loan) => {
    const own = entries.get(loan.id) ?? []
    const [starts, repayments] = [own.filter((t) => t.kind === startKind(loan)), own.filter((t) => t.kind === repayKind(loan))]
    const total = sum(starts, (t) => t.amount)
    return { loan, total, left: total - sum(repayments, (t) => t.amount), start: starts[0], repayments }
  })
}
export const owedTotals = (states: LoanState[]) => ({
  toUser: sum(states, (s) => (s.loan.direction === 'lent' ? s.left : 0)),
  byUser: sum(states, (s) => (s.loan.direction === 'borrowed' ? s.left : 0)),
})
