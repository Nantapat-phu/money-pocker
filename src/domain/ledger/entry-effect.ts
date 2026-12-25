import { applyChanges } from '../apply-changes'
import { addEntry, editEntry, type EntryInput } from '../commands/entries'
import { isDay } from '../dates'
import { RuleError } from '../errors'
import { outlook } from '../insights/forecast'
import { entriesIn, spendingByCategory, totalBalance } from './ledger'
import { limitIn } from '../insights/limits'
import { periodOf } from '../periods'
import type { Day, Ledger, Satang, Transaction } from '../types'

/** What a form would do to the month if it was saved now. As long as it cannot be saved, the numbers are those of today. */
export function effectOf(ledger: Ledger, input: EntryInput, today: Day, opened?: Transaction) {
  const { ledger: after, refusal } = tryIt(ledger, input, today, opened)
  const startDay = ledger.profile.month_start_day
  const thisMonth = periodOf(today, startDay)
  const month = (isDay(input.day) ? periodOf(input.day, startDay) : thisMonth).month
  const spentIn = (transactions: Transaction[]): Satang => spendingByCategory(entriesIn(transactions, thisMonth)).get(input.categoryId ?? 0) ?? 0
  return {
    refusal,
    /** The month the entry goes into, by its first calendar day. */
    month,
    thisMonth: thisMonth.month,
    isThisMonth: month === thisMonth.month,
    /** When an entry is being changed: whether it counted in this month so far. */
    wasThisMonth: opened !== undefined && periodOf(opened.happened_on, startDay).month === thisMonth.month,
    limit: limitIn(ledger.spending_limits, input.categoryId ?? 0, thisMonth.month),
    spentBefore: spentIn(ledger.transactions.filter((t) => t.id !== opened?.id)),
    spent: spentIn(after.transactions),
    balance: totalBalance(after),
    saving: outlook(after, today).saving,
  }
}
export type Effect = ReturnType<typeof effectOf>

function tryIt(ledger: Ledger, input: EntryInput, today: Day, opened?: Transaction): { ledger: Ledger; refusal: RuleError | null } {
  try {
    const changes = opened ? editEntry(ledger, { ...input, opened }, today) : addEntry(ledger, input, today)
    return { ledger: applyChanges(ledger, changes), refusal: null }
  } catch (error) {
    if (error instanceof RuleError) return { ledger, refusal: error }
    throw error
  }
}
