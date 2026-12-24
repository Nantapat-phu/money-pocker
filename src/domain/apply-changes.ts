import type { Change } from './changes'
import type { Ledger, ListName } from './types'

type Row = Record<string, unknown>
const KEYED_BY_ID = new Set<ListName>([
  'accounts', 'cards', 'categories', 'spending_limits', 'subscriptions', 'subscription_members',
  'installments', 'bills', 'loans', 'import_batches', 'transactions', 'notifications',
]) // prettier-ignore

const DATED = new Set<string>(['bills', 'import_batches'])

export const matches = (row: object, match: Row) => Object.entries(match).every(([key, value]) => (row as Row)[key] === value)

/**
 * The ledger after some changes. `saved` holds the rows as the database returned them, one list per change.
 * Without it (the demo, and checks before saving) new ids are made here.
 */
export function applyChanges(ledger: Ledger, changes: Change[], saved?: Row[][], now = new Date().toISOString()): Ledger {
  const next: Ledger = { ...ledger }
  const refs: Record<string, unknown> = {}

  changes.forEach((change, index) => {
    if (change.op === 'check') return
    if (change.table === 'profiles') {
      if (change.op !== 'update') return
      next.profile = { ...next.profile, ...change.set }
      if (next.profile.month_start_day !== ledger.profile.month_start_day) next.forecasts = []
      return
    }
    const rows = next[change.table] as Row[]
    let after: Row[]
    if (change.op === 'insert') {
      let id = rows.reduce((max, row) => Math.max(max, (row.id as number) ?? 0), 0)
      const links = Object.fromEntries(Object.entries(change.refs ?? {}).map(([column, ref]) => [column, refs[ref]]))
      const added =
        saved?.[index] ??
        change.rows.map((row) => ({ ...EMPTY[change.table as ListName], ...(DATED.has(change.table) && { created_at: now }), ...(KEYED_BY_ID.has(change.table as ListName) && { id: ++id }), ...row, ...links }))
      if (change.ref) refs[change.ref] = added[0]?.id
      after = [...rows, ...added]
    } else if (change.op === 'update') {
      after = rows.map((row) => (matches(row, change.match) ? { ...row, ...change.set } : row))
      if (change.table === 'categories' && rows.some((row, i) => row.necessity !== after[i]!.necessity)) next.forecasts = []
    } else {
      after = rows.filter((row) => !matches(row, change.match))
      if (FORGETS.has(change.table)) next.forecasts = []
      const gone = new Set(rows.filter((row) => matches(row, change.match)).map((row) => row.id))
      for (const [table, column, whatHappens] of LINKS_TO[change.table] ?? []) {
        const linked = next[table] as Row[]
        const kept = whatHappens === 'delete' ? linked.filter((row) => !gone.has(row[column])) : linked.map((row) => (gone.has(row[column]) ? { ...row, [column]: null } : row))
        ;(next as Record<string, unknown>)[table] = kept
      }
    }
    ;(next as Record<string, unknown>)[change.table] = after
  })
  return next
}

/** The forecast was learned from something else when one of these is gone, or when a want becomes a need. Triggers in the database do the same. */
const FORGETS = new Set<string>(['categories', 'subscriptions', 'import_batches'])

/** What the foreign keys do when a row is deleted. */
const LINKS_TO: Partial<Record<ListName, [table: ListName, column: string, whatHappens: 'delete' | 'let go'][]>> = {
  loans: [['transactions', 'loan_id', 'delete']],
  import_batches: [['transactions', 'import_batch_id', 'delete']],
  categories: [['spending_limits', 'category_id', 'delete']],
  subscriptions: [['subscription_members', 'subscription_id', 'delete'], ['transactions', 'subscription_id', 'let go'], ['loans', 'subscription_id', 'let go']],
  installments: [['transactions', 'installment_id', 'let go']],
  bills: [['transactions', 'bill_id', 'let go']],
} // prettier-ignore

/** Columns the database fills in when an insert leaves them out. */
const EMPTY: Partial<Record<ListName, Row>> = {
  accounts: { bank_name: null, last4: null, opening_balance: 0, bill_day: null, is_main: false, removed_at: null },
  cards: { colour: 'black' },
  categories: { description: null, necessity: null, is_hidden: false },
  subscription_members: { share_amount: null },
  installments: { paid_before: 0 },
  loans: { reason: null, due_on: null, subscription_id: null, subscription_due_on: null },
  transactions: {
    to_account_id: null, category_id: null, note: null, to_check: false, import_batch_id: null,
    subscription_id: null, installment_id: null, bill_id: null, loan_id: null, due_on: null,
  }, // prettier-ignore
  notifications: { subject: '', emailed_at: null, dismissed_at: null },
}
