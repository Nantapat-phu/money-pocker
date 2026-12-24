import { useCallback } from 'react'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'
import { entryName } from './entry-name'

export function useEntryName() {
  const words = useI18n()
  const { loans } = useSite().ledger
  return useCallback((entry: Pick<Transaction, 'name' | 'kind' | 'loan_id'>) => entryName(entry, loans, words), [words, loans])
}
