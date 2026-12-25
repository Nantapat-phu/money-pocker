import { addDays, addMonths, eachDay } from '../dates'
import type { Day, Ledger } from '../types'

export type LoggedDay = { day: Day; count: number; /** The user said that nothing was spent. */ isNoSpend: boolean }

/** The first of the days that go back some months from today. */
export const longBack = (today: Day, months: number): Day => addDays(addMonths(today, -months), 1)

/** How many entries every day has, of any kind. */
export function entriesByDay({ transactions, no_spend_days }: Pick<Ledger, 'transactions' | 'no_spend_days'>, start: Day, end: Day): LoggedDay[] {
  const byDay = Map.groupBy(transactions, (t) => t.happened_on)
  const marked = new Set(no_spend_days.map((d) => d.day))
  return eachDay(start, end).map((day) => ({ day, count: byDay.get(day)?.length ?? 0, isNoSpend: marked.has(day) }))
}
