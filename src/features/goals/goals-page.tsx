'use client'

import { useMemo, useState } from 'react'
import { cutPlan, trySpending, type Left } from '@/domain/insights/cut-plan'
import { outlook } from '@/domain/insights/forecast'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { useSite } from '../site/site-provider'
import { CategoryTrends } from './category-trends'
import { ChangeGoal } from './change-goal'
import { MonthlyLimits } from './monthly-limits'
import { PlanDays } from './plan-days'
import { WhereToCut } from './where-to-cut'
import './goals-page.css'

export function GoalsPage() {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const [isChanging, setChanging] = useState(false)
  // what is tried with the sliders. It is only a trial, so it is not saved and nothing else shows it.
  const [left, setLeft] = useState<Left | null>(null)
  const now = useMemo(() => outlook(ledger, today), [ledger, today])
  const plan = useMemo(() => cutPlan(ledger, now), [ledger, now])
  const trial = { now, plan, left, onTry: setLeft, tried: trySpending(now, plan, left ?? {}) }
  const goal = ledger.profile.saving_goal

  return (
    <>
      <header className="page-head">
        <div><h1>{goal ? t('Save {goal} this month', { goal: baht(goal) }) : t('Choose how much to save')}</h1><p>{t('Limits and forecast for {month}', { month: dates.monthYear(now.period.month) })}</p></div>
        <div className="page-tools"><button type="button" className="button" aria-expanded={isChanging} onClick={() => setChanging(!isChanging)}>{t('Change my goal')}</button></div>
      </header>
      <Cards className="goals-page">
        {isChanging && <ChangeGoal now={now} plan={plan} onDone={() => setChanging(false)} />}
        <PlanDays {...trial} />
        <WhereToCut {...trial} />
        <CategoryTrends />
        <MonthlyLimits period={now.period} />
      </Cards>
    </>
  )
}
