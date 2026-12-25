import { todayInThailand } from '@/domain/dates'
import type { PastImport } from '@/domain/import/history'
import type { ImportBatch } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { rangeText } from '@/i18n/range-text'

/** What is said about a file that came in. */
export function useImportWords() {
  const { t, dates } = useI18n()
  return {
    cameIn: ({ created_at }: ImportBatch) => t('Imported {date}', { date: dates.longYear(todayInThailand(new Date(created_at))) }),
    count: (count: number) => (count === 1 ? t('1 entry') : t('{count} entries', { count: countOf(count) })),
    /** The days its entries are about. */
    days: ({ start, end }: PastImport) => (start && end ? rangeText(t, dates, { start, end }) : t('No entries left')),
    state: ({ waiting }: PastImport) => (waiting ? t('{count} to check', { count: countOf(waiting) }) : t('Checked')),
  }
}
