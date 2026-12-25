import { addMonths, dayOfMonth, firstOfMonth } from '../dates'
import { BAHT, median } from '../money'
import type { Day, Ledger, Satang, Transaction } from '../types'

const MONTHS_NEEDED = 3
const LEAST = 100 * BAHT
const AMOUNT_APART = 0.15
const DAYS_APART = 2

export type RepeatingCost = { name: string; amount: Satang; day: number; months: number; /** The last entry of it. */ entry: Transaction }

export const nameKey = (name: string) => name.trim().toLowerCase()

/** Spending that came once a month for some months in a row, and that is not on the calendar yet. The dearest first. */
export function repeatingCosts(ledger: Pick<Ledger, 'transactions' | 'subscriptions' | 'installments' | 'bills' | 'dismissed_suggestions'>, today: Day): RepeatingCost[] {
  const known = [...ledger.subscriptions, ...ledger.installments, ...ledger.bills].map((plan) => nameKey(plan.name))
  const isKnown = (key: string) => known.some((name) => key === name || key.startsWith(`${name} `) || key.startsWith(`${name},`))
  // a bill that was renamed after it was added here is still the same cost
  const isBill = ({ entry, day, amount }: RepeatingCost) => ledger.bills.some((b) => b.category_id === entry.category_id && b.due_day === day && b.amount === amount)
  const dismissed = new Set(ledger.dismissed_suggestions.map((d) => d.name_key))
  const expenses = ledger.transactions.filter((t) => t.kind === 'expense' && t.subscription_id === null && t.installment_id === null && t.bill_id === null)

  return [...Map.groupBy(expenses, (t) => nameKey(t.name))]
    .filter(([key]) => !dismissed.has(key) && !isKnown(key))
    .flatMap(([, entries]) => repeating(entries, today) ?? [])
    .filter((cost) => !isBill(cost))
    .sort((a, b) => b.amount - a.amount)
}

function repeating(entries: Transaction[], today: Day): RepeatingCost | null {
  const months = Map.groupBy(entries, (t) => firstOfMonth(t.happened_on))
  const onceIn = (month: Day) => (months.get(month)?.length === 1 ? months.get(month)![0]! : null)
  const thisMonth = firstOfMonth(today)
  const isPaid = onceIn(thisMonth) !== null
  const row: Transaction[] = []
  for (let ago = isPaid ? 0 : 1; ; ago++) {
    const entry = onceIn(addMonths(thisMonth, -ago))
    if (!entry) break
    row.push(entry)
  }
  // months further back that do not fit only make the row shorter
  while (row.length >= MONTHS_NEEDED && !isAlike(row)) row.pop()
  const last = row[0]
  if (!last || row.length < MONTHS_NEEDED) return null
  const day = dayOfMonth(last.happened_on)
  if (!isPaid && day <= dayOfMonth(today)) return null
  return { name: last.name, amount: last.amount, day, months: row.length, entry: last }
}
function isAlike(row: Transaction[]) {
  const [middle, days] = [median(row.map((t) => t.amount)), row.map((t) => dayOfMonth(t.happened_on))]
  return middle >= LEAST && row.every((t) => Math.abs(t.amount - middle) <= middle * AMOUNT_APART) && Math.max(...days) - Math.min(...days) <= DAYS_APART
}
