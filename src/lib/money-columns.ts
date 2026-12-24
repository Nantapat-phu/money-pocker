// The database keeps baht with two decimals, the code keeps whole satang. Every amount crosses here.
import type { Change } from '@/domain/changes'
import type { Ledger } from '@/domain/types'

const MONEY = new Set(['amount', 'opening_balance', 'price', 'share_amount', 'payment_amount', 'saving_goal', 'wants_to_come', 'balance'])

const convert = <T extends object>(row: T, each: (n: number) => number): T =>
  Object.fromEntries(Object.entries(row).map(([key, v]) => [key, MONEY.has(key) && typeof v === 'number' ? each(v) : v])) as T

export const rowToSatang = <T extends object>(row: T): T => convert(row, (baht) => Math.round(baht * 100))
export const rowToBaht = <T extends object>(row: T): T => convert(row, (satang) => satang / 100)

export const ledgerToSatang = (ledger: Ledger): Ledger =>
  Object.fromEntries(
    Object.entries(ledger).map(([name, value]) => [name, Array.isArray(value) ? value.map(rowToSatang) : rowToSatang(value)]),
  ) as Ledger

export const changeToBaht = (change: Change): Change => {
  if (change.op === 'insert') return { ...change, rows: change.rows.map(rowToBaht) }
  if (change.op === 'update') return { ...change, match: rowToBaht(change.match), set: rowToBaht(change.set) }
  return { ...change, match: rowToBaht(change.match) } as Change
}
