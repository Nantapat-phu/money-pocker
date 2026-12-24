'use client'

import type { LimitUse } from '@/domain/limits'
import { baht } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'

/** What is left of a limit, in one word. */
export function LimitPill({ use: { spent, limit, state }, isPaid = false }: { use: LimitUse; isPaid?: boolean }) {
  const t = useT()
  if (!limit) return <span className="pill">{t('No limit')}</span>
  if (state === 'over') return <span className="pill is-over">{t('{amount} over', { amount: baht(spent - limit) })}</span>
  if (isPaid) return <span className="pill is-good">{t('Paid')}</span>
  return <span className={cx('pill', state === 'near' && 'is-near')}>{t('{amount} left', { amount: baht(limit - spent) })}</span>
}

export const LimitMeter = ({ use: { spent, limit, state }, isWant }: { use: LimitUse; isWant: boolean }) => (
  <span className="meter" aria-hidden><i className={cx(state === 'over' ? 'is-over' : isWant && 'is-want')} style={{ width: limit ? `${Math.min(100, (spent / limit) * 100)}%` : 0 }} /></span>
)
