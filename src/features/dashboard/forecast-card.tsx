'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { cutPlan } from '@/domain/insights/cut-plan'
import { lessADay, savingParts } from '@/domain/insights/forecast'
import { totalOf } from '@/domain/ledger/ledger'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { HowSum, HowTitle } from '@/ui/controls/how'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { Segments } from '@/ui/charts/segments'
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
  const title = isNow ? t('Forecast saving') : t('Saved in {month}', { month: dates.month(period.month) })
  const income = totalOf(entries, 'income')
  const parts = isNow ? savingParts(now) : savingParts({ income, spent: income - saving, moreWants: 0, moreNeeds: 0, saving })
  return (
    <section className="card is-roomy is-orange on-dark forecast-card" style={{ '--span': 7 }}>
      <HowTitle title={title}>
        <HowSum rows={[
          // until the last payday of the month, last month's income is the better guess
          [isNow && now.income > income ? t('Income, as last month') : t('Income'), baht(parts.income)],
          [t('Spending'), baht(-parts.spent)],
          ...(isNow ? [[t('Wants still expected'), baht(-parts.wants)], [t('Needs still expected'), baht(-parts.needs)]] as const : []),
          [title, baht(parts.saving)],
        ]} />
        {isNow && daysLeft > 0 && <p>{now.method === 'ml' ? t('ML works out the wants from your own entries. The needs go on at your daily average, and payments still due are added.') : t('Wants and needs go on at your daily average, and payments still due are added.')}</p>}
      </HowTitle>
      <p className="huge"><RollingNumber value={saving} format={baht} fromZero /></p>
      <p className="forecast-advice">{advice()}</p>
      <div className="forecast-end">
        {goal > 0 && <Segments part={part} />}
        <div className="row">
          {/* the button beside it says how many days are left, until there is one */}
          <span>{goal > 0 && [t('{percent}% of the goal', { percent }), isNow && daysLeft <= 1 && (daysLeft ? t('1 day left') : t('last day'))].filter(Boolean).join(', ')}</span>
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
