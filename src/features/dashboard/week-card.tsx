'use client'

import Link from 'next/link'
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { addDays } from '@/domain/dates'
import { weekOf } from '@/domain/insights/insights'
import { limitsIn } from '@/domain/insights/limits'
import { BAHT } from '@/domain/money'
import { startOfWeek } from '@/domain/calendar/month-calendar'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { useDismiss } from '@/ui/hooks/use-dismiss'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'
import { useAdvice } from './use-advice'

type Week = ReturnType<typeof weekOf>['weeks'][number]
const plain = (satang: number) => baht(satang).replace('฿', '')

/** The spending of this week, or of the last one of a month that is over. */
export function WeekCard({ now, period, isNow }: ShownMonth) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const advice = useAdvice(now)
  const lastDay = addDays(startOfWeek(period.end, ledger.profile.week_start_day), 6)
  const day = isNow || lastDay > today ? today : lastDay
  const { weeks, spent, before, hasBefore, isWhole, top, topIsBefore } = useMemo(() => weekOf(ledger, day), [ledger, day])
  const over = useMemo(() => new Map(limitsIn(ledger, period).flatMap((l) => (l.state === 'over' ? [[l.category.id, l.spent - l.limit!]] : []))), [ledger, period])
  const more = spent - before
  const say = { amount: baht(Math.abs(more)) }

  const change = () => {
    if (!hasBefore) return t('It takes a second week of entries to compare.')
    if (Math.abs(more) < BAHT / 2) return isWhole ? t('The same as the week before') : t('The same as by this day last week')
    if (isWhole) return more > 0 ? t('{amount} more than the week before', say) : t('{amount} less than the week before', say)
    return more > 0 ? t('{amount} more than by this day last week', say) : t('{amount} less than by this day last week', say)
  }
  return (
    <section className="card is-roomy week-card" style={{ '--span': 5 }}>
      <HowTitle title={isNow ? t('This week') : t('Last week of {month}', { month: dates.month(period.month) })}>
        <p>{isNow ? t('What you spent since {day}, next to the same days of the week before.', { day: dates.long(weeks.at(-1)!.start) }) : t('What you spent in the week from {day}, next to the week before.', { day: dates.long(weeks.at(-1)!.start) })}</p>
        <p>{t('Transfers, loans and corrections of a balance count as neither income nor spending.')}</p>
      </HowTitle>
      <p className="big"><RollingNumber value={spent} format={(amount) => t('{amount} spent', { amount: baht(amount) })} fromZero /></p>
      <p className="sub">{change()}</p>
      <WeekBars weeks={weeks} isNow={isNow} />
      {top.length > 0 && (
        <>
          <h3 className="sub note">{topIsBefore ? t('The week before, most of it went to') : t('Most of it went to')}</h3>
          <TopList top={top} over={over} />
        </>
      )}
      {isNow && <p className="week-advice"><b>{advice.title}</b> <Link href={`${base}/${advice.to === 'cut' ? 'insights#where-to-cut' : advice.to}`}>{advice.link}</Link></p>}
    </section>
  )
}

/** A bar for each week. Pointing at one, or tapping it, says where the most of that week went. */
function WeekBars({ weeks, isNow }: { weeks: Week[]; isNow: boolean }) {
  const { t, dates } = useI18n()
  const [open, setOpen] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const close = useCallback(() => setOpen(null), [])
  useDismiss(open !== null, box, close)
  const most = Math.max(1, ...weeks.map((w) => w.spent))
  const shown = open === null ? undefined : weeks[open]
  return (
    <div className="week-chart" ref={box} onPointerLeave={(e) => e.pointerType === 'mouse' && close()}>
      <ul className="week-bars" aria-label={t('Spending by week')}>
        {weeks.map((week, i) => (
          // the same bar shows another week in another month, so it can grow or shrink to it
          <li key={i} className={cx(i === weeks.length - 1 && 'is-now')} style={{ '--place': i }}>
            <button type="button" aria-describedby={i === open ? id : undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(i)} onFocus={() => setOpen(i)} onBlur={close} onClick={() => setOpen(i)}>
              <b className="note"><RollingNumber value={week.spent} format={plain} fromZero /></b>
              <i style={{ '--height': week.spent / most }} />
              <span className="sub note">{i === weeks.length - 1 && isNow ? t('This week') : dates.short(week.start)}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown && (
        <div id={id} role="tooltip" className="week-tip" style={{ '--place': open! }}>
          <p className="row"><strong>{shown.start === shown.end ? dates.short(shown.start) : t('{from} to {to}', { from: dates.short(shown.start), to: dates.short(shown.end) })}</strong><span className="sub">{baht(shown.spent)}</span></p>
          {shown.top.length ? <TopList top={shown.top} /> : <p className="sub">{t('No spending')}</p>}
        </div>
      )}
    </div>
  )
}

function TopList({ top, over }: { top: Week['top']; /** How much each category is over its limit. */ over?: Map<number, number> }) {
  const { t, tName } = useI18n()
  return (
    <ul className="week-top">
      {top.map(({ category, spent }) => (
        <li key={category.id}>
          <span><span className="emoji" aria-hidden>{category.emoji}</span> {tName(category.name)}</span>
          {over?.has(category.id) && <span className="pill is-over">{t('{amount} over its limit', { amount: baht(over.get(category.id)!) })}</span>}
          <b>{baht(spent)}</b>
        </li>
      ))}
    </ul>
  )
}
