'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { limitsIn } from '@/domain/limits'
import { sum } from '@/domain/money'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { LimitMeter, LimitPill } from '../goals/limit-use'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'

const SHOWN = 4
/** With this many days of entries the model learns the pattern of the user. */
const ENOUGH_DAYS = 60

/** The wants that take the most, next to their limits. */
export function WantsCard({ now, period, isNow }: ShownMonth) {
  const { t, tName, dates } = useI18n()
  const { base, ledger } = useSite()
  const wants = useMemo(() => limitsIn(ledger, period).filter((l) => l.category.necessity === 'want' && (l.spent || l.limit)), [ledger, period])
  const over = wants.filter((l) => l.state === 'over')
  const spent = sum(wants, (l) => l.spent)
  const say = { spent: baht(spent), limit: baht(sum(wants, (l) => l.limit ?? 0)), month: dates.month(period.month) }
  // the sum of the limits says nothing about a category without one
  const hasLimits = wants.length > 0 && wants.every((l) => l.limit)
  const forecast = { amount: baht(now.wantsTotal), day: dates.long(now.period.end), days: now.daysOfData }

  return (
    <section className="card wants-card">
      <div className="row"><h2>{t('Where to cut')}</h2><Link href={`${base}/goals`}>{t('All limits')}</Link></div>
      <p className="sub">
        {!wants.length ? t('Nothing spent on wants yet.') : !over.length ? t('No want is past its limit.') : over.length === 1 ? t('{category} is the only want past its limit.', { category: tName(over[0]!.category.name) }) : t('{n} wants are past their limits.', { n: over.length })}
      </p>
      <ul>
        {wants.toSorted((a, b) => b.spent - a.spent).slice(0, SHOWN).map(({ category, isPaid, ...use }) => (
          <li key={category.id}>
            <div className="row">
              <span><span className="emoji" aria-hidden>{category.emoji}</span> <b>{tName(category.name)}</b> <span className="sub note">{use.limit ? t('{spent} of {limit}', { spent: baht(use.spent), limit: baht(use.limit) }) : t('{amount} spent', { amount: baht(use.spent) })}</span></span>
              <LimitPill use={use} isPaid={isPaid} />
            </div>
            <LimitMeter use={use} isWant />
          </li>
        ))}
      </ul>
      {wants.length > 0 && (
        <p className="sub note">
          {isNow ? (hasLimits ? t('Wants are at {spent} of {limit}.', say) : t('Wants are at {spent}.', say)) : hasLimits ? t('Wants came to {spent} of {limit} in {month}.', say) : t('Wants came to {spent} in {month}.', say)}{' '}
          {isNow && now.daysLeft > 0 && (now.method === 'ml'
            ? t('ML expects {amount} by {day}, from {days} days of entries.', forecast)
            : t('Your daily average takes them to {amount} by {day}.', forecast))}{' '}
          {isNow && now.daysLeft > 0 && now.method === 'formula' && now.daysOfData < ENOUGH_DAYS && t('With 60 days of entries ML works it out, which is more exact.')}
        </p>
      )}
    </section>
  )
}
