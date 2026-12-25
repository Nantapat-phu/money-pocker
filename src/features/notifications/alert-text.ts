import type { Alert } from '@/domain/reports/alerts'
import { msg } from '@/domain/errors'
import type { DueKind } from '@/domain/calendar/schedule'
import { baht, bahtOf } from '@/i18n/format'
import type { Words } from '@/i18n/words'
import type { Section } from '../site/sections'

type AlertText = { title: string; about: string; emoji: string; page: Section }

export const GROUPS = [
  ['limits', msg('Limits')],
  ['pay', msg('To pay')],
  ['subscriptions', msg('Subscriptions')],
  ['loans', msg('Borrow and lend')],
] as const
const EMOJI: Partial<Record<DueKind, string>> = { subscription: '📺', installment: '🗓️', loan: '🤝' }

/** An alert in words, for the bell and for mail. */
export function alertText(alert: Alert, { t, tName, dates }: Pick<Words, 't' | 'tName' | 'dates'>): AlertText {
  if ('due' in alert) {
    const { kind, isIncome, day, status, amount } = alert.due
    const say = { name: tName(alert.due.name), amount: bahtOf(amount!) }
    return {
      title: kind === 'subscription' ? t('{name} renews for {amount}', say) : kind !== 'loan' ? t('{name} is due, {amount}', say) : isIncome ? t('{name} pays you back {amount}', say) : t('Pay back {name} {amount}', say),
      about: status === 'overdue' ? t('Was due on {day}', { day: dates.full(day) }) : dates.full(day),
      emoji: EMOJI[kind] ?? '🧾',
      page: kind === 'loan' ? 'loans' : 'upcoming',
    }
  }
  const [spent, limit] = [baht(alert.spent), baht(alert.limit)]
  const amount = baht(Math.abs(alert.limit - alert.spent))
  if (alert.topic === 'wants_forecast') return { title: t('Wants are heading {amount} over their limits', { amount }), about: t('About {spent} at the end of the month, limits {limit}', { spent, limit }), emoji: '⚠️', page: 'goals' }
  const isOver = alert.topic === 'limit_over'
  const title = alert.name === null
    ? isOver ? t('All spending is {amount} over its limit', { amount }) : t('{amount} is left for all spending', { amount })
    : isOver ? t('{name} is {amount} over its limit', { name: tName(alert.name), amount }) : t('{name} has {amount} left', { name: tName(alert.name), amount }) // prettier-ignore
  return { title, about: t('Limit {amount}', { amount: limit }), emoji: isOver ? '🚨' : '⚠️', page: 'goals' }
}
