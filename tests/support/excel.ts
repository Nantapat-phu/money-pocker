import { readFileSync } from 'node:fs'
import Papa from 'papaparse'
import type { Ledger, Transaction } from '@/domain/types'
import { B, CATEGORY, entry, november } from './november'

type Row = { date: string; kind: 'income' | 'expense'; category: string; amount: string; adjustment: 'yes' | 'no' }
/** What the spreadsheet calls its categories. The ones that are not here have no case that looks at them. */
const NAMES: Record<string, string> = { 'Personal Care': 'Personal care', 'Entertainment & Social': 'Entertainment', 'Rent / Housing': 'Rent', Transportation: 'Transport' }

/** Three months of the sample in the Excel dashboard, in one account that starts at 2,600. */
export function excelSample(): Ledger {
  const { data } = Papa.parse<Row>(readFileSync('tests/fixtures/excel-sample-2026.csv', 'utf8').trim(), { header: true })
  const transactions = data.map((row, i): Transaction => {
    const amount = Math.round(Number(row.amount) * B)
    if (row.adjustment === 'yes') return entry({ id: i + 1, happened_on: row.date, kind: 'adjustment', amount: row.kind === 'income' ? amount : -amount, category_id: null })
    return entry({ id: i + 1, happened_on: row.date, kind: row.kind, amount, category_id: row.kind === 'income' ? CATEGORY.Allowance! : (CATEGORY[NAMES[row.category] ?? row.category] ?? CATEGORY.Other!) })
  })
  const nov = november()
  const limits = { Shopping: 500, Food: 3300, 'Personal care': 500, Entertainment: 700, Drinks: 500 }
  return {
    ...nov,
    accounts: [{ ...nov.accounts[0]!, opening_balance: 2600 * B }],
    cards: [], subscriptions: [], subscription_members: [], installments: [], bills: [], loans: [], paydays: [], transactions,
    spending_limits: Object.entries(limits).map(([name, amount], i) => ({ id: i + 1, category_id: CATEGORY[name]!, from_month: '2026-11-01', amount: amount * B })),
  } // prettier-ignore
}
