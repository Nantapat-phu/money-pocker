import type { Change } from '../changes'
import { msg, refuseIf, RuleError } from '../errors'
import type { Account, Day, Ledger, ListName, Satang } from '../types'

export const GONE = msg('This was changed or deleted somewhere else. Open it again to see it as it is now.')

/** The row with an id, which has to exist and belong to the user. */
export function find<T extends ListName>(ledger: Ledger, table: T, id: number): Ledger[T][number] & { id: number } {
  const row = (ledger[table] as { id?: number }[]).find((r) => r.id === id)
  if (!row) throw new RuleError(GONE)
  return row as Ledger[T][number] & { id: number }
}

/** An account that new entries may use. */
export function activeAccount(ledger: Ledger, id: number, field = 'account'): Account {
  const account = find(ledger, 'accounts', id)
  refuseIf(Boolean(account.removed_at), msg('This account was removed. Bring it back from Account history first.'), {}, field)
  return account
}

/** Changes one row. `opened` is the row as the user saw it: if it is different by now, nothing is saved. */
export const edit = (table: ListName, opened: { id: number }, set: Record<string, unknown>): Change => ({
  op: 'update', table, count: 1, set,
  match: { id: opened.id, ...Object.fromEntries(Object.keys(set).map((key) => [key, (opened as Record<string, unknown>)[key]])) },
}) // prettier-ignore
export const remove = (table: ListName, id: number): Change => ({ op: 'delete', table, match: { id }, count: 1 })
export const checkBalance = (id: number, balance: Satang): Change => ({ op: 'check', table: 'accounts', match: { account_id: id, balance }, count: 1 })
export const insert = (table: ListName, ...rows: Record<string, unknown>[]): Change => ({ op: 'insert', table, rows })

/** Money that went out means the day was not one without spending. */
export const spentOn = ({ no_spend_days }: Ledger, day: Day): Change[] =>
  no_spend_days.some((d) => d.day === day) ? [{ op: 'delete', table: 'no_spend_days', match: { day } }] : []
