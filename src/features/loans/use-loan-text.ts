import { daysLate, isShare, type LoanState } from '@/domain/loans'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** What a loan was for and when it is due back, and how late it is. */
export function useLoanText() {
  const { t, dates } = useI18n()
  const { today } = useSite()
  return (state: LoanState) => {
    const { reason, due_on, subscription_due_on } = state.loan
    const isThisYear = (day: Day) => day.slice(0, 4) === today.slice(0, 4)
    const late = daysLate(state, today)
    const about = isShare(state.loan) ? t('{plan} for {month}', { plan: reason ?? '', month: isThisYear(subscription_due_on!) ? dates.month(subscription_due_on!) : dates.monthYear(subscription_due_on!) }) : reason
    const date = due_on ? (isThisYear(due_on) ? dates.short(due_on) : dates.shortYear(due_on)) : null
    return {
      about,
      detail: state.left <= 0
        ? about
        : about
        ? date ? t('{about}, back by {date}', { about, date }) : t('{about}, no date set', { about })
        : date ? t('Back by {date}', { date }) : t('No date set'),
      late: late === null || late < 0 ? null : late === 0 ? t('Due today') : late === 1 ? t('1 day late') : t('{count} days late', { count: late }),
    } // prettier-ignore
  }
}
