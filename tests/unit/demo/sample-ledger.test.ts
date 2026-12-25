import { describe, expect, test } from 'vitest'
import { addDays, dayOfMonth, firstOfMonth } from '@/domain/dates'
import { accountBalances, entriesIn, totalOf, wantsAndNeeds } from '@/domain/ledger/ledger'
import { periodOf, shiftPeriod } from '@/domain/periods'
import { NOTE_LENGTH } from '@/domain/ledger/entries'
import { sampleLedger } from '@/features/demo/sample-ledger'
import { ACCOUNT, B, november, TODAY } from '../../support/november'

const range = (ledger: ReturnType<typeof sampleLedger>) => [ledger.transactions[0]!.happened_on, ledger.transactions.at(-1)!.happened_on]

test('AUT-11 the demo covers 12 months up to the day it is opened', () => {
  expect(range(sampleLedger(TODAY))).toEqual(['2025-12-01', '2026-11-22'])
  expect(range(sampleLedger('2027-03-15'))).toEqual(['2026-04-01', '2027-03-15'])
})

describe('on 22 November it is the November sample of the test cases', () => {
  const sample = sampleLedger(TODAY)
  const expected = november()
  test('the same entries', () => {
    const plain = (ledger: typeof sample) =>
      entriesIn(ledger.transactions, periodOf(TODAY)).map((entry) => ({ ...entry, id: 0, note: null }))
    expect(plain(sample)).toEqual(plain(expected))
  })
  test('the same balances', () => expect(accountBalances(sample)).toEqual(accountBalances(expected)))
  test('OVW-22 the approved spending of the months before', () => {
    const months = [5, 4, 3, 2, 1].map((n) => totalOf(entriesIn(sample.transactions, shiftPeriod(periodOf(TODAY), -n)), 'expense') / B)
    expect(months).toEqual([13_000, 12_200, 11_900, 12_800, 12_250])
  })
  test('OVW-21 a no-spending day and a forgotten day', () => {
    expect(sample.no_spend_days).toContainEqual({ day: '2026-10-12' })
    expect(entriesIn(sample.transactions, { start: '2026-10-12', end: '2026-10-13' })).toEqual([])
  })
})

test('every day it can be opened gives sound data', () => {
  for (let today = '2026-12-01'; today < '2028-03-02'; today = addDays(today, 1)) {
    const ledger = sampleLedger(today)
    expect(range(ledger)[1]! <= today && range(ledger)[1]! >= addDays(today, -1), today).toBe(true)
    expect(ledger.transactions.every((t) => Number.isInteger(t.amount) && t.amount > 0), today).toBe(true)
    const loans = new Set(ledger.loans.map((l) => l.id))
    expect(ledger.transactions.every((t) => !t.loan_id || loans.has(t.loan_id)), today).toBe(true)
    expect(ledger.accounts.filter((a) => a.id !== ACCOUNT['Credit card']).every((a) => a.opening_balance >= 0), `${today} ${JSON.stringify(ledger.accounts.map((a) => a.opening_balance))}`).toBe(true)
    expect(wantsAndNeeds(entriesIn(ledger.transactions, { start: firstOfMonth(today), end: today }), ledger.categories).want, today).toBeGreaterThan(0)
    if (dayOfMonth(today) > 1) expect(entriesIn(ledger.transactions, { start: firstOfMonth(today), end: today }).length).toBeGreaterThan(3)
  }
})

test('AUT-28 every month has some entries with a note, and most without', () => {
  for (const today of ['2026-12-25', '2027-01-01', '2027-01-02', '2027-03-31']) {
    const { transactions } = sampleLedger(today)
    for (let ago = 0; ago < 12; ago++) {
      const entries = entriesIn(transactions, shiftPeriod(periodOf(today), -ago))
      const noted = entries.filter((entry) => entry.note)
      expect(noted.length, `${today}, ${ago} months ago`).toBeGreaterThan(0)
      expect(noted.length, `${today}, ${ago} months ago`).toBeLessThan(entries.length / 2)
    }
    expect(transactions.some((entry) => entry.note && entry.note.length > 80)).toBe(true)
    expect(transactions.every((entry) => entry.note === null || entry.note.length <= NOTE_LENGTH)).toBe(true)
  }
})
