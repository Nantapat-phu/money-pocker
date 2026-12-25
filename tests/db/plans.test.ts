import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { plan } from '@/domain/commands'
import { accountBalances } from '@/domain/ledger/ledger'
import { loanStates } from '@/domain/ledger/loans'
import { nextBillDay, paymentsLeft } from '@/domain/calendar/schedule'
import { changeToBaht } from '@/lib/money-columns'
import { apply, as, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

let user: string
let id: Record<string, number>
beforeEach(async () => {
  user = await newUser()
  id = await idsOf(user)
})
const B = 100
const DAY = '2026-12-12'
const balance = async () => accountBalances(await ledgerOf(user)).get(id.Everyday!)! / B
const members = (...people: string[]) => people.map((person) => ({ person, share: '' }))
const addMusic = () => run(user, 'addSubscription', { name: 'Music family', price: '240', nextDueOn: DAY, accountId: id.Everyday!, categoryId: id.Subscriptions!, members: members('Bank', 'Fah', 'Jane') })
const PAY = () => ({ dueOn: DAY, share: 60 * B, day: DAY, accountId: id.Everyday! })

describe('a shared subscription', () => {
  beforeEach(addMusic)
  const music = async () => (await ledgerOf(user)).subscriptions[0]!

  test('SUB-09 paying writes the own share and what each friend owes', async () => {
    await run(user, 'paySubscription', { ...PAY(), id: (await music()).id }, DAY)
    const ledger = await ledgerOf(user)
    expect(ledger.transactions.filter((t) => t.kind === 'expense').map((t) => [t.name, t.amount / B, t.category_id])).toEqual([['Music family, your share', 60, id.Subscriptions]])
    expect(loanStates(ledger).map((s) => [s.loan.person, s.left / B])).toEqual([['Bank', 60], ['Fah', 60], ['Jane', 60]])
    expect([await balance(), (await music()).next_due_on]).toEqual([-240, '2027-01-12'])
  })
  test('SUB-10 it saves all of its rows or none', async () => {
    const changes = plan('paySubscription', await ledgerOf(user), { ...PAY(), id: (await music()).id }, DAY).map(changeToBaht)
    const second = changes.findLastIndex((c) => c.op === 'insert' && c.table === 'loans')
    const broken = changes.map((c, i) => (i === second && c.op === 'insert' ? { ...c, rows: [{ ...c.rows[0], person: 'x'.repeat(41) }] } : c))
    await expect(apply(user, broken)).rejects.toThrow('check constraint')
    const ledger = await ledgerOf(user)
    expect([ledger.transactions, ledger.loans, await balance(), ledger.subscriptions[0]!.next_due_on]).toEqual([[], [], 0, DAY])
  })
  test('SUB-11 pressing Pay twice pays once', async () => {
    const input = { ...PAY(), id: (await music()).id }
    const changes = plan('paySubscription', await ledgerOf(user), input, DAY).map(changeToBaht)
    const both = await Promise.allSettled([apply(user, changes), apply(user, changes)])
    expect(both.map((r) => r.status).toSorted()).toEqual(['fulfilled', 'rejected'])
    await expect(run(user, 'paySubscription', input, DAY)).rejects.toThrow('This is already paid.')
    expect(await balance()).toBe(-240)
  })
  test('SUB-19 undoing it puts everything back', async () => {
    const before = await ledgerOf(user)
    const { id: plan } = await music()
    await run(user, 'paySubscription', { ...PAY(), id: plan }, DAY)
    await run(user, 'undoSubscriptionPayment', { id: plan, dueOn: DAY }, DAY)
    expect(await ledgerOf(user)).toEqual(before)
  })
  test('SUB-08 the same person is in a plan once', async () => {
    const { id: plan } = await music()
    await expect(as(user, `insert into public.subscription_members (subscription_id, person) values ($1, 'Bank')`, [plan])).rejects.toThrow('duplicate key')
  })
  test('changing friends and price is saved together, and deleting keeps what they owe', async () => {
    const opened = await music()
    await run(user, 'paySubscription', { ...PAY(), id: opened.id }, DAY)
    const now = await ledgerOf(user)
    await run(user, 'editSubscription', { opened: now.subscriptions[0]!, openedMembers: now.subscription_members, name: 'Music', price: '300', nextDueOn: '2027-01-15', accountId: id.Cash!, categoryId: id.Subscriptions!, members: [{ person: 'Bank', share: '100' }, ...members('June')] })
    const after = await ledgerOf(user)
    expect(after.subscriptions[0]).toMatchObject({ name: 'Music', price: 300 * B, next_due_on: '2027-01-15', account_id: id.Cash })
    expect(after.subscription_members.map((m) => [m.person, m.share_amount])).toEqual([['Bank', 100 * B], ['June', null]])
    await run(user, 'removeSubscription', { id: opened.id })
    const without = await ledgerOf(user)
    expect([without.subscriptions, without.loans.length, without.transactions.length]).toEqual([[], 3, 4])
  })
})
test('INS-04 paying an installment twice records one payment', async () => {
  await run(user, 'addInstallment', { name: 'Laptop', amount: '1500', count: '10', paid: '4', dueDay: '5', accountId: id.Everyday!, categoryId: id.Installments! })
  const ledger = await ledgerOf(user)
  const changes = plan('payInstallment', ledger, { id: ledger.installments[0]!.id, dueOn: '2026-12-05', amount: 1500 * B, day: '2026-12-05', accountId: id.Everyday }, '2026-12-05').map(changeToBaht)
  const both = await Promise.allSettled([apply(user, changes), apply(user, changes)])
  expect(both.map((r) => r.status).toSorted()).toEqual(['fulfilled', 'rejected'])
  const after = await ledgerOf(user)
  expect([paymentsLeft(after.installments[0]!, after), after.transactions.length]).toEqual([5, 1])
})
test('a repeating cost becomes a bill, and a cost that is not regular is remembered', async () => {
  await run(user, 'addEntry', { kind: 'expense', name: 'Gym', amount: '500', day: '2026-11-22', note: '', accountId: id.Everyday!, categoryId: id.Health! })
  const [paid] = (await ledgerOf(user)).transactions
  await run(user, 'addBill', { name: 'Gym', amount: '500', dueDay: 22, categoryId: id.Health!, accountId: id.Everyday!, lastEntry: paid!.id })
  const [added] = (await ledgerOf(user)).bills
  await run(user, 'editBill', { opened: added!, name: 'Gym', amount: '500', dueDay: 25, categoryId: id.Health!, accountId: id.Everyday! })
  const [bill] = (await ledgerOf(user)).bills
  expect(nextBillDay(bill!, await ledgerOf(user))).toBe('2026-12-25')
  await run(user, 'payBill', { id: bill!.id, dueOn: '2026-12-25', amount: '520.50', day: '2026-12-20', accountId: id.Cash! }, '2026-12-20')
  expect((await ledgerOf(user)).transactions.at(-1)).toMatchObject({ amount: 52_050, bill_id: bill!.id, due_on: '2026-12-25' })
  await run(user, 'dismissSuggestion', { name: 'Haircut' })
  expect((await ledgerOf(user)).dismissed_suggestions).toEqual([{ name_key: 'haircut' }])
  await run(user, 'restoreSuggestion', { name: 'Haircut' })
  expect((await ledgerOf(user)).dismissed_suggestions).toEqual([])
})
