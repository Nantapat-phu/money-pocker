import { expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { payCreditCard } from '@/domain/commands/accounts'
import { repayLoan } from '@/domain/commands/loans'
import { calendarIn, unpaidUntil } from '@/domain/schedule'
import { fiveWeeks, groupOf, leavingSoon, type DueGroup } from '@/domain/upcoming'
import { B, november, TODAY } from '../../support/november'

const nov = november()

test('the calendar starts with this week and shows five', () => {
  expect(fiveWeeks(TODAY, 1, 0)).toEqual({ start: '2026-11-16', end: '2026-12-20' })
  expect(fiveWeeks(TODAY, 0, 0)).toEqual({ start: '2026-11-22', end: '2026-12-26' })
  expect(fiveWeeks(TODAY, 1, 1)).toEqual({ start: '2026-12-21', end: '2027-01-24' })
})
test('CAL-08 it can be filtered by type', () => {
  const december = calendarIn(nov, { start: '2026-12-01', end: '2026-12-31' }, TODAY)
  const names = (group: DueGroup) => december.filter((due) => groupOf(due) === group).map((due) => due.name)
  expect(names('subscriptions')).toEqual(['Music family', 'Video plan', 'Cloud storage'])
  expect(names('installments')).toEqual(['Laptop'])
  expect(names('bills')).toEqual(['Rent', 'Credit card', 'Phone'])
  expect(names('income')).toEqual(['Payday', 'Payday'])
  const loans = calendarIn(nov, { start: '2026-11-23', end: '2026-11-30' }, TODAY).filter((due) => due.kind === 'loan')
  expect(loans.map(groupOf)).toEqual(['income', 'bills'])
})
test('what leaves soon', () => {
  const soon = (today: string, ledger = nov) => {
    const until = fiveWeeks(today, 1, 0).end
    const { when, dues, amount, total } = leavingSoon(unpaidUntil(ledger, until, today), today, until)
    return [when, dues.map((due) => due.name), amount / B, total / B]
  }
  expect(soon(TODAY)).toEqual(['month start', ['Rent', 'Laptop', 'Credit card'], 3_640, 4_804])
  expect(soon('2026-12-03')[0]).toBe('overdue')
  const quiet = { ...nov, bills: [], loans: [], subscriptions: [], installments: [], transactions: [] }
  expect(soon(TODAY, quiet)).toEqual(['week', [], 0, 0])
  expect(soon(TODAY, { ...quiet, subscriptions: nov.subscriptions })).toEqual(['week', ['Cloud storage'], 35, 314])
})
test('only the oldest unpaid date of a plan can be paid', () => {
  const rent = unpaidUntil(nov, '2027-02-10', TODAY).filter((due) => due.name === 'Rent')
  expect(rent.map((due) => due.isNext)).toEqual([true, false, false])
})
test('a loan that is settled and a card that is paid stay on their day, as paid', () => {
  const settled = applyChanges(nov, repayLoan(nov, { id: 1, amount: '300', accountId: 1, day: TODAY }, TODAY))
  const paid = applyChanges(settled, payCreditCard(settled, { id: 4, owed: 640 * B, from: 1 }, TODAY))
  const done = calendarIn(paid, { start: '2026-11-23', end: '2026-12-20' }, TODAY).filter((due) => due.status === 'paid')
  expect(done.map((due) => [due.day, due.name, due.amount! / B, paid.transactions.find((t) => t.id === due.entry_id)!.amount / B])).toEqual([['2026-11-24', 'Mint', 300, 300], ['2026-12-05', 'Credit card', 640, 640]])
})
