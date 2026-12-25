import { afterAll, expect, test } from 'vitest'
import { reportOf } from '@/domain/reports/report'
import { entryCells } from '@/features/reports/excel'
import { closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

test('RPT-11 a file never holds the entries of another user', async () => {
  const range = { start: '2026-11-01', end: '2026-11-22' }
  const users = await Promise.all(['Lunch of A', 'Lunch of B'].map(async (name, i) => {
    const user = await newUser()
    const id = await idsOf(user)
    await run(user, 'addEntry', { kind: 'expense', amount: String(50 + i), name, categoryId: id.Food!, accountId: id.Cash!, day: '2026-11-22', note: '' })
    return user
  })) // prettier-ignore
  const ledger = await ledgerOf(users[0]!)
  const cells = entryCells(ledger, range, { t: (text) => text, tName: (name) => name, entryName: ({ name }) => name })
  expect(cells).toHaveLength(2)
  expect(JSON.stringify(cells)).toContain('Lunch of A')
  expect(JSON.stringify(cells)).not.toContain('Lunch of B')
  expect(reportOf(ledger, range).spent).toBe(5000)
})
