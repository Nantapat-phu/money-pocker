import { addMonths, dayIn, dayOfMonth, firstOfMonth, todayInThailand } from './dates'
import { accountBalances } from './ledger'
import { loanStates } from './loans'
import { splitPrice } from './shares'
import type { Bill, Day, Installment, Ledger, Satang, Subscription } from './types'

export type DueKind = 'subscription' | 'installment' | 'bill' | 'card' | 'loan' | 'payday'
export type Due = {
  kind: DueKind
  /** Row it comes from. For a payday it is the day of the month. */
  id: number
  day: Day
  name: string
  /** What the user pays, or gets when `isIncome`. Empty for a payday. */
  amount: Satang | null
  isIncome: boolean
  status: 'due' | 'overdue' | 'paid'
  category_id: number | null
  /** Which payment this is, for an installment. */
  payment?: number
}

type Range = { start: Day; end: Day }
type Payable = Pick<Ledger, 'transactions' | 'subscription_members' | 'loans'>

const statusOn = (day: Day, today: Day) => (day < today ? 'overdue' : 'due')

/** The months from one day's month to another's, first days. */
function monthsBetween(from: Day, to: Day): Day[] {
  const months = []
  for (let month = firstOfMonth(from); month <= to; month = addMonths(month, 1)) months.push(month)
  return months
}

export const ownShare = (subscription: Subscription, { subscription_members }: Pick<Ledger, 'subscription_members'>) =>
  splitPrice(subscription.price, subscription_members.filter((m) => m.subscription_id === subscription.id)).own

export const paymentsMade = (plan: Installment, { transactions }: Pick<Ledger, 'transactions'>) =>
  plan.paid_before + transactions.filter((t) => t.installment_id === plan.id).length
export const paymentsLeft = (plan: Installment, ledger: Pick<Ledger, 'transactions'>) => plan.payment_count - paymentsMade(plan, ledger)

/** Due date of a payment, counted from 1. */
const installmentDay = (plan: Installment, payment: number) =>
  dayIn(addMonths(plan.first_month, payment - plan.paid_before - 1), plan.due_day)
export function nextInstallment(plan: Installment, ledger: Pick<Ledger, 'transactions'>) {
  const payment = paymentsMade(plan, ledger) + 1
  return payment > plan.payment_count ? null : { payment, day: installmentDay(plan, payment) }
}

/** The oldest due date of a bill that is not paid. A bill starts on its first due date after it was added. */
export function nextBillDay(bill: Bill, { transactions }: Pick<Ledger, 'transactions'>): Day {
  const last = transactions.reduce((max, t) => (t.bill_id === bill.id && t.due_on! > max ? t.due_on! : max), '')
  if (last) return dayIn(addMonths(firstOfMonth(last), 1), bill.due_day)
  const added = todayInThailand(new Date(bill.created_at))
  const first = dayIn(added, bill.due_day)
  return first >= added ? first : dayIn(addMonths(firstOfMonth(added), 1), bill.due_day)
}

/** Everything unpaid with a date up to `until`, oldest first. Overdue payments stay until they are paid. */
export function unpaidUntil(ledger: Ledger, until: Day, today: Day): Due[] {
  const dues: Due[] = []
  const add = (due: Omit<Due, 'status' | 'isIncome'> & { isIncome?: boolean }) =>
    dues.push({ isIncome: false, ...due, status: statusOn(due.day, today) })

  for (const plan of ledger.subscriptions) {
    const amount = ownShare(plan, ledger)
    for (let n = 0, day = plan.next_due_on; day <= until; day = addMonths(plan.next_due_on, ++n))
      add({ kind: 'subscription', id: plan.id, day, name: plan.name, amount, category_id: plan.category_id })
  }
  for (const plan of ledger.installments) {
    for (let payment = paymentsMade(plan, ledger) + 1; payment <= plan.payment_count; payment++) {
      const day = installmentDay(plan, payment)
      if (day > until) break
      add({ kind: 'installment', id: plan.id, day, name: plan.name, amount: plan.payment_amount, category_id: plan.category_id, payment })
    }
  }
  for (const bill of ledger.bills)
    for (const month of monthsBetween(nextBillDay(bill, ledger), until)) {
      const day = dayIn(month, bill.due_day)
      if (day <= until) add({ kind: 'bill', id: bill.id, day, name: bill.name, amount: bill.amount, category_id: bill.category_id })
    }
  const balances = accountBalances(ledger)
  for (const card of ledger.accounts) {
    const owed = -(balances.get(card.id) ?? 0)
    if (card.kind !== 'credit_card' || !card.bill_day || owed <= 0) continue
    const day = nextOn(card.bill_day, today)
    if (day <= until) add({ kind: 'card', id: card.id, day, name: card.name, amount: owed, category_id: null })
  }
  for (const { loan, left } of loanStates(ledger))
    if (left > 0 && loan.due_on && loan.due_on <= until)
      add({ kind: 'loan', id: loan.id, day: loan.due_on, name: loan.person, amount: left, isIncome: loan.direction === 'lent', category_id: null })

  return dues.sort(byDay)
}
const byDay = (a: Due, b: Due) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0)

/** The first time a day of the month comes round, today included. */
export function nextOn(day: number, today: Day): Day {
  const thisMonth = dayIn(today, day)
  return thisMonth >= today ? thisMonth : dayIn(addMonths(firstOfMonth(today), 1), day)
}

function paidIn(ledger: Payable & Pick<Ledger, 'subscriptions' | 'installments' | 'bills'>, range: Range): Due[] {
  const paid = new Map<string, Due>()
  const inRange = (day: Day | null): day is Day => day !== null && day >= range.start && day <= range.end
  const add = (kind: DueKind, row: { id: number; name: string; category_id: number }, day: Day, amount: Satang, payment?: number) =>
    paid.set(`${kind}:${row.id}:${day}`, { kind, id: row.id, day, name: row.name, amount, isIncome: false, status: 'paid', category_id: row.category_id, ...(payment && { payment }) })
  // a plan that friends pay in full leaves no expense, only their loans
  for (const loan of ledger.loans) {
    const plan = ledger.subscriptions.find((s) => s.id === loan.subscription_id)
    if (plan && inRange(loan.subscription_due_on)) add('subscription', plan, loan.subscription_due_on, 0)
  }
  const made = new Map<number, number>()
  for (const entry of [...ledger.transactions].sort((a, b) => ((a.due_on ?? '') < (b.due_on ?? '') ? -1 : 1))) {
    const subscription = ledger.subscriptions.find((s) => s.id === entry.subscription_id)
    const installment = ledger.installments.find((i) => i.id === entry.installment_id)
    const bill = ledger.bills.find((b) => b.id === entry.bill_id)
    if (installment) made.set(installment.id, (made.get(installment.id) ?? installment.paid_before) + 1)
    if (!inRange(entry.due_on)) continue
    if (subscription) add('subscription', subscription, entry.due_on, entry.amount)
    if (installment) add('installment', installment, entry.due_on, entry.amount, made.get(installment.id))
    if (bill) add('bill', bill, entry.due_on, entry.amount)
  }
  return [...paid.values()]
}

function paydaysIn(paydays: Ledger['paydays'], range: Range, today: Day): Due[] {
  const days = new Set<Day>()
  for (const month of monthsBetween(range.start, range.end))
    for (const { day } of paydays) {
      const on = dayIn(month, day)
      if (on >= range.start && on <= range.end) days.add(on)
    }
  return [...days].map((day) => ({ kind: 'payday', id: dayOfMonth(day), day, name: 'Payday', amount: null, isIncome: true, status: day < today ? 'paid' : 'due', category_id: null }))
}

/** Every date to show between two days: paid, still to pay, overdue, and paydays. */
export function calendarIn(ledger: Ledger, range: Range, today: Day): Due[] {
  const unpaid = unpaidUntil(ledger, range.end, today).filter((due) => due.day >= range.start)
  return [...paydaysIn(ledger.paydays, range, today), ...paidIn(ledger, range), ...unpaid].sort(byDay)
}
