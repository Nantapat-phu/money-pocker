'use client'

import { useId, useMemo, useState, type PointerEvent } from 'react'
import { dayOfMonth, daysBetween } from '@/domain/dates'
import { balanceLine } from '@/domain/forecast'
import { belowZero } from '@/domain/ledger'
import type { Day } from '@/domain/types'
import { baht } from '@/i18n/format'
import { joinList } from '@/i18n/join'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/how'
import { moveInGrid } from '@/ui/move-in-grid'
import { smoothPath } from '@/ui/smooth-path'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'

const WIDTH = 1000
const HEIGHT = 200
const ROOM = 12
const FEW_DAYS = 5

/** The money in all accounts on every day of the month. A dashed line is an estimate. */
export function BalanceCard({ now, period }: ShownMonth) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const id = useId()
  const { days, estimate } = useMemo(() => balanceLine(ledger, now, period, today), [ledger, now, period, today])
  const all = [...days, ...estimate]
  const [picked, setPicked] = useState<Day | null>(null)
  const at = Math.max(0, all.findIndex((d) => d.day === (picked ?? days.at(-1)!.day)))
  const { day, balance } = all[at]!
  const isEstimate = at >= days.length

  const lowest = Math.min(0, ...all.map((d) => d.balance))
  const highest = Math.max(1, ...all.map((d) => d.balance))
  const x = (i: number) => ((i + 0.5) / all.length) * WIDTH
  const y = (amount: number) => ROOM + ((highest - amount) / (highest - lowest)) * (HEIGHT - 2 * ROOM)
  const points = all.map((d, i) => [x(i), y(d.balance)] as const)
  const real = smoothPath(points.slice(0, days.length))
  const zero = y(0)
  const below = belowZero(days).map((d) => d.day)

  /** A finger that slides over the line stays on the button it started on, so the day comes from the place. */
  const pickUnder = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const i = Math.floor(((event.clientX - left) / width) * all.length)
    setPicked(all[Math.min(all.length - 1, Math.max(0, i))]!.day)
  }

  return (
    <section className="card is-roomy balance-card" style={{ '--span': 7 }}>
      <HowTitle title={t('Balance')}>
        <p>{t('What is in all your accounts and cards at the end of each day: what they started with, plus money in, minus money out.')}</p>
        {estimate.length > 0 && <p>{t('After today it goes in a straight line to where the forecast of this month ends.')}</p>}
      </HowTitle>
      <div aria-live="polite">
        <p className="big">{baht(balance)}</p>
        <p className="sub note">{day === today ? t('Today, {date}', { date: dates.long(day) }) : isEstimate ? t('{date}, estimated', { date: dates.long(day) }) : dates.long(day)}</p>
      </div>
      <div className="balance-line">
        <svg aria-hidden viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" fill="none" strokeWidth="3" strokeLinecap="round">
          <clipPath id={`${id}-over`}><rect y={-ROOM} width={WIDTH} height={zero + ROOM} /></clipPath>
          <clipPath id={`${id}-under`}><rect y={zero} width={WIDTH} height={HEIGHT} /></clipPath>
          <path className="is-area" d={`${real}L${x(days.length - 1)} ${zero}L${x(0)} ${zero}Z`} />
          <path className="is-zero" d={`M0 ${zero}H${WIDTH}`} />
          <path className="is-real" d={real} clipPath={`url(#${id}-over)`} />
          <path className="is-real is-below" d={real} clipPath={`url(#${id}-under)`} />
          {estimate.length > 0 && <path className="is-estimate" d={smoothPath(points.slice(days.length - 1))} strokeDasharray="2 8" />}
        </svg>
        <span className={cx('balance-pin', balance < 0 ? 'is-below' : isEstimate && 'is-estimate')} aria-hidden style={{ '--at': x(at) / WIDTH, '--top': `${(y(balance) / HEIGHT) * 100}%` }} />
        <div role="group" aria-label={t('Balance on each day')} onKeyDown={(e) => moveInGrid(e, 7)} onPointerMove={pickUnder} onPointerLeave={(e) => e.pointerType === 'mouse' && setPicked(null)}>
          {all.map((d, i) => (
            <button
              key={d.day}
              type="button"
              tabIndex={i === at ? 0 : -1}
              aria-label={`${dates.long(d.day)}, ${i < days.length ? baht(d.balance) : t('{amount} estimated', { amount: baht(d.balance) })}`}
              aria-pressed={i === at}
              onFocus={() => setPicked(d.day)}
              onClick={() => setPicked(d.day)}
            />
          ))}
        </div>
      </div>
      <div className="balance-days sub note" aria-hidden>{all.map((d, i) => <span key={d.day}>{(i === 0 || dayOfMonth(d.day) % 5 === 0) && dayOfMonth(d.day)}</span>)}</div>
      <p className="legend sub note">
        <span><i className="dot" />{t('End of day')}</span>
        <span><i className="dot is-over" />{below.length ? t('Below zero, {days}', { days: daysText(below) }) : t('Never below zero')}</span>
        {estimate.length > 0 && <span><i className="dot is-dotted" />{t('Estimate')}</span>}
      </p>
    </section>
  )

  /** 18 and 19 Nov, 3 to 9 Nov, or how many there are. */
  function daysText(days: Day[]) {
    const [first, last] = [days[0]!, days.at(-1)!]
    const isRun = days.length > 3 && daysBetween(first, last) === days.length - 1
    if (!isRun && days.length > FEW_DAYS) return t('{n} days', { n: days.length })
    // the month is said once when it is the same
    const short = (day: Day) => (day !== last && day.slice(0, 7) === last.slice(0, 7) ? String(dayOfMonth(day)) : dates.short(day))
    return isRun ? t('{from} to {to}', { from: short(first), to: short(last) }) : joinList(t, days.map(short))
  }
}
