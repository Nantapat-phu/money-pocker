'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { cutPlan } from '@/domain/cut-plan'
import { lessADay } from '@/domain/forecast'
import { totalOf } from '@/domain/ledger'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { RollingNumber } from '@/ui/rolling-number'
import { Segments } from '@/ui/segments'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'

/** What is likely to be saved this month, or what was saved in one that is over. */
export function ForecastCard({ now, period, entries, isNow, onNow }: ShownMonth & { onNow: () => void }) {
  const { t, dates } = useI18n()
  const { base, ledger } = useSite()
  const { missing, isReachable } = useMemo(() => cutPlan(ledger, now), [ledger, now])
  const goal = ledger.profile.saving_goal
  const { daysLeft } = now
  const saving = isNow ? now.saving : totalOf(entries, 'income') - totalOf(entries, 'expense')
  const isReached = isNow ? !missing : saving >= goal
  // a goal that is not reached is never shown as 100%
  const part = goal ? Math.max(0, saving / goal) : 0
  const percent = isReached ? Math.max(100, Math.round(part * 100)) : Math.min(99, Math.round(part * 100))

  const advice = () => {
    if (!goal) return isNow ? t('Choose a goal to see how far it is.') : t('There is no goal to compare it with.')
    const say = { goal: baht(goal), amount: baht(goal - saving) }
    if (!isNow) return isReached ? t('That is your goal of {goal} or more.', say) : t('That is {amount} short of your goal of {goal}.', say)
    if (isReached) return daysLeft ? t('Your goal is {goal} and you are on pace to reach it.', say) : t('You reached your goal of {goal}.', say)
    if (!daysLeft) return t('You missed your goal of {goal} by {amount}.', say)
    if (!isReachable) return t('Your goal is {goal}. That is out of reach this month, even with no more wants.', say)
    return t('Your goal is {goal}. Spend {less} less a day on wants and you reach it.', { ...say, less: baht(lessADay(missing, daysLeft)!) })
  }
  return (
    <section className="card is-roomy is-orange on-dark forecast-card" style={{ '--span': 5 }}>
      <h2>{isNow ? t('Forecast saving') : t('Saved in {month}', { month: dates.month(period.month) })}</h2>
      <p className="huge"><RollingNumber value={saving} format={baht} fromZero /></p>
      <p className="forecast-advice">{advice()}</p>
      <div className="forecast-end">
        {goal > 0 && <Segments part={part} />}
        <div className="row">
          <span>{goal > 0 && [t('{percent}% of the goal', { percent }), isNow && (daysLeft > 1 ? t('{n} days left', { n: daysLeft }) : daysLeft ? t('1 day left') : t('last day'))].filter(Boolean).join(', ')}</span>
          {isNow ? (
            <Link className="button" href={`${base}/goals`}>{!goal ? t('Choose a goal') : daysLeft > 1 ? t('Plan the last {n} days', { n: daysLeft }) : t('See my goal')}</Link>
          ) : (
            <button type="button" className="button" onClick={onNow}>{t('Back to this month')}</button>
          )}
        </div>
      </div>
    </section>
  )
}
