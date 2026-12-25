import { totalOf } from '../ledger/ledger'
import type { Day, ImportBatch, Ledger, Transaction } from '../types'

/** The entries of one file, the newest first. A balance that was put right after the import goes with the file, but is not in it. */
export const entriesOf = (transactions: Transaction[], batchId: number) =>
  transactions.filter((e) => e.import_batch_id === batchId && e.kind !== 'adjustment').sort((a, b) => b.happened_on.localeCompare(a.happened_on) || a.id - b.id)

export const pastImport = (batch: ImportBatch, transactions: Transaction[]) => {
  const entries = entriesOf(transactions, batch.id)
  return {
    batch,
    entries,
    /** How many the user still has to look at. */
    waiting: entries.filter((e) => e.to_check).length,
    start: (entries.at(-1)?.happened_on ?? null) as Day | null,
    end: (entries[0]?.happened_on ?? null) as Day | null,
    spent: totalOf(entries, 'expense'),
    received: totalOf(entries, 'income'),
  }
}
export type PastImport = ReturnType<typeof pastImport>

/** Every file that came in and was not undone, the newest first. */
export function pastImports({ import_batches, transactions }: Ledger): PastImport[] {
  const byBatch = Map.groupBy(transactions, (e) => e.import_batch_id)
  return import_batches.map((batch) => pastImport(batch, byBatch.get(batch.id) ?? [])).sort((a, b) => b.batch.id - a.batch.id)
}
