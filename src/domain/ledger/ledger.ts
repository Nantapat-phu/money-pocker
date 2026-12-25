import { eachDay } from '../dates'
import { sum } from '../money'
import { isWithin } from '../periods'
import type { Category, Day, Ledger, Satang, Transaction } from '../types'

type Range = { start: Day; end: Day }

/** What an entry does to the account it is on. Loans, transfers and adjustments move money but are not income or spending. */
export const change = ({ kind, amount }: Transaction): Satang =>
  kind === 'expense' || kind === 'transfer' || kind === 'loan_out' ? -amount : amount

/** Balance of every account, removed ones too, so that no money disappears with them. */
export function accountBalances({ accounts, transactions }: Pick<Ledger, 'accounts' | 'transactions'>): Map<number, Satang> {
  const balances = new Map(accounts.map((account) => [account.id, account.opening_balance]))
  const add = (id: number, amount: Satang) => balances.set(id, (balances.get(id) ?? 0) + amount)
  for (const entry of transactions) {
    add(entry.account_id, change(entry))
    if (entry.to_account_id !== null) add(entry.to_account_id, entry.amount)
  }
  return balances
}
export const totalBalance = (ledger: Pick<Ledger, 'accounts' | 'transactions'>) => sum(accountBalances(ledger).values(), (b) => b)

export const entriesIn = (transactions: Transaction[], range: Range) => transactions.filter((t) => isWithin(t.happened_on, range))
export const totalOf = (transactions: Transaction[], kind: 'income' | 'expense') =>
  sum(transactions, (t) => (t.kind === kind ? t.amount : 0))

export function spendingByCategory(transactions: Transaction[]): Map<number, Satang> {
  const totals = new Map<number, Satang>()
  for (const { kind, category_id, amount } of transactions)
    if (kind === 'expense') totals.set(category_id!, (totals.get(category_id!) ?? 0) + amount)
  return totals
}

export function wantsAndNeeds(transactions: Transaction[], categories: Category[]) {
  const wants = new Set(categories.filter((c) => c.necessity === 'want').map((c) => c.id))
  const spent = totalOf(transactions, 'expense')
  const want = sum(transactions, (t) => (t.kind === 'expense' && wants.has(t.category_id!) ? t.amount : 0))
  return { want, need: spent - want }
}
/** The wants that show how somebody spends. A payment with a due date comes once, but a subscription every month. */
export function wantHabits(transactions: Transaction[], categories: Category[]): Transaction[] {
  const wants = new Set(categories.filter((c) => c.necessity === 'want').map((c) => c.id))
  return transactions.filter((t) => t.kind === 'expense' && wants.has(t.category_id!) && (t.due_on === null || t.subscription_id !== null))
}

/** Money in all accounts at the end of each day. A day without entries keeps the balance of the day before. */
export function dailyBalances(ledger: Pick<Ledger, 'accounts' | 'transactions'>, range: Range) {
  let balance = sum(ledger.accounts, (a) => a.opening_balance)
  const changes = new Map<Day, Satang>()
  for (const entry of ledger.transactions) {
    const amount = entry.kind === 'transfer' ? 0 : change(entry)
    if (entry.happened_on < range.start) balance += amount
    else changes.set(entry.happened_on, (changes.get(entry.happened_on) ?? 0) + amount)
  }
  return eachDay(range.start, range.end).map((day) => ({ day, balance: (balance += changes.get(day) ?? 0) }))
}
export const belowZero = (days: { day: Day; balance: Satang }[]) => days.filter((d) => d.balance < 0)

/** The longest run of days in a row that have an entry. */
export function longestRun(counts: number[]) {
  let [run, longest] = [0, 0]
  for (const count of counts) longest = Math.max(longest, (run = count ? run + 1 : 0))
  return longest
}

/** The newest file that was imported. */
export const lastBatch = ({ import_batches }: Ledger) => import_batches.reduce((last, batch) => Math.max(last, batch.id), 0)
