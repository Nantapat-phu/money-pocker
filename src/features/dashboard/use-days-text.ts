import { dayOfMonth, daysBetween } from '@/domain/dates'
import type { Day } from '@/domain/types'
import { joinList } from '@/i18n/join'
import { useI18n } from '@/i18n/provider'

const FEW_DAYS = 5

/** 18 and 19 Nov, 3 to 9 Nov, or how many there are. */
export function useDaysText() {
  const { t, dates } = useI18n()
  return (days: Day[]) => {
    const [first, last] = [days[0]!, days.at(-1)!]
    const isRun = days.length > 3 && daysBetween(first, last) === days.length - 1
    if (!isRun && days.length > FEW_DAYS) return t('{n} days', { n: days.length })
    // the month is said once when it is the same
    const short = (day: Day) => (day !== last && day.slice(0, 7) === last.slice(0, 7) ? String(dayOfMonth(day)) : dates.short(day))
    return isRun ? t('{from} to {to}', { from: short(first), to: short(last) }) : joinList(t, days.map(short))
  }
}
