import type { Day, Ledger } from '@/domain/types'
import { loadDictionary } from '@/i18n/translate'
import { wordsIn } from '@/i18n/words'
import { entryName } from '../entries/entry-name'
import { entryCells, makeExcel } from '../reports/excel'

/** Every entry as an Excel file, the same one that Export makes. It is in the language of the site, as names in there are what Import compares with. */
export async function backupFile(ledger: Ledger, today: Day) {
  const { language } = ledger.profile
  const words = wordsIn(language, await loadDictionary(language))
  const cells = entryCells(ledger, { start: '0001-01-01', end: '9999-12-31' }, { ...words, entryName: (entry) => entryName(entry, ledger.loans, words) })
  const file = await makeExcel(cells, 'Money Pocker')
  return { filename: `money-pocker-backup-${today}.xlsx`, content: Buffer.from(await file.arrayBuffer()) }
}
