import { ALL_ENTRIES, ENTRY_TYPES, type EntryFilter } from '@/domain/ledger/entry-list'
import { firstOfMonth, isDay } from '@/domain/dates'
import { periodNamed, periodOf, weeksOf } from '@/domain/periods'
import type { Day, Ledger } from '@/domain/types'

type Chosen = { month: Day; filter: EntryFilter }

/** The month and the filters that an address asks for. What does not exist, such as a category that was removed, is left out. */
export function readAddress(params: Pick<URLSearchParams, 'get'>, ledger: Ledger, today: Day): Chosen {
  const { month_start_day: startDay, week_start_day: weekStart } = ledger.profile
  const idIn = (rows: { id: number }[], name: string) => rows.find((row) => row.id === Number(params.get(name)))?.id ?? null
  const firstDay = ledger.transactions.reduce((first, { happened_on }) => (happened_on < first ? happened_on : first), today)
  const [asked, firstMonth, thisMonth] = [params.get('month'), periodOf(firstDay, startDay).month, periodOf(today, startDay).month]
  const month = isDay(asked) && firstOfMonth(asked) === asked && asked >= firstMonth && asked <= thisMonth ? asked : thisMonth
  const week = weeksOf(periodNamed(month, startDay), weekStart).find(({ start }) => start === params.get('week') && start <= today)
  const filter: EntryFilter = {
    ...ALL_ENTRIES,
    type: ENTRY_TYPES.find((type) => type === params.get('type')) ?? 'all',
    categoryId: idIn(ledger.categories, 'category'),
    accountId: idIn(ledger.accounts, 'account'),
    week: week?.start ?? null,
  }
  return { month, filter }
}

/** The address of a list, without what everybody starts with. A search is never in it: it can hold a name, and addresses are written down on the way. */
export function writeAddress({ month, filter }: Chosen, thisMonth: Day): string {
  const parts = {
    month: month !== thisMonth && month,
    type: filter.type !== 'all' && filter.type,
    category: filter.categoryId,
    account: filter.accountId,
    week: filter.week,
  }
  const query = new URLSearchParams(Object.entries(parts).flatMap(([name, value]) => (value ? [[name, String(value)]] : [])))
  return query.size ? `?${query}` : ''
}
