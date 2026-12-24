import type { Day, Ledger } from '@/domain/types'
import type { Words } from '@/i18n/words'
import { entryName } from '../entries/entry-name'
import { entryCells, makeExcel } from '../reports/excel'

/** Every entry as an Excel file, the same one that Export makes. */
export async function backupFile(ledger: Ledger, today: Day, words: Words) {
  const cells = entryCells(ledger, { start: '0001-01-01', end: '9999-12-31' }, { ...words, entryName: (entry) => entryName(entry, ledger.loans, words) })
  const file = await makeExcel(cells, 'Money Pocker')
  return { filename: `money-pocker-backup-${today}.xlsx`, content: Buffer.from(await file.arrayBuffer()) }
}
