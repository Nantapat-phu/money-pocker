import { isCardPayment, movesOf } from '../ledger/accounts'
import { addDays, addMonths, dayIn, dayOfMonth, firstOfMonth, todayInThailand } from '../dates'
import { accountBalances } from '../ledger/ledger'
import { loanStates } from '../ledger/loans'
import { sum } from '../money'
import { splitOf } from './plans'
import type { Account, Bill, Day, Installment, Ledger, Satang, Subscription } from '../types'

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
  /** The oldest unpaid date of a plan goes first. */
  isNext?: boolean
  /** What paid it, when it is paid. */
  entry_id?: number
}

type Range = { start: Day; end: Day }
type Payable = Pick<Ledger, 'transactions' | 'subscription_members' | 'loans'>

const statusOn = (day: Day, today: Day) => (day < today ? 'overdue' : 'due')

/** The months from one day's month to another's, first days. */
export function monthsBetween(from: Day, to: Day): Day[] {
  const months = []
  for (let month = firstOfMonth(from); month <= to; month = addMonths(month, 1)) months.push(month)
  return months
}

export const ownShare = (subscription: Subscription, { subscription_members }: Pick<Ledger, 'subscription_members'>) =>
  splitOf(subscription, { subscription_members }).own

export const paymentsMade = (plan: Installment, { transactions }: Pick<Ledger, 'transactions'>) =>
  plan.paid_before + transactions.filter((t) => t.installment_id === plan.id).length
export const paymentsLeft = (plan: Installment, ledger: Pick<Ledger, 'transactions'>) => plan.payment_count - paymentsMade(plan, ledger)

/** The months a plan is paid for. By month and not by day, because the due day can be changed later. */
const settledMonths = ({ transactions }: Pick<Ledger, 'transactions'>, link: 'bill_id' | 'installment_id', id: number) =>
  new Set(transactions.filter((t) => t[link] === id && t.due_on).map((t) => firstOfMonth(t.due_on!)))

/** The payments of an installment that are still to make, oldest first. */
function installmentsDue(plan: Installment, ledger: Pick<Ledger, 'transactions'>) {
  const settled = settledMonths(ledger, 'installment_id', plan.id)
  return Array.from({ length: plan.payment_count - plan.paid_before }, (_, i) => ({ payment: plan.paid_before + i + 1, month: addMonths(plan.first_month, i) }))
    .filter(({ month }) => !settled.has(month))
    .map(({ payment, month }) => ({ payment, day: dayIn(month, plan.due_day) }))
}
export const nextInstallment = (plan: Installment, ledger: Pick<Ledger, 'transactions'>) => installmentsDue(plan, ledger)[0] ?? null

export const firstBillDay = (bill: Bill) => nextOn(bill.due_day, todayInThailand(new Date(bill.created_at)))
/** The due dates of a bill that are not paid, until a day. A bill starts on its first due date after it was added. */
function billDaysDue(bill: Bill, ledger: Pick<Ledger, 'transactions'>, until: Day): Day[] {
  const settled = settledMonths(ledger, 'bill_id', bill.id)
  const start = [firstBillDay(bill), ...settled].sort()[0]!
  return monthsBetween(start, until)
    .filter((month) => !settled.has(month))
    .map((month) => dayIn(month, bill.due_day))
    .filter((day) => day <= until)
}
export function nextBillDay(bill: Bill, ledger: Pick<Ledger, 'transactions'>): Day {
  const last = [...settledMonths(ledger, 'bill_id', bill.id), firstOfMonth(todayInThailand(new Date(bill.created_at)))].sort().at(-1)!
  return billDaysDue(bill, ledger, addMonths(last, 2))[0]!
}

/** Everything unpaid with a date up to `until`, oldest first. Overdue payments stay until they are paid. */
export function unpaidUntil(ledger: Ledger, until: Day, today: Day): Due[] {
  const dues: Due[] = []
  const add = (due: Omit<Due, 'status' | 'isIncome'> & { isIncome?: boolean }) =>
    dues.push({ isIncome: false, isNext: true, ...due, status: statusOn(due.day, today) })

  for (const plan of ledger.subscriptions) {
    const amount = ownShare(plan, ledger)
    // the round starts again on the day it is paid, so what comes after a late payment is counted from today
    const from = plan.next_due_on < today ? today : plan.next_due_on
    for (let n = 0, day = plan.next_due_on; day <= until; day = addMonths(from, ++n))
      add({ kind: 'subscription', id: plan.id, day, name: plan.name, amount, category_id: plan.category_id, isNext: n === 0 })
  }
  for (const plan of ledger.installments) {
    for (const [i, { payment, day }] of installmentsDue(plan, ledger).entries())
      if (day <= until) add({ kind: 'installment', id: plan.id, day, name: plan.name, amount: plan.payment_amount, category_id: plan.category_id, payment, isNext: i === 0 })
  }
  for (const bill of ledger.bills)
    for (const [i, day] of billDaysDue(bill, ledger, until).entries()) add({ kind: 'bill', id: bill.id, day, name: bill.name, amount: bill.amount, category_id: bill.category_id, isNext: i === 0 })
  for (const card of ledger.accounts)
    for (const [i, { day, amount }] of cardDues(card, ledger, today).entries())
      if (day <= until) add({ kind: 'card', id: card.id, day, name: card.name, amount, category_id: null, isNext: i === 0 })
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

/** A bill is made up some days before it is due. The site only knows the due day, so what is bought in the last days before it is for the next bill. */
const CLOSED_DAYS = 10
/** What is not paid yet of a credit card, by the bill it is on, and the bill each payment was for. A payment goes to what was bought first. */
function cardBills(card: Account, billDay: number, { transactions }: Pick<Ledger, 'transactions'>) {
  const moves = movesOf(transactions, card.id).sort((a, b) => (a.entry.happened_on < b.entry.happened_on ? -1 : a.entry.happened_on > b.entry.happened_on ? 1 : a.entry.id - b.entry.id))
  const unpaid: { bill: Day; amount: Satang }[] = []
  const paidFor = new Map<number, Day>()
  let credit = Math.max(0, card.opening_balance)
  for (const { entry, amount } of moves) {
    const day = entry.happened_on
    if (amount < 0) unpaid.push({ bill: nextOn(billDay, addDays(day, CLOSED_DAYS)), amount: -amount })
    else {
      const oldest = unpaid[0]?.bill
      paidFor.set(entry.id, oldest && oldest < day ? oldest : nextOn(billDay, day))
      credit += amount
    }
    while (credit > 0 && unpaid.length) {
      const part = Math.min(credit, unpaid[0]!.amount)
      credit -= part
      unpaid[0]!.amount -= part
      if (!unpaid[0]!.amount) unpaid.shift()
    }
  }
  return { unpaid, paidFor }
}
/** What has to be paid for a credit card: every late bill on its own day, the oldest first, and the rest on the next bill day. */
export function cardDues(card: Account, ledger: Pick<Ledger, 'accounts' | 'transactions'>, today: Day): { day: Day; amount: Satang }[] {
  const owed = -(accountBalances(ledger).get(card.id) ?? 0)
  if (card.kind !== 'credit_card' || !card.bill_day || owed <= 0) return []
  const late = cardBills(card, card.bill_day, ledger).unpaid.filter(({ bill }) => bill < today)
  const bills = new Map<Day, Satang>()
  for (const { bill, amount } of late) bills.set(bill, (bills.get(bill) ?? 0) + amount)
  const rest = owed - sum(late, (l) => l.amount)
  return [...[...bills].map(([day, amount]) => ({ day, amount })), ...(rest > 0 ? [{ day: nextOn(card.bill_day, today), amount: rest }] : [])]
}

function paidIn(ledger: Payable & Pick<Ledger, 'subscriptions' | 'installments' | 'bills' | 'accounts'>, range: Range): Due[] {
  const paid = new Map<string, Due>()
  const inRange = (day: Day | null): day is Day => day !== null && day >= range.start && day <= range.end
  const add = (kind: DueKind, row: { id: number; name: string; category_id?: number }, day: Day, amount: Satang, more: Partial<Due> = {}) =>
    paid.set(`${kind}:${row.id}:${day}${kind === 'card' ? `:${more.entry_id}` : ''}`, { kind, id: row.id, day, name: row.name, amount, isIncome: false, status: 'paid', category_id: row.category_id ?? null, ...more })
  // a plan that friends pay in full leaves no expense, only their loans
  for (const loan of ledger.loans) {
    const plan = ledger.subscriptions.find((s) => s.id === loan.subscription_id)
    if (plan && inRange(loan.subscription_due_on)) add('subscription', plan, loan.subscription_due_on, 0)
  }
  for (const { loan, left, total, repayments } of loanStates(ledger))
    if (left <= 0 && repayments.length && inRange(loan.due_on)) add('loan', { id: loan.id, name: loan.person }, loan.due_on, total, { isIncome: loan.direction === 'lent', entry_id: repayments.at(-1)!.id })
  const cards = new Map(ledger.accounts.filter((a) => a.bill_day).map((card) => [card.id, { card, paidFor: cardBills(card, card.bill_day!, ledger).paidFor }]))
  for (const entry of ledger.transactions) {
    const paidCard = isCardPayment(entry) && cards.get(entry.to_account_id!)
    const billDay = paidCard ? paidCard.paidFor.get(entry.id)! : null
    if (paidCard && inRange(billDay)) add('card', paidCard.card, billDay, entry.amount, { entry_id: entry.id })
    if (!inRange(entry.due_on)) continue
    const entry_id = entry.id
    const subscription = ledger.subscriptions.find((s) => s.id === entry.subscription_id)
    const installment = ledger.installments.find((i) => i.id === entry.installment_id)
    const bill = ledger.bills.find((b) => b.id === entry.bill_id)
    if (subscription) add('subscription', subscription, entry.due_on, entry.amount, { entry_id })
    if (installment) add('installment', installment, entry.due_on, entry.amount, { entry_id, payment: installment.paid_before + monthsBetween(installment.first_month, entry.due_on).length })
    if (bill) add('bill', bill, entry.due_on, entry.amount, { entry_id })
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
