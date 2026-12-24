import pg from 'pg'
import type { Change } from '@/domain/changes'
import { plan, type CommandInput, type CommandName } from '@/domain/commands'
import type { Ledger } from '@/domain/types'
import { changeToBaht, ledgerToSatang } from '@/lib/money-columns'
import { DATABASE } from './setup'

type Row = Record<string, unknown>

pg.types.setTypeParser(pg.types.builtins.INT8, Number)
pg.types.setTypeParser(pg.types.builtins.NUMERIC, Number)

const pool = new pg.Pool({ connectionString: DATABASE, max: 4 })
export const closePool = () => pool.end()

export async function asAdmin<T extends Row = Row>(sql: string, values: unknown[] = []) {
  return (await pool.query<T>(sql, values)).rows
}

export async function newUser(name: string | null = 'Sample User') {
  const [user] = await asAdmin<{ id: string }>('insert into auth.users (raw_user_meta_data) values ($1) returning id', [
    name === null ? {} : { full_name: name },
  ])
  return user!.id
}

/** Runs one statement the way the API does: with the visitor's role and id. */
export const as = <T extends Row = Row>(user: string | null, sql: string, values: unknown[] = []) => withRole<T>(user ? 'authenticated' : 'anon', user, sql, values)
/** The same with the rights of the server. */
export const asService = <T extends Row = Row>(sql: string, values: unknown[] = []) => withRole<T>('service_role', null, sql, values)

async function withRole<T extends Row>(role: string, user: string | null, sql: string, values: unknown[]) {
  const db = await pool.connect()
  try {
    await db.query('begin')
    await db.query(`set local role ${role}`)
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ''])
    const { rows, rowCount } = await db.query<T>(sql, values)
    await db.query('commit')
    return Object.assign(rows, { count: rowCount ?? 0 })
  } catch (error) {
    await db.query('rollback')
    throw error
  } finally {
    db.release()
  }
}

export const apply = async (user: string, changes: Change[], request: string | null = null) =>
  (await as<{ r: Row[][] }>(user, 'select public.apply_changes($1, $2) r', [JSON.stringify(changes), request]))[0]!.r

export const load = async (user: string) => (await as<{ d: Record<string, any> }>(user, 'select public.load_ledger() d'))[0]!.d // eslint-disable-line @typescript-eslint/no-explicit-any

export const ledgerOf = async (user: string) => ledgerToSatang((await load(user)) as Ledger)
/** Does what the server does with a form: works it out on the saved data and saves it. */
export const run = async <N extends CommandName>(user: string, name: N, input: CommandInput<N>, today = '2026-11-22') =>
  apply(user, plan(name, await ledgerOf(user), input as object, today).map(changeToBaht))

/** Ids of the starter rows, by name. */
export async function idsOf(user: string) {
  const rows = await asAdmin<{ name: string; id: number }>(
    'select name, id from public.accounts where user_id = $1 union all select name, id from public.categories where user_id = $1',
    [user],
  )
  return Object.fromEntries(rows.map((row) => [row.name, row.id])) as Record<string, number>
}

/** One user with at least one row in every table. */
export async function fullUser() {
  const user = await newUser()
  const id = await idsOf(user)
  await as(user, `insert into public.accounts (name, kind, bill_day) values ('Credit card', 'credit_card', 5)`)
  await apply(user, [
    { op: 'insert', table: 'paydays', rows: [{ day: 1 }] },
    { op: 'insert', table: 'cards', rows: [{ account_id: id.Everyday, name: 'Debit', last4: '4821' }] },
    { op: 'insert', table: 'quick_items', rows: [{ position: 1, name: 'Rice', category_id: id.Food, amount: 50 }] },
    { op: 'insert', table: 'spending_limits', rows: [{ category_id: id.Food, from_month: '2026-11-01', amount: 3000 }] },
    { op: 'insert', table: 'subscriptions', ref: 's', rows: [{ name: 'Music', price: 240, next_due_on: '2026-12-12', account_id: id.Everyday, category_id: id.Subscriptions }] },
    { op: 'insert', table: 'subscription_members', refs: { subscription_id: 's' }, rows: [{ person: 'P1' }] },
    { op: 'insert', table: 'installments', rows: [{ name: 'Laptop', payment_amount: 1500, payment_count: 10, due_day: 31, first_month: '2026-12-01', account_id: id.Everyday, category_id: id.Installments }] },
    { op: 'insert', table: 'bills', rows: [{ name: 'Rent', amount: 1500, due_day: 1, account_id: id.Everyday, category_id: id.Rent }] },
    { op: 'insert', table: 'loans', ref: 'l', rows: [{ direction: 'lent', person: 'P1' }] },
    { op: 'insert', table: 'import_batches', rows: [{ file_name: 'old.csv', row_count: 1 }] },
    { op: 'insert', table: 'transactions', refs: { loan_id: 'l' }, rows: [{ happened_on: '2026-11-20', name: 'P1', kind: 'loan_out', amount: 100, account_id: id.Everyday }] },
    { op: 'insert', table: 'no_spend_days', rows: [{ day: '2026-11-21' }] },
    { op: 'insert', table: 'dismissed_suggestions', rows: [{ name_key: 'haircut' }] },
    { op: 'insert', table: 'notifications', rows: [{ topic: 'limit_near', subject: 'x', period_on: '2026-11-01' }] },
  ])
  await as(user, `insert into public.feedback (kind, message, page) values ('idea', 'x', 'Goals')`)
  await asAdmin(`insert into public.forecasts values ($1, '2026-11-22', 100, 'formula', 30)`, [user])
  return { user, id }
}
