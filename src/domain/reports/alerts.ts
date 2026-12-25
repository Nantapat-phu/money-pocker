import { addDays } from '../dates'
import { outlook } from '../insights/forecast'
import { limitsIn, spendingUse, type LimitUse } from '../insights/limits'
import { sum } from '../money'
import { periodOf } from '../periods'
import { unpaidUntil, type Due } from '../calendar/schedule'
import type { Category, Day, Ledger, Satang } from '../types'

/** What an alert is about. Together these three are told once, by mail and in the site. `period_on` is the first day of the month, or the day a payment is due. */
export type AlertKey = { topic: 'limit_near' | 'limit_over' | 'wants_forecast' | 'payment_due' | 'loan_due'; subject: string; period_on: Day }
export type Alert =
  /** `name` is the category, or null for the limit for all spending. */
  | (AlertKey & { topic: 'limit_near' | 'limit_over'; name: string | null; spent: Satang; limit: Satang })
  /** `spent` is what the wants are likely to be at the end of the month. */
  | (AlertKey & { topic: 'wants_forecast'; spent: Satang; limit: Satang })
  | (AlertKey & { topic: 'payment_due' | 'loan_due'; due: Due })

export const keyOf = ({ topic, subject, period_on }: AlertKey) => `${topic} ${subject} ${period_on}`
export const partOfKey = ({ topic, subject, period_on }: AlertKey): AlertKey => ({ topic, subject, period_on })

const DAYS_BEFORE = 2
/** After this a payment that is late is only on Upcoming. */
const LATE_DAYS = 14

/** Everything that needs a look today, the worst first in each kind. */
export function alertsOf(ledger: Ledger, today: Day): Alert[] {
  const period = periodOf(today, ledger.profile.month_start_day)
  const period_on = period.month
  const limits = limitsIn(ledger, period)

  const about = (use: LimitUse, category: Category | null): Alert[] => {
    // rent takes its whole limit every month, so only more than that is news
    if (use.state !== 'over' && (use.state !== 'near' || category?.necessity === 'need')) return []
    return [{ topic: use.state === 'over' ? 'limit_over' : 'limit_near', subject: category ? `category:${category.id}` : 'all', period_on, name: category?.name ?? null, spent: use.spent, limit: use.limit! }]
  }
  const used = [...about(spendingUse(ledger, period, null), null), ...limits.flatMap((use) => about(use, use.category))]

  const wants = limits.filter((l) => l.category.necessity === 'want' && (l.spent || l.limit))
  const limit = sum(wants, (l) => l.limit ?? 0)
  const expected = Math.round(outlook(ledger, today).wantsTotal)
  // the sum of the limits says nothing about a category without one
  const isHeadingOver = wants.length > 0 && wants.every((l) => l.limit) && expected > limit
  const forecast: Alert[] = isHeadingOver ? [{ topic: 'wants_forecast', subject: '', period_on, spent: expected, limit }] : []

  const dues = unpaidUntil(ledger, addDays(today, DAYS_BEFORE), today)
    .filter((due) => due.day >= addDays(today, -LATE_DAYS) && (due.kind !== 'loan' || due.day <= today))
    .map((due): Alert => ({ topic: due.kind === 'loan' ? 'loan_due' : 'payment_due', subject: `${due.kind}:${due.id}`, period_on: due.day, due }))

  const byTopic = (topic: Alert['topic']) => used.filter((a) => a.topic === topic)
  return [...byTopic('limit_over'), ...forecast, ...byTopic('limit_near'), ...dues]
}

/** The alerts that were not dismissed yet. */
export function newAlerts(ledger: Ledger, today: Day): Alert[] {
  const dismissed = new Set(ledger.notifications.filter((n) => n.dismissed_at).map((n) => keyOf(n as AlertKey)))
  return alertsOf(ledger, today).filter((alert) => !dismissed.has(keyOf(alert)))
}

export type AlertGroup = 'limits' | 'pay' | 'subscriptions' | 'loans'
export function alertGroup(alert: Alert): AlertGroup {
  if (alert.topic === 'loan_due') return 'loans'
  if (alert.topic !== 'payment_due') return 'limits'
  return alert.due.kind === 'subscription' ? 'subscriptions' : 'pay'
}
