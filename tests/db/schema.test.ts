import { execFileSync } from 'node:child_process'
import { afterAll, expect, test } from 'vitest'
import { apply, as, asAdmin, closePool, fullUser, idsOf, load, newUser } from './client'
import { DATABASE, SERVER } from './setup'

afterAll(closePool)

const tables = async () =>
  (await asAdmin<{ name: string }>(`select tablename as name from pg_tables where schemaname = 'public' order by 1`)).map((t) => t.name)
const VIEWS = ['account_balances', 'loan_balances']
const LOCKED = ['profiles', 'forecasts', 'feedback'] // no delete right, or no free update

test('the approved SQL checks pass', () => {
  // runs in a copy, because it counts every row in the database
  const psql = (url: string, ...args: string[]) => execFileSync('psql', [url, '-qX', '-v', 'ON_ERROR_STOP=1', ...args], { encoding: 'utf8', stdio: 'pipe' })
  psql(SERVER, '-c', 'drop database if exists money_pocker_checks')
  const dump = execFileSync('pg_dump', [DATABASE, '--schema-only'], { encoding: 'utf8' })
  psql(SERVER, '-c', 'create database money_pocker_checks')
  const copy = DATABASE.replace(/[^/]*$/, 'money_pocker_checks')
  execFileSync('psql', [copy, '-qX'], { input: dump, stdio: 'pipe' })
  const out = psql(copy, '-f', 'tests/db/schema.sql')
  expect(out).toContain('19')
})

test('DBS-01 every table has row level security and a policy', async () => {
  const rows = await asAdmin(`
    select c.relname, c.relrowsecurity as rls, (select count(*) from pg_policy p where p.polrelid = c.oid) as policies
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'`)
  expect(rows).toHaveLength(19)
  expect(rows.filter((t) => !t.rls || t.policies === 0)).toEqual([])
})

test('DBS-02 a signed-out visitor reaches no table, view or function', async () => {
  for (const name of [...(await tables()), ...VIEWS])
    await expect(as(null, `select * from public.${name}`), name).rejects.toThrow('permission denied')
  await expect(as(null, 'select public.load_ledger()')).rejects.toThrow('permission denied')
  await expect(as(null, `select public.apply_changes('[]')`)).rejects.toThrow('permission denied')
})

test('DBS-03 deleting a user leaves no row behind', async () => {
  const { user } = await fullUser()
  const count = async (table: string) =>
    (await asAdmin<{ n: number }>(`select count(*) n from public.${table} where user_id = $1`, [user]))[0]!.n
  for (const table of await tables()) expect(await count(table), table).toBeGreaterThan(0)
  await asAdmin('delete from auth.users where id = $1', [user])
  for (const table of await tables()) expect(await count(table), table).toBe(0)
})

test('DBS-04 users cannot change what only the server may change', async () => {
  const { user } = await fullUser()
  for (const sql of [
    'update public.notifications set emailed_at = now()',
    `update public.feedback set status = 'fixed'`,
    'update public.forecasts set wants_to_come = 1',
    `insert into public.forecasts values (auth.uid(), '2026-12-01', 1, 'ml', 9)`,
  ])
    await expect(as(user, sql), sql).rejects.toThrow('permission denied')
})

test('DBS-07 a profile without a name still works', async () => {
  const user = await newUser(null)
  expect((await load(user)).profile.display_name).toBe('You')
})

test('ACC-01 a new user starts with Everyday and Cash at 0, Everyday as main', async () => {
  const { accounts } = await load(await newUser())
  expect(accounts.map((a: Record<string, unknown>) => [a.name, a.is_main, a.opening_balance])).toEqual([['Everyday', true, 0], ['Cash', false, 0]])
})

test('AUT-14 one user reads nothing of another user', async () => {
  const a = await fullUser()
  const b = await fullUser()
  for (const name of [...(await tables()), ...VIEWS]) {
    const rows = await as(b.user, `select * from public.${name}`)
    expect(rows.length, name).toBeGreaterThan(0)
    expect(rows.every((row) => row.user_id === b.user), name).toBe(true)
  }
  expect(await as(b.user, 'select * from public.accounts where id = $1', [a.id.Everyday])).toHaveLength(0)
})

test('AUT-15 one user changes nothing of another user', async () => {
  const a = await fullUser()
  const b = await newUser()
  const before = await load(a.user)
  for (const table of await tables()) {
    if (!LOCKED.includes(table) && table !== 'import_batches' && table !== 'notifications')
      expect((await as(b, `update public.${table} set user_id = user_id where user_id = $1`, [a.user])).count, table).toBe(0)
    if (![...LOCKED, 'accounts', 'notifications'].includes(table))
      expect((await as(b, `delete from public.${table} where user_id = $1`, [a.user])).count, table).toBe(0)
  }
  for (const id of before.transactions.map((t: { id: number }) => t.id))
    await expect(apply(b, [{ op: 'delete', table: 'transactions', match: { id }, count: 1 }])).rejects.toThrow('changed_elsewhere')
  expect(await load(a.user)).toEqual(before)
})

test('AUT-16 one user cannot attach an entry to another user', async () => {
  const a = await fullUser()
  const b = await newUser()
  const mine = await idsOf(b)
  const loan = (await load(a.user)).loans[0].id
  const entry = { happened_on: '2026-11-20', name: 'x', amount: 5 }
  await expect(apply(b, [{ op: 'insert', table: 'transactions', rows: [{ ...entry, kind: 'expense', account_id: a.id.Everyday, category_id: mine.Food }] }])).rejects.toThrow('foreign key')
  await expect(apply(b, [{ op: 'insert', table: 'transactions', rows: [{ ...entry, kind: 'loan_in', account_id: mine.Everyday, loan_id: loan }] }])).rejects.toThrow('foreign key')
  await expect(apply(b, [{ op: 'insert', table: 'no_spend_days', rows: [{ user_id: a.user, day: '2026-11-20' }] }])).rejects.toThrow('row-level security')
})
