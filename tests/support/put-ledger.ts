import type { Ledger } from '@/domain/types'
import { changeToBaht } from '@/lib/money-columns'

type Query = (sql: string, values: unknown[]) => Promise<unknown>
let users = 0

/** Fills the tables of a new user with a whole ledger, past the rules. Its ids are moved, because the database shares them between users. */
export async function putLedger(query: Query, user: string, ledger: Ledger) {
  const offset = (Date.now() % 1e9) * 1000 + ++users * 1e13
  const move = (row: object) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, /(^|_)id$/.test(key) && typeof value === 'number' ? value + offset : value]))

  await query('delete from public.accounts where user_id = $1', [user])
  await query('delete from public.categories where user_id = $1', [user])
  const { profile, ...tables } = ledger
  const names = Object.keys(profile)
  const set = changeToBaht({ op: 'update', table: 'profiles', match: {}, set: profile }) as { set: Record<string, unknown> }
  await query(`update public.profiles set (${names}) = row(${names.map((_, i) => `$${i + 2}`)}) where user_id = $1`, [user, ...names.map((n) => set.set[n])])
  for (const [table, rows] of Object.entries(tables)) {
    if (!Array.isArray(rows) || !rows.length) continue
    const change = changeToBaht({ op: 'insert', table, rows: rows.map(move) } as never) as unknown as { rows: object[] }
    const columns = Object.keys(change.rows[0]!)
    await query(
      `insert into public.${table} (user_id, ${columns}) overriding system value select $1, ${columns} from jsonb_populate_recordset(null::public.${table}, $2)`,
      [user, JSON.stringify(change.rows)],
    )
  }
  return offset
}
