'use client'

import { useState } from 'react'
import { dayOfMonth, eachDay, weekdayOf } from '@/domain/dates'
import { longestRun } from '@/domain/ledger'
import { sum } from '@/domain/money'
import type { Day } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HeatGrid, HeatScale, useEntryCount } from '@/ui/heat-grid'
import { RollingNumber } from '@/ui/rolling-number'
import { spendingTone } from '@/ui/spending-tone'
import { CardDeck } from '../accounts/card-deck'
import type { Showcase } from './showcase-data'

type Props = { data: Showcase }
const plain = (satang: number) => baht(satang).replace('฿', '')
/** 0 is Monday, as the examples show weeks. */
const column = (day: Day) => (weekdayOf(day) + 6) % 7
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0]

export function CalendarSlide({ data }: Props) {
  const { t, dates } = useI18n()
  const entries = useEntryCount()
  const [open, setOpen] = useState<Day | null>(null)
  const days = eachDay(data.period.start, data.period.end)
  const offset = column(days[0]!)
  const on = (day: Day) => data.entries.filter((e) => e.day === day)
  const total = (day: Day, kind: string) => sum(on(day), (e) => (e.kind === kind ? e.amount : 0))
  const place = open ? offset + dayOfMonth(open) - 1 : 0
  const isLow = place >= 21
  const isLeft = place % 7 < 4

  return (
    <>
      <div className="row at-top">
        <h2>{dates.monthYear(data.today)}</h2>
        <dl className="slide-totals">
          <div><dt className="sub note">{t('Spending')}</dt><dd className="is-out"><RollingNumber value={data.spending} format={baht} /></dd></div>
          <div><dt className="sub note">{t('Income')}</dt><dd className="is-in"><RollingNumber value={data.income} format={baht} /></dd></div>
        </dl>
      </div>
      <div className="slide-weekdays sub note">{WEEKDAYS.map((d) => <span key={d}>{dates.shortWeekday(d)}</span>)}</div>
      <div className="slide-days" onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(null)}>
        {days.map((day, i) => {
          const [spent, income] = [total(day, 'expense'), total(day, 'income')]
          const isAhead = day > data.today
          const place = i === 0 ? { gridColumnStart: offset + 1 } : {}
          if (isAhead) return <span key={day} className="slide-day is-ahead" style={place}><span className="note">{i + 1}</span></span>
          return (
            <button
              key={day}
              type="button"
              className={cx('slide-day', open === day && 'is-open')}
              style={{ ...place, ...spendingTone(spent), '--delay': `${60 + i * 22}ms` }}
              aria-label={`${dates.long(day)}, ${t('spending {amount}', { amount: baht(spent) })}${income ? `, ${t('income {amount}', { amount: baht(income) })}` : ''}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(day)}
              onFocus={() => setOpen(day)}
              onBlur={() => setOpen(null)}
              onClick={() => setOpen(day)}
              onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}
            >
              <span className={cx('note', day === data.today && 'is-today')}>{i + 1}</span>
              <b>{spent ? plain(spent) : ''}</b>
              {income > 0 && <b className="slide-income">{plain(income)}</b>}
            </button>
          )
        })}
        {open && (
          <div role="tooltip" className={cx('slide-day-list', isLow && 'is-above', isLeft ? 'is-after' : 'is-before')} style={{ '--column': place % 7, '--row': Math.floor(place / 7) }}>
            <p className="row"><strong>{dates.long(open)}</strong><span className="sub">{entries(on(open).length)}</span></p>
            <ul className="lines">
              {on(open).map((e) => (
                <li key={e.id}>
                  <span className="main">{e.name}<br /><span className="sub note">{e.category ? t(e.category.name) : t('Borrow and lend')}</span></span>
                  <span className={cx('amount', e.kind === 'income' && 'is-in')}>{signed(e)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  )
}
const signed = ({ kind, amount }: { kind: string; amount: number }) => (kind === 'income' || kind === 'loan_in' ? `+${baht(amount)}` : baht(-amount))

export function ContributionSlide({ data }: Props) {
  const { t, dates } = useI18n()
  const { logged } = data
  const byWeekday = WEEKDAYS.map((weekday, i) => ({ weekday, count: sum(logged.filter((_, n) => n % 7 === i), (d) => d.count) }))
  const most = Math.max(...byWeekday.map((d) => d.count))
  const whole = (n: number) => String(Math.round(n))
  return (
    <>
      <div className="row at-top">
        <div>
          <h2>{t('Entries per day')}</h2>
          <p className="sub note">{t('{from} to {to}', { from: dates.long(logged[0]!.day), to: dates.long(data.today) })}</p>
        </div>
        <p className="slide-count"><span className="huge"><RollingNumber fromZero value={sum(logged, (d) => d.count)} format={whole} /></span><br /><span className="sub note">{t('Entries in total')}</span></p>
      </div>
      <HeatGrid days={logged} />
      <p className="slide-scale"><HeatScale /></p>
      <div className="slide-habits">
        <dl>
          <div><dd className="big"><RollingNumber fromZero value={logged.filter((d) => d.count).length} format={whole} /></dd><dt className="sub note">{t('Days with an entry')}</dt></div>
          <div><dd className="big"><RollingNumber fromZero value={longestRun(logged.map((d) => d.count))} format={whole} /></dd><dt className="sub note">{t('Longest run of days')}</dt></div>
        </dl>
        <div className="slide-bars">
          <p className="sub note">{t('Entries by day of the week')}</p>
          <div>
            {byWeekday.map(({ weekday, count }, i) => (
              <div key={weekday}>
                <span><b className="note">{count}</b><i style={{ '--share': count / most, '--delay': `${300 + i * 40}ms`, background: count === most ? '#f0a489' : '#994526' }} /></span>
                <span className="sub note">{dates.shortWeekday(weekday)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export function BalancesSlide({ data }: Props) {
  const { t, dates, tName } = useI18n()
  const [front, setFront] = useState(0)
  const cards = data.cards.map((card) => ({
    ...card,
    fact: card.account.bill_day
      ? { label: t('Pay by'), value: dates.short(`2026-12-${String(card.account.bill_day).padStart(2, '0')}`) }
      : { label: t('Pays from'), value: tName(card.account.name) },
  }))
  return (
    <>
      <h2 className="slide-title">{t('My cards')}</h2>
      <CardDeck cards={cards} front={front} onFront={setFront} />
      <p className="sub note slide-hint">{t('Choose a card to bring it to the front.')}</p>
      <ul className="lines slide-list">
        {data.balances.map(({ name, balance }, i) => (
          <li key={name} style={{ '--delay': `${260 + i * 60}ms` }}>
            <span className="main">{tName(name)}</span>
            <span className="amount"><RollingNumber fromZero value={balance} format={baht} /></span>
          </li>
        ))}
      </ul>
    </>
  )
}

const SEGMENTS = 20
export function ForecastSlide({ data }: Props) {
  const { t, dates } = useI18n()
  const filled = Math.min(1, Math.max(0, data.saving / data.goal)) * SEGMENTS
  const missing = data.goal - data.saving
  return (
    <>
      <h2>{t('Forecast saving')}</h2>
      <p className="slide-saving"><RollingNumber fromZero value={data.saving} format={baht} /></p>
      <p className="slide-advice">
        {t('Your goal is {goal}. Spend {amount} less a day on wants and you reach it.', { goal: baht(data.goal), amount: baht(Math.ceil(missing / data.daysLeft / 100) * 100) })}
      </p>
      <div className="slide-segments" aria-hidden>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <i key={i} style={{ '--delay': `${160 + i * 28}ms`, '--filled': `${Math.min(1, Math.max(0, filled - i)) * 100}%` }} />
        ))}
      </div>
      <BalanceLine data={data} />
      <p className="row note"><span>{dates.long(data.period.start)}</span><span>{t('Dotted: estimated balance until {day}', { day: dates.long(data.period.end) })}</span></p>
    </>
  )
}

function BalanceLine({ data }: Props) {
  const [WIDTH, HEIGHT] = [1000, 200]
  const lowest = Math.min(0, ...data.balanceByDay)
  const highest = Math.max(...data.balanceByDay)
  const x = (i: number) => ((i + 0.5) / data.period.days) * WIDTH
  const y = (balance: number) => 12 + ((highest - balance) / (highest - lowest)) * (HEIGHT - 24)
  const points = data.balanceByDay.map((balance, i) => `${x(i).toFixed(1)} ${y(balance).toFixed(1)}`)
  const last = data.balanceByDay.length - 1
  const line = `M${points.join('L')}`
  return (
    <div className="slide-line" aria-hidden>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path className="fades" d={`${line}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="#aa3a18" stroke="none" />
        <path d={`M0 ${y(0)}H${WIDTH}`} stroke="#e9a48c" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path className="draws" d={line} pathLength="1" vectorEffect="non-scaling-stroke" />
        <path className="fades" d={`M${points[last]}L${x(data.period.days - 1)} ${y(data.balanceAtEnd)}`} strokeDasharray="2 8" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

export function LatestSlide({ data }: Props) {
  const { t, dates, tName } = useI18n()
  const latest = [...data.entries].reverse().slice(0, 8)
  return (
    <>
      <div className="row"><h2>{t('Latest entries')}</h2><span className="sub">{t('Today, {day}', { day: dates.long(data.today) })}</span></div>
      <ul className="lines slide-list is-latest">
        {latest.map((e, i) => (
          <li key={e.id} style={{ '--delay': `${i ? 60 + i * 50 : 550}ms` }}>
            <span className={cx('emoji-dot', e.category?.isWant && 'is-want')} aria-hidden>{e.category?.emoji ?? '🤝'}</span>
            <span className="main">{e.name}<br /><span className="sub note">{e.category ? t(e.category.name) : t('Borrow and lend')}</span></span>
            <span className="sub note only-wide">{tName(e.account)}</span>
            <span className="sub note only-wide">{dates.short(e.day)}</span>
            <span className={cx('amount', e.kind === 'income' && 'is-in')}>{signed(e)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
