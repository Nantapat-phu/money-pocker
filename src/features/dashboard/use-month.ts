import { useMemo, useState } from 'react'
import { addMonths } from '@/domain/dates'
import { outlook } from '@/domain/insights/forecast'
import { entriesIn } from '@/domain/ledger/ledger'
import { periodNamed, periodOf } from '@/domain/periods'
import type { Day } from '@/domain/types'
import { useSite } from '../site/site-provider'

/** The month a page shows, and what its month picker needs. */
export function useMonth() {
  const { ledger, today } = useSite()
  const startDay = ledger.profile.month_start_day
  const thisMonth = periodOf(today, startDay).month
  // no month means the one that goes on, also when a tab stays open into the next
  const [month, setMonth] = useState<Day | null>(null)

  const now = useMemo(() => outlook(ledger, today), [ledger, today])
  const period = useMemo(() => periodNamed(month ?? thisMonth, startDay), [month, thisMonth, startDay])
  const entries = useMemo(() => entriesIn(ledger.transactions, period), [ledger.transactions, period])
  // one empty month before it can be reached too, to see that there is nothing earlier
  const first = useMemo(() => periodOf(ledger.transactions.reduce((day, { happened_on }) => (happened_on < day ? happened_on : day), today), startDay).month, [ledger.transactions, today, startDay])
  return {
    shown: { now, period, entries, isNow: period.month === thisMonth },
    picker: { value: period.month, min: addMonths(first, -1), max: thisMonth, onChange: (next: Day) => setMonth(next === thisMonth ? null : next) },
    backToNow: () => setMonth(null),
  }
}
