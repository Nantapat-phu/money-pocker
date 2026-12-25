import { BAHT, median } from '../money'
import type { Satang, Transaction } from '../types'

const ENOUGH = 5
const TIMES = 4
const AT_LEAST_MORE = 200 * BAHT

/** The middle amount of a category, or null when there are too few entries to say. */
export function usualAmount(transactions: Transaction[], categoryId: number): number | null {
  const amounts = transactions.filter((t) => t.kind === 'expense' && t.category_id === categoryId).map((t) => t.amount)
  return amounts.length < ENOUGH ? null : median(amounts)
}
/** About how many times the usual amount this is, or null when it is nothing special. */
export const timesUsual = (amount: Satang, usual: number | null) =>
  usual !== null && amount >= usual * TIMES && amount - usual >= AT_LEAST_MORE ? Math.round(amount / usual) : null
