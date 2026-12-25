import { loanEntryTitle } from '@/domain/ledger/loans'
import { SHARE_NAME, sharedPlanOf } from '@/domain/calendar/plans'
import type { Loan, Transaction } from '@/domain/types'
import type { Words } from '@/i18n/words'

/** What an entry is called. The site wrote the names of loans, so those are in the language of the reader. */
export function entryName({ name, kind, loan_id }: Pick<Transaction, 'name' | 'kind' | 'loan_id'>, loans: Loan[], { t, tName }: Pick<Words, 't' | 'tName'>): string {
  const loan = loan_id !== null && loans.find((l) => l.id === loan_id)
  if (loan) return t(loanEntryTitle(loan, kind), { person: loan.person, reason: loan.reason ?? '' })
  const plan = sharedPlanOf(name)
  return plan ? t(SHARE_NAME, { name: plan }) : tName(name)
}
