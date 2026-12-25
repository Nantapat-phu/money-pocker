import type { Change } from '../changes'
import { NAME_LENGTH, NOTE_LENGTH } from '../ledger/entries'
import { msg, refuseIf } from '../errors'
import { MAX_AMOUNT } from '../money'
import { lastBatch } from '../ledger/ledger'
import type { Day, Ledger, Satang, Transaction } from '../types'
import { activeAccount, edit, find, insert, remove, spentOn } from './find'
import { pastDay, read } from './read'

export type ImportInput = {
  fileName: string
  /** The newest file that this preview knew of, or 0. */
  lastBatchId: number
  rows: { day: Day; name: string; amount: Satang; kind: 'income' | 'expense'; categoryId: number; accountId: number; note: string }[]
}

/** Saves the entries of a file together. They count at once, and wait to be checked. */
export function importEntries(ledger: Ledger, input: ImportInput, today: Day): Change[] {
  // it can be this same file, when the answer to the first try was lost
  refuseIf(lastBatch(ledger) > Number(input.lastBatchId ?? 0), msg('Another file came in just now. Look at the rows again, then import.'))
  const rows = read(input).list('rows', 5000, (item) => {
    const row = item as ImportInput['rows'][number]
    const form = read(row)
    const kind = form.oneOf('kind', ['income', 'expense'])
    refuseIf(!ledger.categories.some((c) => c.id === row.categoryId && c.kind === kind && !c.is_hidden), msg('Choose a category.'))
    return {
      happened_on: pastDay(row, today),
      name: form.text('name', NAME_LENGTH),
      kind,
      amount: form.whole('amount', 1, MAX_AMOUNT),
      note: form.optionalText('note', NOTE_LENGTH),
      category_id: row.categoryId,
      account_id: activeAccount(ledger, form.id('accountId')).id,
      to_check: true,
    }
  })
  refuseIf(rows.length === 0, msg('There is nothing to import.'))
  const file_name = [...read(input).text('fileName', 1000)].slice(-255).join('')
  return [
    { ...insert('import_batches', { file_name, row_count: rows.length }), ref: 'file' } as Change,
    { ...insert('transactions', ...rows), refs: { import_batch_id: 'file' } } as Change,
    // a day before today keeps its mark for when the import is undone, and shows the spending until then
    ...(rows.some((row) => row.kind === 'expense' && row.happened_on === today) ? spentOn(ledger, today) : []),
  ]
}
export function undoImport(ledger: Ledger, input: { id: number }): Change[] {
  return [remove('import_batches', find(ledger, 'import_batches', input.id).id)]
}
/** Ticks one entry of a file as right, or takes that back. */
export function tickImported(ledger: Ledger, input: { id: number; isRight: boolean }): Change[] {
  const entry = find(ledger, 'transactions', input.id)
  refuseIf(entry.import_batch_id === null, msg('This entry cannot be changed here.'))
  return entry.to_check === !input.isRight ? [] : [edit('transactions', entry, { to_check: !input.isRight })]
}
export function tickAllImported(ledger: Ledger, input: { id: number }): Change[] {
  const { id } = find(ledger, 'import_batches', input.id)
  return [{ op: 'update', table: 'transactions', match: { import_batch_id: id, to_check: true }, set: { to_check: false } }]
}
/** Another category for an entry that is being checked. */
export function moveImported(ledger: Ledger, input: { opened: Transaction; categoryId: number }): Change[] {
  const { opened, categoryId } = input
  const { import_batch_id, kind } = find(ledger, 'transactions', opened?.id)
  refuseIf(import_batch_id === null, msg('This entry cannot be changed here.'))
  refuseIf(!ledger.categories.some((c) => c.id === categoryId && c.kind === kind && !c.is_hidden), msg('Choose a category.'))
  return [edit('transactions', opened, { category_id: categoryId })]
}
