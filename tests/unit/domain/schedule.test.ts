import { describe, expect, test } from 'vitest'
import { alertsOf } from '@/domain/reports/alerts'
import { calendarIn, nextBillDay, nextInstallment, paymentsLeft, unpaidUntil, type Due } from '@/domain/calendar/schedule'
import { entriesIn, totalOf } from '@/domain/ledger/ledger'
import { splitPrice } from '@/domain/calendar/shares'
import { loanStates, owedTotals } from '@/domain/ledger/loans'
import { B, entry, november, refusal, TODAY } from '../../support/november'

const nov = november()
const DEC = { start: '2026-12-01', end: '2026-12-31' }
const short = (dues: Due[]) => dues.map((d) => [Number(d.day.slice(8)), d.name, d.amount === null ? null : d.amount / B])

test('CAL-01 December shows every due date in the sample', () => {
  expect(short(calendarIn(nov, DEC, TODAY))).toEqual([
    [1, 'Payday', null], [1, 'Rent', 1500], [5, 'Laptop', 1500], [5, 'Credit card', 640], [10, 'Phone', 550],
    [12, 'Music family', 60], [17, 'Video plan', 219], [20, 'Payday', null], [25, 'Cloud storage', 35],
  ]) // prettier-ignore
})
test('November shows what is paid and what is still to come', () => {
  const dues = calendarIn(nov, { start: '2026-11-01', end: '2026-11-30' }, TODAY).filter((d) => d.kind !== 'payday')
  expect(dues.map((d) => [d.name, d.status])).toEqual([
    ['Rent', 'paid'], ['Laptop', 'paid'], ['Phone', 'paid'], ['Music family', 'paid'], ['Video plan', 'paid'], ['Mint', 'due'], ['Cloud storage', 'due'], ['Ploy', 'due'],
  ]) // prettier-ignore
  expect(dues[1]!.payment).toBe(4)
})
test('CAL-05 something overdue does not disappear', () => {
  for (const today of ['2026-12-03', '2027-01-02']) {
    const rent = unpaidUntil(nov, today, today).filter((d) => d.name === 'Rent')
    expect(rent[0]).toMatchObject({ day: '2026-12-01', status: 'overdue' })
  }
})
test('CAL-06 a due date is not spending until it is paid', () => {
  const spentIn = (ledger: typeof nov) => totalOf(entriesIn(ledger.transactions, DEC), 'expense')
  const paid = { ...nov, transactions: [...nov.transactions, entry({ amount: 1500 * B, happened_on: '2026-12-01' })] }
  expect(calendarIn(nov, DEC, TODAY).filter((d) => d.name === 'Rent')).toHaveLength(1)
  expect([spentIn(nov), spentIn(paid)]).toEqual([0, 1500 * B])
})
describe('CAL-09 a credit card bill', () => {
  const cards = (ledger: typeof nov) => short(unpaidUntil(ledger, '2027-03-01', TODAY).filter((d) => d.kind === 'card'))
  test('is on its bill day with what is owed', () => expect(cards(nov)).toEqual([[5, 'Credit card', 640]]))
  test('is not there when nothing is owed', () => {
    const paid = { ...nov, transactions: [...nov.transactions, entry({ kind: 'transfer', amount: 640 * B, to_account_id: 4, category_id: null })] }
    expect(cards(paid)).toEqual([])
  })
})
describe('CAL-13 a credit card bill that nobody paid', () => {
  const cardIn = (ledger: typeof nov, range: { start: string; end: string }, today: string) => calendarIn(ledger, range, today).filter((d) => d.kind === 'card').map((d) => [d.day, d.amount! / B, d.status])
  const JAN = { start: '2027-01-01', end: '2027-01-31' }
  const pay = (happened_on: string, amount = 640) => entry({ kind: 'transfer', name: 'Credit card payment', amount: amount * B, happened_on, to_account_id: 4, category_id: null })
  const buy = (happened_on: string, amount: number) => entry({ amount: amount * B, happened_on, account_id: 4 })
  const with_ = (...more: ReturnType<typeof entry>[]) => ({ ...nov, transactions: [...nov.transactions, ...more.map((t, i) => ({ ...t, id: 900 + i }))] })
  test('stays on its day until it is paid', () => {
    expect(cardIn(nov, DEC, '2026-12-05')).toEqual([['2026-12-05', 640, 'due']])
    expect(cardIn(nov, DEC, '2026-12-06')).toEqual([['2026-12-05', 640, 'overdue']])
    expect(cardIn(with_(pay('2026-12-06')), DEC, '2026-12-06')).toEqual([['2026-12-05', 640, 'paid']])
  })
  test('what is bought after that is for the next bill', () => {
    const paid = with_(pay('2026-12-06'), buy('2026-12-10', 100))
    expect(cardIn(paid, JAN, '2026-12-10')).toEqual([['2027-01-05', 100, 'due']])
    expect(cardIn(paid, JAN, '2027-01-06')).toEqual([['2027-01-05', 100, 'overdue']])
    // on the bill day itself, and just before it
    expect(cardIn(with_(pay('2026-12-03'), buy('2026-12-05', 45)), JAN, '2026-12-06')).toEqual([['2027-01-05', 45, 'due']])
    expect(cardIn(with_(pay('2026-12-03'), buy('2026-12-04', 45)), { ...DEC, end: JAN.end }, '2026-12-06')).toEqual([['2026-12-05', 640, 'paid'], ['2027-01-05', 45, 'due']])
  })
})
test('CAL-15 a part of a credit card bill that is not paid stays late', () => {
  const YEAR = { start: '2026-12-01', end: '2027-02-28' }
  const cardIn = (ledger: typeof nov, today: string) => calendarIn(ledger, YEAR, today).filter((d) => d.kind === 'card').map((d) => [d.day, d.amount! / B, d.status, d.isNext ?? null])
  const of = (kind: 'transfer' | 'expense' | 'adjustment', happened_on: string, amount: number) =>
    entry({ id: 900 + Number(happened_on.slice(8)), kind, amount: amount * B, happened_on, account_id: kind === 'transfer' ? 1 : 4, category_id: null, ...(kind === 'transfer' && { name: 'Credit card payment', to_account_id: 4 }) })
  const with_ = (...more: ReturnType<typeof entry>[]) => ({ ...nov, transactions: [...nov.transactions, ...more] })
  expect(cardIn(with_(of('transfer', '2026-12-03', 100)), '2026-12-07')).toEqual([['2026-12-05', 100, 'paid', null], ['2026-12-05', 540, 'overdue', true]])
  // what was bought later is not late, and a bill of two months ago keeps its day
  const more = with_(of('expense', '2026-12-10', 1000))
  expect(cardIn(more, '2026-12-11')).toEqual([['2026-12-05', 640, 'overdue', true], ['2027-01-05', 1000, 'due', false]])
  expect(cardIn(more, '2027-01-06')).toEqual([['2026-12-05', 640, 'overdue', true], ['2027-01-05', 1000, 'overdue', false]])
  // the newer one is announced too, the older one was already
  expect(alertsOf(more, '2027-01-06').flatMap((a) => (a.topic === 'payment_due' && a.due.kind === 'card' ? [a.due.day] : []))).toEqual(['2027-01-05'])
  // set to 0 by hand
  expect(cardIn(with_(of('adjustment', '2026-12-06', 640), of('expense', '2026-12-10', 100)), '2026-12-11')).toEqual([['2027-01-05', 100, 'due', true]])
})
test('CAL-10 paydays on the 30th and 31st show once in a 30-day month', () => {
  const ledger = { ...nov, paydays: [{ day: 30 }, { day: 31 }] }
  const days = (range: typeof DEC) => calendarIn(ledger, range, TODAY).filter((d) => d.kind === 'payday').map((d) => d.day)
  expect(days({ start: '2026-11-01', end: '2026-11-30' })).toEqual(['2026-11-30'])
  expect(days(DEC)).toEqual(['2026-12-30', '2026-12-31'])
})
test('CAL-11 a loan is on the calendar only if it has a date', () => {
  const loans = calendarIn(nov, { start: '2026-11-01', end: '2027-01-31' }, TODAY).filter((d) => d.kind === 'loan')
  expect(loans.map((d) => [d.day, d.name, d.amount, d.isIncome])).toEqual([['2026-11-24', 'Mint', 300 * B, true], ['2026-11-30', 'Ploy', 300 * B, false]])
})

test('INS-05 the oldest unpaid payment is settled first, INS-07 and it ends', () => {
  const plan = nov.installments[0]!
  const unpaid = { ...nov, transactions: nov.transactions.filter((t) => !t.installment_id) }
  expect(nextInstallment(plan, unpaid)).toEqual({ payment: 4, day: '2026-11-05' })
  expect(nextInstallment(plan, nov)).toEqual({ payment: 5, day: '2026-12-05' })
  expect(paymentsLeft(plan, nov)).toBe(6)
  expect(nextInstallment({ ...plan, payment_count: 4 }, nov)).toBeNull()
})
test('taking back an earlier payment makes that one due again', () => {
  const pay = (due_on: string, plan: object) => entry({ happened_on: due_on, due_on, ...plan })
  const plan = nov.installments[0]!
  const laptop = { ...nov, transactions: [pay('2026-11-05', { installment_id: 1 }), pay('2027-01-05', { installment_id: 1 })] }
  expect(nextInstallment(plan, laptop)).toEqual({ payment: 5, day: '2026-12-05' })
  expect(unpaidUntil(laptop, '2027-02-28', TODAY).filter((d) => d.kind === 'installment').map((d) => [d.day, d.payment])).toEqual([['2026-12-05', 5], ['2027-02-05', 7]])
  const january = calendarIn(laptop, { start: '2027-01-01', end: '2027-01-31' }, TODAY).filter((d) => d.kind === 'installment')
  expect(january.map((d) => [d.status, d.payment])).toEqual([['paid', 6]])
  const rent = { ...nov, transactions: [pay('2026-11-01', { bill_id: 1 }), pay('2027-01-01', { bill_id: 1 })] }
  expect(nextBillDay(nov.bills[0]!, rent)).toBe('2026-12-01')
})
test('a payment made before the due day was changed still settles its month', () => {
  expect(nextBillDay({ ...nov.bills[1]!, due_day: 25 }, nov)).toBe('2026-12-25')
  expect(nextInstallment({ ...nov.installments[0]!, due_day: 25 }, nov)).toEqual({ payment: 5, day: '2026-12-25' })
})
test('a bill starts on its first due date after it was added', () => {
  const bill = { ...nov.bills[0]!, id: 99, created_at: '2026-11-22T03:00:00Z' }
  expect(nextBillDay({ ...bill, due_day: 1 }, nov)).toBe('2026-12-01')
  expect(nextBillDay({ ...bill, due_day: 22 }, nov)).toBe('2026-11-22')
})

describe('splitting a price', () => {
  const split = (price: number, ...friends: (number | null)[]) => {
    const { friends: shares, own } = splitPrice(price * B, friends.map((share, i) => ({ person: `P${i}`, share_amount: share && share * B })))
    return [...shares.map((f) => f.share / B), own / B]
  }
  test('SUB-03 an equal split includes the user', () => {
    expect(split(240, null, null, null)).toEqual([60, 60, 60, 60])
    expect(split(438, null)).toEqual([219, 219])
  })
  test('SUB-04 shares always add up', () => expect(split(100, null, null)).toEqual([33.33, 33.33, 33.34]))
  test('SUB-05 one person has their own share', () => expect(split(400, 150, null, null)).toEqual([150, 83.33, 83.33, 83.34]))
  test('SUB-06 friends cannot owe more than the price', () => expect(refusal(() => split(400, 300, 150))).toBe('The shares are {amount} above the price.'))
  test('SUB-07 friends can pay it all', () => expect(split(400, 400)).toEqual([400, 0]))
})

test('LON-04 both directions add up', () => {
  const states = loanStates(nov)
  expect(owedTotals(states)).toEqual({ toUser: 519 * B, byUser: 300 * B })
  expect(states.find((s) => s.loan.person === 'Ploy')).toMatchObject({ total: 500 * B, left: 300 * B })
})
