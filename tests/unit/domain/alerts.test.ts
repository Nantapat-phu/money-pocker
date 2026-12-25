import { describe, expect, test } from 'vitest'
import { alertsOf, keyOf, newAlerts, type Alert } from '@/domain/reports/alerts'
import { applyChanges } from '@/domain/apply-changes'
import { dismissAlerts, restoreAlerts } from '@/domain/commands/alerts'
import type { Ledger, Transaction } from '@/domain/types'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const bare: Ledger = { ...nov, transactions: [], subscriptions: [], bills: [], installments: [], loans: [], spending_limits: [] }
const names = (alerts: Alert[]) => alerts.map(keyOf)
const limitOf = (name: string, baht: number) => ({ id: CATEGORY[name]!, category_id: CATEGORY[name]!, from_month: '2026-11-01', amount: baht * B })
const spent = (name: string, baht: number, more: Partial<Transaction> = {}) => entry({ category_id: CATEGORY[name]!, amount: baht * B, ...more })

describe('limits', () => {
  // the first of the month has no days behind it that could make a forecast
  const with_ = (name: string, limit: number, amount: number): Ledger => ({ ...bare, spending_limits: [limitOf(name, limit)], transactions: [spent(name, amount)] })
  const limits = (ledger: Ledger) => alertsOf(ledger, '2026-11-30').filter((a) => a.topic !== 'wants_forecast')

  test('NOT-01 a want has one alert from 80% on, however far it goes', () => {
    const id = CATEGORY.Entertainment
    expect(names(limits(with_('Entertainment', 700, 559)))).toEqual([])
    expect(names(limits(with_('Entertainment', 700, 560)))).toEqual([`limit_near category:${id} 2026-11-01`])
    expect(names(limits(with_('Entertainment', 700, 620)))).toEqual([`limit_near category:${id} 2026-11-01`])
  })
  test('NOT-02 over the limit is another alert', () => {
    const [alert] = limits(with_('Entertainment', 700, 701))
    expect(alert).toMatchObject({ topic: 'limit_over', name: 'Entertainment', spent: 701 * B, limit: 700 * B })
  })
  test('NOT-03 a need is quiet until it is over', () => {
    expect(limits(with_('Rent', 1500, 1500))).toEqual([])
    expect(limits(with_('Rent', 1500, 1600))).toMatchObject([{ topic: 'limit_over', name: 'Rent' }])
  })
  test('NOT-01 the limit for all spending is told like a want', () => {
    const ledger = { ...bare, spending_limits: [{ id: 1, category_id: null, from_month: '2026-11-01', amount: 1000 * B }], transactions: [spent('Food', 800)] }
    expect(limits(ledger)).toMatchObject([{ topic: 'limit_near', subject: 'all', name: null }])
  })
})

describe('forecast', () => {
  const forecast = (ledger: Ledger) => alertsOf(ledger, TODAY).filter((a) => a.topic === 'wants_forecast')
  test('NOT-04 wants that are heading over their limits', () => {
    const [alert, ...more] = forecast(nov)
    expect(more).toEqual([])
    expect(alert).toMatchObject({ limit: 2000 * B })
    expect(alert!.topic === 'wants_forecast' && Math.round((alert.spent - alert.limit) / B)).toBe(699)
    const learned = (baht: number): Ledger => ({ ...nov, forecasts: [{ made_on: TODAY, wants_to_come: (baht - 1934) * B, method: 'ml', days_of_data: 90 }] })
    // 1,979 is spent, 45 of it today, and a want of 35 is still to be paid, so there is no room for less than 2,014
    expect(forecast({ ...learned(2000), subscriptions: [] })).toEqual([])
    expect(forecast({ ...learned(2001), subscriptions: [] })).toHaveLength(1)
  })
  test('NOT-05 without a limit on every want there is nothing to compare with', () => {
    expect(forecast({ ...nov, spending_limits: [] })).toEqual([])
    expect(forecast({ ...nov, spending_limits: nov.spending_limits.filter((l) => l.category_id !== CATEGORY.Shopping) })).toEqual([])
  })
})

describe('payments', () => {
  const due: Ledger = {
    ...bare,
    subscriptions: [nov.subscriptions[2]!],
    installments: [{ ...nov.installments[0]!, due_day: 25 }],
    bills: [{ ...nov.bills[0]!, due_day: 25 }],
    accounts: nov.accounts.map((a) => (a.id === 4 ? { ...a, bill_day: 25 } : a)),
    transactions: [entry({ account_id: 4, category_id: CATEGORY.Rent })],
  }
  const payments = (ledger: Ledger, day: string) => alertsOf(ledger, day).filter((a) => a.topic === 'payment_due')

  test('NOT-07, NOT-08 every kind of payment is announced from 2 days before, once', () => {
    expect(payments(due, '2026-11-22')).toEqual([])
    const first = names(payments(due, '2026-11-23'))
    expect(first.sort()).toEqual(['bill:1', 'card:4', 'installment:1', 'subscription:3'].map((subject) => `payment_due ${subject} 2026-11-25`))
    expect(names(payments(due, '2026-11-24')).sort()).toEqual(first)
  })
  test('NOT-09 a bill on day 31 is announced for the last day of a short month', () => {
    const ledger = { ...bare, bills: [{ ...nov.bills[0]!, due_day: 31 }] }
    // October is not paid either, but that was more than two weeks ago
    const isNovember = (a: Alert) => a.topic === 'payment_due' && a.due.day === '2026-11-30'
    expect(payments(ledger, '2026-11-27').filter(isNovember)).toEqual([])
    expect(payments(ledger, '2026-11-28').filter(isNovember)).toHaveLength(1)
  })
  test('NOT-10 what is paid is not announced', () => {
    const paid = entry({ happened_on: '2026-11-20', bill_id: 1, due_on: '2026-11-25', category_id: CATEGORY.Rent })
    expect(payments({ ...bare, bills: due.bills, transactions: [paid] }, '2026-11-23')).toEqual([])
  })
  test('a payment that is late stays, but not for ever', () => {
    const ledger = { ...bare, installments: due.installments }
    expect(payments(ledger, '2026-12-05')).toHaveLength(1)
    expect(names(payments(ledger, '2026-12-24'))).toEqual(['payment_due installment:1 2026-12-25'])
  })
  test('a payment that is due twice in one month is announced twice', () => {
    const ledger = { ...bare, subscriptions: due.subscriptions }
    const [first] = payments(ledger, '2026-11-24')
    const moved = { ...ledger, subscriptions: [{ ...ledger.subscriptions[0]!, next_due_on: '2026-11-30' }] }
    expect(names(payments(moved, '2026-11-30'))).not.toContain(keyOf(first!))
  })
})

test('NOT-11 a loan is announced on its day, both ways, until it is settled', () => {
  const loans = (ledger: Ledger, day: string) => alertsOf(ledger, day).filter((a) => a.topic === 'loan_due').map((a) => a.subject)
  expect(['2026-11-23', '2026-11-24', '2026-11-30'].map((day) => loans(nov, day))).toEqual([[], ['loan:1'], ['loan:1', 'loan:3']])
  const back = entry({ kind: 'loan_in', category_id: null, loan_id: 1, amount: 300 * B })
  expect(loans({ ...nov, transactions: [...nov.transactions, back] }, '2026-11-24')).toEqual([])
})

test('NOT-13, NOT-14 what is dismissed stays away, and clearing can be taken back', () => {
  const day = '2026-11-24'
  const step = (ledger: Ledger, changes: ReturnType<typeof dismissAlerts>) => applyChanges(ledger, changes)
  const all = alertsOf(nov, day)
  expect(all.length).toBeGreaterThan(3)
  const one = step(nov, dismissAlerts(nov, { alerts: [all[0]!] }, day))
  expect(names(newAlerts(one, day))).toEqual(names(all.slice(1)))

  const rest = newAlerts(one, day)
  const none = step(one, dismissAlerts(one, { alerts: rest }, day))
  expect(newAlerts(none, day)).toEqual([])
  const again = step(none, restoreAlerts(none, { alerts: rest }))
  expect(names(newAlerts(again, day))).toEqual(names(rest))
  // it has a row now, so this time that row changes
  expect(newAlerts(step(again, dismissAlerts(again, { alerts: rest }, day)), day)).toEqual([])
})
test('only alerts that are there can be dismissed', () => {
  expect(dismissAlerts(nov, { alerts: [{ topic: 'limit_over', subject: 'category:999', period_on: '2026-11-01' }] }, TODAY)).toEqual([])
  expect(() => dismissAlerts(nov, { alerts: 'all' as never }, TODAY)).toThrow()
})
