import { afterAll, beforeAll, expect, test } from 'vitest'
import { accountBalances } from '@/domain/ledger/ledger'
import { loanStates } from '@/domain/ledger/loans'
import type { Ledger } from '@/domain/types'
import { ledgerToSatang } from '@/lib/money-columns'
import { november } from '../support/november'
import { putLedger } from '../support/put-ledger'
import { as, asAdmin, closePool, load, newUser } from './client'

let user: string
let ledger: Ledger
beforeAll(async () => {
  user = await newUser()
  await putLedger(asAdmin, user, november())
  ledger = ledgerToSatang((await load(user)) as Ledger)
})
afterAll(closePool)

test('DBS-05 the balance view agrees with the code', async () => {
  const rows = await as<{ name: string; balance: number }>(user, 'select name, balance from public.account_balances join public.accounts a on a.id = account_id')
  const view = Object.fromEntries(rows.map((r) => [r.name, r.balance]))
  expect(view).toEqual({ Everyday: 3330, Wallet: 411, Cash: 380, 'Credit card': -640 })
  const code = accountBalances(ledger)
  expect(Object.fromEntries(ledger.accounts.map((a) => [a.name, code.get(a.id)! / 100]))).toEqual(view)
})
test('DBS-06 the loan view agrees with the code', async () => {
  const rows = await as(user, 'select person, total, still_owed from public.loan_balances join public.loans l on l.id = loan_id order by l.id')
  expect([...rows]).toMatchObject([
    { person: 'Mint', total: 300, still_owed: 300 },
    { person: 'Mint', total: 219, still_owed: 219 },
    { person: 'Ploy', total: 500, still_owed: 300 },
  ])
  expect(loanStates(ledger).map((s) => s.left / 100)).toEqual([300, 219, 300])
})
test('a ledger comes back from the database as it was put in', () => {
  const plain = november()
  const count = (all: Ledger) => Object.fromEntries(Object.entries(all).map(([name, rows]) => [name, Array.isArray(rows) && rows.length]))
  expect(count(ledger)).toEqual(count(plain))
  expect(ledger.profile).toEqual(plain.profile)
  const [first, before] = [ledger.transactions[0]!, plain.transactions[0]!]
  expect(first).toEqual({ ...before, id: first.id, account_id: first.account_id, category_id: first.category_id, bill_id: first.bill_id, loan_id: first.loan_id })
})
