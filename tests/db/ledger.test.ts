import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import type { Change } from '@/domain/changes'
import { apply, as, asAdmin, closePool, idsOf, load, newUser } from './client'

afterAll(closePool)

let user: string
let id: Record<string, number>
beforeEach(async () => {
  user = await newUser()
  id = await idsOf(user)
})
const spend = (amount: number, more = {}) => ({ happened_on: '2026-11-20', name: 'Rice', kind: 'expense', amount, account_id: id.Everyday, category_id: id.Food, ...more })
const add = (...rows: object[]): Change => ({ op: 'insert', table: 'transactions', rows: rows as Change extends { rows: infer R } ? R : never })

describe('load_ledger', () => {
  test('returns every entry, past the 1,000 rows an API page holds', async () => {
    await apply(user, [add(...Array.from({ length: 1200 }, () => spend(1)))])
    expect((await load(user)).transactions).toHaveLength(1200)
  })
  test('leaves out who owns the rows', async () => {
    expect(JSON.stringify(await load(user))).not.toContain(user)
  })
})

describe('apply_changes', () => {
  test('saves everything or nothing', async () => {
    await expect(apply(user, [add(spend(10)), add(spend(-1))])).rejects.toThrow('check constraint')
    expect((await load(user)).transactions).toEqual([])
  })
  test('a new id can be used by the rows after it', async () => {
    const [loans, entries] = await apply(user, [
      { op: 'insert', table: 'loans', ref: 'l', rows: [{ direction: 'lent', person: 'Mint' }] },
      { op: 'insert', table: 'transactions', refs: { loan_id: 'l' }, rows: [{ happened_on: '2026-11-20', name: 'Mint', kind: 'loan_out', amount: 300, account_id: id.Everyday }] },
    ])
    expect(entries![0]!.loan_id).toBe(loans![0]!.id)
  })
  test('a column that only a later row has is saved too', async () => {
    const day = { happened_on: '2026-11-22', kind: 'expense', amount: 1, account_id: id.Cash, category_id: id.Food }
    const [rows] = await apply(user, [{ op: 'insert', table: 'transactions', rows: [{ ...day, name: 'a' }, { ...day, name: 'b', note: 'refund' }] }])
    expect(rows!.map((r) => r.note)).toEqual([null, 'refund'])
  })
  test('empty values can be set', async () => {
    const [[row]] = (await apply(user, [add(spend(10, { note: 'x' }))])) as [[{ id: number }]]
    await apply(user, [{ op: 'update', table: 'transactions', match: { id: row.id }, set: { note: null, amount: 12.5 }, count: 1 }])
    expect((await load(user)).transactions[0]).toMatchObject({ note: null, amount: 12.5, name: 'Rice' })
  })
  test('DBS-09 the second of two edits at once is told', async () => {
    const [[row]] = (await apply(user, [add(spend(50))])) as [[{ id: number }]]
    const edit = (amount: number): Change[] => [{ op: 'update', table: 'transactions', match: { id: row.id, amount: 50 }, set: { amount }, count: 1 }]
    await apply(user, edit(100))
    await expect(apply(user, edit(200))).rejects.toThrow('changed_elsewhere')
    expect((await load(user)).transactions[0].amount).toBe(100)
  })
  test('two repayments at once cannot pay back more than was lent', async () => {
    const [[loan]] = (await apply(user, [
      { op: 'insert', table: 'loans', ref: 'l', rows: [{ direction: 'lent', person: 'Mint' }] },
      { op: 'insert', table: 'transactions', refs: { loan_id: 'l' }, rows: [{ happened_on: '2026-11-20', name: 'Mint', kind: 'loan_out', amount: 100, account_id: id.Everyday }] },
    ])) as [[{ id: number }]]
    const back = () => apply(user, [add({ happened_on: '2026-11-21', name: 'Mint', kind: 'loan_in', amount: 100, account_id: id.Everyday, loan_id: loan.id })])
    const done = await Promise.allSettled([back(), back()])
    expect(done.map((d) => d.status).sort()).toEqual(['fulfilled', 'rejected'])
    const [balance] = await asAdmin('select still_owed from public.loan_balances where user_id = $1', [user])
    expect(balance!.still_owed).toBe(0)
  })
  test('refuses a name that is not a table, and a change it does not know', async () => {
    await expect(apply(user, [{ op: 'delete', table: 'accounts; drop table public.accounts' as 'loans', match: {} }])).rejects.toThrow('does not exist')
    await expect(as(user, `select public.apply_changes('[{"op": "truncate"}]')`)).rejects.toThrow('unknown_change')
  })
})
