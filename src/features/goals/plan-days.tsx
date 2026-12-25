'use client'

import { useEffect, useRef } from 'react'
import { spreadOver } from '@/domain/insights/cut-plan'
import { BAHT, bahtTyped, wholeBaht } from '@/domain/money'
import { baht, bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/controls/field'
import { How, HowSum } from '@/ui/controls/how'
import { coinsFrom } from '@/ui/motion'
import { Slider } from '@/ui/controls/slider'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { planned, type Trial } from './trial'

const AT_LEAST_TO = 150 * BAHT
/** A drag goes over the goal and back many times. The coins wait until the amount has stood still for this long, in milliseconds. */
const SETTLED_AFTER = 300

/** A daily amount to try, and what it would save. */
export function PlanDays({ now, plan, left, onTry, tried }: Trial) {
  const { t, dates } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const goal = ledger.profile.saving_goal
  const usual = now.daysLeft ? now.moreWants / now.daysLeft : 0
  const lowest = now.daysLeft ? plan.booked / now.daysLeft : 0
  const highest = Math.max(AT_LEAST_TO, Math.ceil((usual * 1.8) / (50 * BAHT)) * 50 * BAHT)
  const short = goal - tried.saving
  const isReached = Math.round(short / BAHT) <= 0
  const result = useRef<HTMLParagraphElement>(null)
  const was = useRef({ goal, isReached })
  // by a button, a slider here or one of a category: all of them end up in the same amount
  useEffect(() => {
    const settled = setTimeout(() => {
      if (goal && was.current.goal === goal && isReached && !was.current.isReached) coinsFrom(result.current!)(16)
      was.current = { goal, isReached }
    }, SETTLED_AFTER)
    return () => clearTimeout(settled)
  }, [goal, isReached, tried.saving])
  // whole baht, so the goal is not a number nobody would choose
  const asGoal = Math.floor(tried.saving / BAHT) * BAHT
  const saveGoal = async (button: HTMLElement) => {
    const coins = coinsFrom(button)
    if (await save('saveProfile', { goal: bahtTyped(asGoal) })) coins(12)
  }
  // from the rounded amounts, so that they add up
  const more = wholeBaht(now.saving) - wholeBaht(tried.saving)
  const title = now.daysLeft > 1 ? t('Plan the last {count} days', { count: now.daysLeft }) : now.daysLeft ? t('Plan the last day') : t('The last day of {month}', { month: dates.month(now.period.month) })

  return (
    <section className="card is-dark plan-days">
      <div>
        <h2>{title}</h2>
        {plan.free > 0 ? (
          <>
            <p className="big">{t('If I spend {amount} a day on wants', { amount: baht(tried.aDay) })}</p>
            <Slider label={t('Baht a day on wants')} min={lowest} max={highest} step={BAHT} value={tried.aDay} text={t('{amount} a day, saving {saving}', { amount: baht(tried.aDay), saving: baht(tried.saving) })} onChange={(aDay) => onTry(spreadOver(now, plan, aDay))} />
            <p className="plan-scale sub note" aria-hidden><span>{baht(lowest)}</span><span style={{ left: `${Math.min(80, Math.max(20, (usual / highest) * 100))}%` }}>{t('Your usual is {amount}', { amount: baht(usual) })}</span><span>{baht(highest)}</span></p>
            <p className="sub">
              {Math.abs(tried.less) < BAHT
                ? t('As usual. Move it to see what changes. Nothing is saved.')
                : tried.less > 0
                  ? t('{amount} less this month, {day} less a day.', { amount: baht(tried.less), day: bahtOf(Math.round(tried.lessADay)) })
                  : t('{amount} more this month, {day} more a day.', { amount: baht(-tried.less), day: bahtOf(Math.round(-tried.lessADay)) })}
            </p>
          </>
        ) : (
          <p className="sub">{now.daysLeft ? t('Log something you want but do not need, and you can try amounts here.') : t('There are no days left to plan. A new month starts tomorrow.')}</p>
        )}
      </div>
      <div className="plan-result">
        <div className="sub">
          {t('I save')}
          <How of={t('I save')}>
            <HowSum rows={[[t('Forecast saving'), baht(now.saving)], [more > 0 ? t('More on wants') : t('Less on wants'), baht(0 - more)], [t('I save'), baht(tried.saving)]]} />
            <p>{t('Overview shows what the forecast is made of.')}</p>
          </How>
        </div>
        <p ref={result} className={cx('huge', !isReached && 'is-short')}>{baht(tried.saving)}</p>
        <p aria-live="polite">
          {!goal ? t('Choose a goal to see how far it is.') : !isReached ? t('{amount} short of your {goal} goal.', { amount: baht(short), goal: baht(goal) }) : -short >= 10 * BAHT ? t('That reaches your {goal} goal with {amount} to spare.', { goal: baht(goal), amount: baht(-short) }) : t('That reaches your {goal} goal.', { goal: baht(goal) })}
        </p>
        <div>
          {plan.missing > 0 && plan.free > 0 && !isReached && <button type="button" className="button" disabled={!plan.isReachable} onClick={() => onTry(planned(plan))}>{plan.isReachable ? t('Set it to reach {goal}', { goal: baht(goal) }) : t('Out of reach this month')}</button>}
          {left && asGoal > 0 && asGoal !== goal && <button type="button" className="button is-ghost" disabled={isSaving} onClick={(e) => saveGoal(e.currentTarget)}>{t('Save {amount} as my goal', { amount: baht(asGoal) })}</button>}
        </div>
        <FormError>{problem()}</FormError>
      </div>
    </section>
  )
}
