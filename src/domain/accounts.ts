import { eachDay } from './dates'
import { accountBalances, change } from './ledger'
import { sum } from './money'
import type { Account, Day, Ledger, Satang, Transaction } from './types'

export const activeAccounts = (accounts: Account[]) => accounts.filter((a) => !a.removed_at)
export const mainAccount = (accounts: Account[]) => accounts.find((a) => a.is_main) ?? activeAccounts(accounts)[0]
export const holdsMoney = (account: Account) => account.kind !== 'credit_card'

/** Money at hand and what the credit cards still have to be paid. Removed accounts count too, so no money disappears. */
export function haveAndOwe(ledger: Pick<Ledger, 'accounts' | 'transactions'>) {
  const balances = accountBalances(ledger)
  const owe = sum(ledger.accounts, (a) => (holdsMoney(a) ? 0 : Math.max(0, -balances.get(a.id)!)))
  return { have: sum(balances.values(), (b) => b) + owe, owe }
}

/** Entries of one account, with what each one did to its balance. */
export const movesOf = (transactions: Transaction[], id: number): { entry: Transaction; amount: Satang }[] =>
  transactions.flatMap((entry) => {
    if (entry.account_id === id) return [{ entry, amount: change(entry) }]
    return entry.to_account_id === id ? [{ entry, amount: entry.amount }] : []
  })

/** What one account held at the end of each day. */
export function accountDays({ accounts, transactions }: Pick<Ledger, 'accounts' | 'transactions'>, id: number, range: { start: Day; end: Day }) {
  let balance = accounts.find((a) => a.id === id)?.opening_balance ?? 0
  const changes = new Map<Day, Satang>()
  for (const { entry, amount } of movesOf(transactions, id)) {
    if (entry.happened_on < range.start) balance += amount
    else changes.set(entry.happened_on, (changes.get(entry.happened_on) ?? 0) + amount)
  }
  return eachDay(range.start, range.end).map((day) => ({ day, balance: (balance += changes.get(day) ?? 0) }))
}
