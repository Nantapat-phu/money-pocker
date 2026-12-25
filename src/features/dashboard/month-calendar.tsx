'use client'

import { useMemo, useState } from 'react'
import { compareMonths } from '@/domain/insights/compare'
import { addDays, dayOfMonth } from '@/domain/dates'
import { calendarWeeks, dayTotals } from '@/domain/calendar/month-calendar'
import { totalOf } from '@/domain/ledger/ledger'
import { BAHT } from '@/domain/money'
import { isWithin, shiftPeriod } from '@/domain/periods'
import type { Day } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { DayTip } from '@/ui/charts/day-tip'
import { useEntryCount } from '@/ui/charts/heat-grid'
import { HowTitle } from '@/ui/controls/how'
import { moveInGrid } from '@/ui/controls/move-in-grid'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { Segmented } from '@/ui/controls/segmented'
import { useEntryAbout } from '../entries/use-entry-about'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'

export type CalendarView = 'both' | 'spending' | 'income'
type Props = ShownMonth & { picked: Day; onPick: (day: Day) => void; view: CalendarView; onView: (view: CalendarView) => void }
const plain = (satang: number) => baht(satang).replace('฿', '')

/** Money in and out of every day. Pointing at a day lists its entries, choosing it keeps them beside the calendar. */
export function MonthCalendar({ period, entries, isNow, picked, onPick, view, onView }: Props) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const entryAbout = useEntryAbout()
  const countText = useEntryCount()
  const [open, setOpen] = useState<Day | null>(null)
  const weekStart = ledger.profile.week_start_day
  const days = calendarWeeks(period, weekStart)
  const totals = useMemo(() => dayTotals(entries), [entries])
  const marked = new Set(ledger.no_spend_days.map((d) => d.day))
  const [income, spending] = [totalOf(entries, 'income'), totalOf(entries, 'expense')]
  const last = useMemo(() => compareMonths(ledger, period, today), [ledger, period, today])
  const onOpen = entries.filter((entry) => entry.happened_on === open)
  const hasIncome = view !== 'spending'
  const hasSpending = view !== 'income'

  const compared = () => {
    const average = t('{amount} a day', { amount: baht(last.spent / last.days) })
    if (!last.hasBefore) return average
    const more = last.spent - last.before
    const before = shiftPeriod(period, -1)
    const say = { average, amount: baht(Math.abs(more)), before: isNow && last.days < before.days ? dates.long(addDays(before.start, last.days - 1)) : dates.month(before.month) }
    if (Math.abs(more) < BAHT / 2) return average
    if (say.before === dates.month(before.month)) return more > 0 ? t('{average}, {amount} more than {before}', say) : t('{average}, {amount} less than {before}', say)
    return more > 0 ? t('{average}, {amount} more than by {before}', say) : t('{average}, {amount} less than by {before}', say)
  }
  return (
    <section className="card is-roomy month-calendar" style={{ '--span': 8 }}>
      <div className="row">
        <HowTitle title={t('Calendar')}>
          <p>{t('Left over is the income minus the spending of this month.')}</p>
          <p>{t('Transfers, loans and corrections of a balance count as neither income nor spending.')}</p>
        </HowTitle>
        <Segmented label={t('Show on the calendar')} value={view} onChange={onView} options={[{ value: 'both', label: t('Both') }, { value: 'spending', label: t('Spending') }, { value: 'income', label: t('Income') }]} />
      </div>
      <dl className="month-totals">
        <div><dt className="sub">{t('Spending')}</dt><dd className="big is-out"><RollingNumber value={spending} format={baht} /></dd><dd className="sub note">{compared()}</dd></div>
        <div><dt className="sub">{t('Income')}</dt><dd className="big is-in"><RollingNumber value={income} format={baht} /></dd></div>
        <div><dt className="sub">{t('Left over')}</dt><dd className="big"><RollingNumber value={income - spending} format={baht} /></dd></div>
      </dl>
      <div className="calendar-weekdays sub note" aria-hidden>{Array.from({ length: 7 }, (_, i) => <span key={i}>{dates.shortWeekday((weekStart + i) % 7)}</span>)}</div>
      <div className="calendar-days" role="group" aria-label={dates.monthYear(period.month)} onKeyDown={(e) => moveInGrid(e, 7)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(null)}>
        {days.map((day) => {
          if (!isWithin(day, period) || day > today) return <span key={day} className="calendar-day" aria-hidden><span className="note">{dayOfMonth(day)}</span></span>
          const total = totals.get(day)
          const out = hasSpending ? (total?.spending ?? 0) : 0
          const into = hasIncome ? (total?.income ?? 0) : 0
          const label = [dates.long(day), out && t('spending {amount}', { amount: baht(out) }), into && t('income {amount}', { amount: baht(into) }), marked.has(day) && !total?.spending && t('No spending')]
          return (
            <button
              key={day}
              type="button"
              className="calendar-day"
              tabIndex={day === picked ? 0 : -1}
              aria-pressed={day === picked}
              aria-label={label.filter(Boolean).join(', ')}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(day)}
              onFocus={() => setOpen(day)}
              onBlur={() => setOpen(null)}
              onKeyDown={(e) => e.key === 'Escape' && setOpen(null)}
              onClick={() => onPick(day)}
            >
              <span className={cx('note', day === today && 'is-today')}>{dayOfMonth(day)}</span>
              {out > 0 && <b className="is-out">{plain(out)}</b>}
              {into > 0 && <b className="is-in">{plain(into)}</b>}
            </button>
          )
        })}
        {open && (
          <DayTip isDark place={days.indexOf(open)} rows={days.length / 7} title={dates.long(open)} aside={!onOpen.length && marked.has(open) ? t('No spending') : countText(onOpen.length)}>
            <ul className="lines">
              {onOpen.map((entry) => {
                const { name, about, amount, isIn } = entryAbout(entry)
                return <li key={entry.id}><span className="main"><b>{name}</b><small className="sub">{about}</small></span><span className={cx('amount', isIn && 'is-in')}>{amount}</span></li>
              })}
            </ul>
          </DayTip>
        )}
      </div>
    </section>
  )
}
