import { afterAll, expect, test } from 'vitest'
import { plan } from '@/domain/commands'
import { changeToBaht } from '@/lib/money-columns'
import { apply, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

test('IMP-23, IMP-26 an import saves every row or none, and goes away as a whole', async () => {
  const user = await newUser()
  const id = await idsOf(user)
  const before = await ledgerOf(user)
  const file = { fileName: 'my-money.csv', lastBatchId: 0, rows: Array.from({ length: 100 }, (_, i) => ({ day: '2026-11-10', name: `Row ${i + 1}`, amount: 1000, kind: 'expense' as const, categoryId: id.Food!, accountId: id.Cash!, note: i ? '' : 'Two lines\nof a note' })) }
  const changes = plan('importEntries', before, file, '2026-11-22').map(changeToBaht)
  const entries = changes[1] as unknown as { rows: { amount: number }[] }
  entries.rows[59]!.amount = -1
  await expect(apply(user, changes)).rejects.toThrow('violates check constraint')
  expect(await ledgerOf(user)).toEqual(before)

  await run(user, 'importEntries', file)
  // the answer to the first try was lost, and the user presses the button again
  await expect(run(user, 'importEntries', file)).rejects.toThrow('Another file came in just now.')
  const { transactions, import_batches } = await ledgerOf(user)
  expect(transactions).toHaveLength(100)
  expect(transactions.map((entry) => entry.note).filter(Boolean)).toEqual(['Two lines\nof a note'])
  expect(new Set(transactions.map((entry) => entry.import_batch_id))).toEqual(new Set([import_batches[0]!.id]))
  // a balance that is put right afterwards belongs to the file
  await run(user, 'adjustBalance', { id: id.Cash!, balance: '500', batchId: import_batches[0]!.id })
  expect((await ledgerOf(user)).transactions.filter((entry) => entry.import_batch_id === import_batches[0]!.id)).toHaveLength(101)
  await run(user, 'undoImport', { id: import_batches[0]!.id })
  expect(await ledgerOf(user)).toEqual(before)
})
