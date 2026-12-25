import { addDays, addMonths, firstOfMonth } from '../dates'
import { sum } from '../money'
import { startOfWeek } from './month-calendar'
import type { Due } from './schedule'
import type { Day } from '../types'

const WEEKS = 5

/** The five weeks on the calendar. Page 0 starts with the week of today. */
export function fiveWeeks(today: Day, weekStart: 0 | 1, page: number): { start: Day; end: Day } {
  const start = addDays(startOfWeek(today, weekStart), page * WEEKS * 7)
  return { start, end: addDays(start, WEEKS * 7 - 1) }
}

export type DueGroup = 'subscriptions' | 'installments' | 'bills' | 'income'
export function groupOf({ kind, isIncome }: Pick<Due, 'kind' | 'isIncome'>): DueGroup {
  if (isIncome) return 'income'
  return kind === 'subscription' ? 'subscriptions' : kind === 'installment' ? 'installments' : 'bills'
}

const total = (dues: Due[]) => sum(dues, (due) => due.amount ?? 0)

/** What to say first: what is overdue, or else what leaves in the first days of next month, or in the coming week. */
export function leavingSoon(unpaid: Due[], today: Day, until: Day) {
  const toPay = unpaid.filter((due) => !due.isIncome)
  const between = (start: Day, end: Day) => toPay.filter((due) => due.day >= start && due.day <= end)
  const nextMonth = addMonths(firstOfMonth(today), 1)
  const overdue = toPay.filter((due) => due.status === 'overdue')
  const monthStart = addDays(nextMonth, 4) <= until ? between(nextMonth, addDays(nextMonth, 4)) : []
  const [when, dues] = overdue.length ? (['overdue', overdue] as const) : monthStart.length ? (['month start', monthStart] as const) : (['week', between(today, addDays(today, 6))] as const)
  return { when, dues, amount: total(dues), total: total(toPay), nextMonth }
}
