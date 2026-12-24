import type { Cell } from 'write-excel-file/universal-single-thread'
import { entriesIn } from '@/domain/ledger'
import type { Range } from '@/domain/report'
import type { Ledger, Transaction } from '@/domain/types'
import type { Translate } from '@/i18n/translate'

type Words = { t: Translate; tName: (name: string) => string; entryName: (entry: Transaction) => string }

function kindName(t: Translate, kind: Transaction['kind']) {
  switch (kind) {
    case 'income': return t('Income')
    case 'expense': return t('Spending')
    case 'transfer': return t('Transfer')
    case 'adjustment': return t('Balance adjustment')
    case 'loan_out': return t('Loan, money out')
    case 'loan_in': return t('Loan, money in')
  } // prettier-ignore
}

/** Every entry of some days as rows of a sheet, the oldest first. Dates and amounts are real ones, so that they can be added up. */
export function entryCells(ledger: Ledger, range: Range, { t, tName, entryName }: Words): Cell[][] {
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const accounts = new Map(ledger.accounts.map((a) => [a.id, tName(a.name)]))
  // said to be text, so that a name such as =1+1 stays what it is
  const text = (value: string | null | undefined): Cell => (value ? { type: String, value } : null)
  const title = (value: string): Cell => ({ type: String, value, fontWeight: 'bold' })
  const header = [t('Date'), t('Item name'), t('Type'), t('Category'), t('Want or need'), t('Amount'), t('Account'), t('To account'), t('Note')].map(title)
  const rows = entriesIn(ledger.transactions, range)
    .toSorted((a, b) => a.happened_on.localeCompare(b.happened_on) || a.id - b.id)
    .map((entry): Cell[] => {
      const category = categories.get(entry.category_id!)
      return [
        { type: Date, value: new Date(`${entry.happened_on}T00:00:00Z`), format: 'dd/mm/yyyy' },
        text(entryName(entry)),
        text(kindName(t, entry.kind)),
        text(category && tName(category.name)),
        text(category?.necessity && (category.necessity === 'want' ? t('Want') : t('Need'))),
        { type: Number, value: entry.amount / 100, format: '#,##0.00' },
        text(accounts.get(entry.account_id)),
        text(accounts.get(entry.to_account_id!)),
        text(entry.note),
      ]
    })
  return [header, ...rows]
}

const WIDTHS = [12, 30, 18, 18, 14, 14, 18, 18, 36]
export async function makeExcel(cells: Cell[][], sheet: string): Promise<Blob> {
  const { default: writeExcel } = await import('write-excel-file/universal-single-thread')
  return writeExcel(cells, { sheet, columns: WIDTHS.map((width) => ({ width })), stickyRowsCount: 1 }).toBlob()
}
