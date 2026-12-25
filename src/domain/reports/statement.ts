import { change, entriesIn } from '../ledger/ledger'
import { sum } from '../money'
import type { Range } from './report'
import type { Category, Ledger, Satang, Transaction } from '../types'

export type StatementRow = {
  entry: Transaction
  category?: Category
  /** What the entry does to all accounts together. Moving money between two of them does nothing. */
  amount: Satang
  /** All accounts together after the entry. */
  balance: Satang
}
export type Statement = {
  range: Range
  opening: Satang
  closing: Satang
  moneyIn: Satang
  moneyOut: Satang
  /** The oldest first. */
  rows: StatementRow[]
  /** The same money added up. Money out comes first, the largest first. */
  groups: StatementGroup[]
  /** Not when only some categories are in it, as other entries are missing then. */
  hasBalance: boolean
}
/** One category, or for an entry without one its kind, such as money lent. */
export type StatementGroup = { category?: Category; kind: Transaction['kind']; count: number; amount: Satang }

const effect = (entry: Transaction): Satang => change(entry) + (entry.to_account_id === null ? 0 : entry.amount)

/** The entries of some days in the order they happened, as on a bank statement. With `categoryIds` only what is in those categories. */
export function statementOf(ledger: Ledger, range: Range, categoryIds: number[] | null = null): Statement {
  const categories = new Map(ledger.categories.map((c) => [c.id, c]))
  const opening = sum(ledger.accounts, (a) => a.opening_balance) + sum(ledger.transactions.filter((e) => e.happened_on < range.start), effect)
  let balance = opening
  const all = entriesIn(ledger.transactions, range)
    .toSorted((a, b) => a.happened_on.localeCompare(b.happened_on) || a.id - b.id)
    .map((entry): StatementRow => {
      const amount = effect(entry)
      balance += amount
      return { entry, category: categories.get(entry.category_id!), amount, balance }
    })
  const rows = categoryIds ? all.filter(({ category }) => category && categoryIds.includes(category.id)) : all
  return {
    range,
    opening,
    closing: balance,
    moneyIn: sum(rows, ({ amount }) => Math.max(amount, 0)),
    moneyOut: sum(rows, ({ amount }) => Math.max(-amount, 0)),
    rows,
    groups: groupsOf(rows),
    hasBalance: categoryIds === null,
  }
}

function groupsOf(rows: StatementRow[]): StatementGroup[] {
  const groups = new Map<number | string, StatementGroup>()
  for (const { entry, category, amount } of rows) {
    if (!amount) continue
    const key = category?.id ?? `${entry.kind} ${amount > 0}`
    const group = groups.get(key) ?? { category, kind: entry.kind, count: 0, amount: 0 }
    groups.set(key, { ...group, count: group.count + 1, amount: group.amount + amount })
  }
  return [...groups.values()].sort((a, b) => Number(a.amount > 0) - Number(b.amount > 0) || Math.abs(b.amount) - Math.abs(a.amount))
}

/** The categories with entries in some days: spending before income, the largest first. */
export function usedCategories(ledger: Ledger, range: Range) {
  const entries = entriesIn(ledger.transactions, range)
  return ledger.categories
    .map((category) => {
      const own = entries.filter((e) => e.category_id === category.id)
      return { category, count: own.length, total: sum(own, (e) => e.amount) }
    })
    .filter(({ count }) => count > 0)
    .sort((a, b) => a.category.kind.localeCompare(b.category.kind) || b.total - a.total)
}
