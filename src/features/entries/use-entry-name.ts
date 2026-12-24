import { useCallback } from 'react'
import { loanEntryTitle } from '@/domain/loans'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** What an entry is called on the screen. The site wrote the names of loans, so those are in the language of the page. */
export function useEntryName() {
  const { t, tName } = useI18n()
  const { loans } = useSite().ledger
  return useCallback(({ name, kind, loan_id }: Pick<Transaction, 'name' | 'kind' | 'loan_id'>) => {
    const loan = loan_id !== null && loans.find((l) => l.id === loan_id)
    return loan ? t(loanEntryTitle(loan, kind), { person: loan.person, reason: loan.reason ?? '' }) : tName(name)
  }, [t, tName, loans])
}
