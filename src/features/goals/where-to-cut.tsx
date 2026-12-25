'use client'

import { BAHT } from '@/domain/money'
import { baht } from '@/i18n/format'
import { joinList } from '@/i18n/join'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { Slider } from '@/ui/controls/slider'
import { useSite } from '../site/site-provider'
import { planned, type Trial } from './trial'

const STEP = 10 * BAHT

/** Which wants to spend less on, and by how much, to reach the goal. */
export function WhereToCut({ now, plan, left, onTry }: Trial) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const goal = baht(ledger.profile.saving_goal)
  const { wants, free, missing, booked, isReachable } = plan
  const leftOf = (id: number, usual: number) => left?.[id] ?? usual
  const cuts = wants.filter((w) => w.cut >= BAHT / 2).sort((a, b) => b.cut - a.cut)
  const isUsed = left !== null && wants.every((w) => Math.abs(w.usual - w.cut - leftOf(w.category.id, w.usual)) < BAHT / 2)
  const lastDay = dates.short(now.period.end)
  const text = !ledger.profile.saving_goal
    ? t('Choose a goal first. Then this shows what to spend less on.')
    : !missing
      ? t('You are on track for {goal}. Nothing to cut.', { goal })
      : !isReachable
        ? t('Even with nothing more on wants, you would save {amount}, which is {short} short.', { amount: baht(now.saving + free), short: baht(missing - free) })
        : t('Spend {cuts} to save {goal}.', { cuts: joinList(t, cuts.map((w) => t('{amount} less on {category}', { amount: baht(w.cut), category: tName(w.category.name) }))), goal })

  return (
    <section className="card is-roomy where-to-cut">
      <div className="row">
        <div>
          <HowTitle title={t('Where to cut')}>
            <p>{t('What is still expected on wants until {day}, split over the categories the way you spent on them so far.', { day: lastDay })}</p>
            <p>{t('The plan starts with the category furthest past its limit, and takes about half of it before it moves on to the next.')}</p>
          </HowTitle>
          <p className="lead">{text}</p>
        </div>
        {free > 0 && (
          <div className="cut-buttons">
            <button type="button" className="button" disabled={!left} onClick={() => onTry(null)}>{t('Back to usual')}</button>
            <button type="button" className="button is-primary" disabled={!missing || !isReachable || isUsed} onClick={() => onTry(planned(plan))}>{t('Use this plan')}</button>
          </div>
        )}
      </div>
      {free > 0 && (
        <ul>
          {wants.map(({ category, usual, cut }) => {
            const amount = leftOf(category.id, usual)
            const less = usual - amount
            const more = t('{amount} more by {day}', { amount: baht(amount), day: lastDay })
            return (
              <li key={category.id}>
                <b><span className="emoji" aria-hidden>{category.emoji}</span>{tName(category.name)}</b>
                <Slider
                  label={t('Left to spend on {category}', { category: tName(category.name) })}
                  max={usual + Math.ceil((usual * 0.8) / STEP) * STEP}
                  step={STEP}
                  from={usual}
                  value={amount}
                  text={more}
                  onChange={(value) => onTry({ ...left, [category.id]: value })}
                />
                <span className="cut-left">{more}</span>
                <span className="cut-change">{Math.abs(less) >= BAHT / 2 && <span className={cx('pill', less > 0 ? 'is-good' : 'is-near')}>{less > 0 ? t('{amount} less', { amount: baht(less) }) : t('{amount} more', { amount: baht(-less) })}</span>}</span>
                <span className="cut-plan sub note">{missing > 0 && isReachable && cut >= BAHT / 2 && t('Plan: {amount} less', { amount: baht(cut) })}</span>
              </li>
            )
          })}
        </ul>
      )}
      <p className="sub note">
        {free > 0 ? t('The amounts are a forecast from your entries so far.') : t('This looks at the wants you logged this month and the days that are left.')}
        {booked >= BAHT && ` ${t('Payments still due, {amount}, are left out.', { amount: baht(booked) })}`}
      </p>
    </section>
  )
}
