'use client'

import type { LimitUse } from '@/domain/insights/limits'
import { baht } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'

/** What is left of a limit. It only has a colour when it needs attention. */
export function LimitPill({ use: { spent, limit, state }, isPaid = false }: { use: LimitUse; isPaid?: boolean }) {
  const t = useT()
  if (!limit) return <span className="sub note">{t('No limit')}</span>
  if (state === 'over') return <span className="pill is-over">{t('{amount} over', { amount: baht(spent - limit) })}</span>
  if (isPaid) return <span className="sub note">{t('Paid')}</span>
  return <span className={state === 'near' ? 'pill is-near' : 'sub note'}>{t('{amount} left', { amount: baht(limit - spent) })}</span>
}

export const LimitMeter = ({ use: { spent, limit, state }, isWant }: { use: LimitUse; isWant: boolean }) => (
  <span className="meter" aria-hidden><i className={cx(state === 'over' ? 'is-over' : isWant && 'is-want')} style={{ '--part': limit ? Math.min(1, spent / limit) : 0 }} /></span>
)
