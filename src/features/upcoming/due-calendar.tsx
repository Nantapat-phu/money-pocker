'use client'

import { dayOfMonth, eachDay } from '@/domain/dates'
import type { Due } from '@/domain/calendar/schedule'
import type { Day } from '@/domain/types'
import { groupOf, type DueGroup } from '@/domain/calendar/upcoming'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Icon } from '@/ui/icon'
import { moveInGrid } from '@/ui/controls/move-in-grid'
import { Segmented } from '@/ui/controls/segmented'
import { useSite } from '../site/site-provider'
import { useDueText } from './use-due-text'

type Props = {
  range: { start: Day; end: Day }
  dues: Due[]
  /** Not paid, and from before the first week. */
  late: Due[]
  group: DueGroup | 'all'
  onGroup: (group: DueGroup | 'all') => void
  picked: Day
  onPick: (day: Day) => void
  page: number
  onPage: (page: number) => void
}

/** Five weeks with everything that is due. What is paid says so, and is crossed out. */
export function DueCalendar({ range, dues, late, group, onGroup, picked, onPick, page, onPage }: Props) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const dueText = useDueText()
  const byDay = Map.groupBy(dues, (due) => due.day)
  const state = ({ status, amount, isIncome }: Due) => {
    if (amount === null) return ''
    if (status === 'due') return bahtOf(amount)
    return status === 'overdue' ? t('{amount}, overdue', { amount: bahtOf(amount) }) : isIncome ? t('{amount}, received', { amount: bahtOf(amount) }) : t('{amount}, paid', { amount: bahtOf(amount) })
  }
  const say = (due: Due) => [dueText(due).name, state(due)].filter(Boolean).join(' ')
  const kinds: { value: Props['group']; label: string; dot?: string }[] = [
    { value: 'all', label: t('All') },
    { value: 'subscriptions', label: t('Subscriptions'), dot: 'due-dot is-subscriptions' },
    { value: 'installments', label: t('Installments'), dot: 'due-dot is-installments' },
    { value: 'bills', label: t('Bills'), dot: 'due-dot is-bills' },
    { value: 'income', label: t('Money in'), dot: 'due-dot is-income' },
  ]
  return (
    <section className="card due-calendar" style={{ '--span': 8 }}>
      <div className="row">
        <h2 aria-live="polite">{t('{start} to {end}', { start: dates.long(range.start), end: dates.long(range.end) })}</h2>
        <div>
          {page !== 0 && <button type="button" className="link-button" onClick={() => onPage(0)}>{t('Back to today')}</button>}
          <button type="button" className="round-button" aria-label={t('Earlier weeks')} onClick={() => onPage(page - 1)}><Icon name="left" /></button>
          <button type="button" className="round-button" aria-label={t('Later weeks')} onClick={() => onPage(page + 1)}><Icon name="right" /></button>
        </div>
      </div>
      <Segmented label={t('Show on the calendar')} value={group} onChange={onGroup} options={kinds} />
      {late.length > 0 && (
        <ul className="late-dues" aria-label={t('Overdue')}>
          {late.map((due) => (
            <li key={`${due.kind} ${due.id} ${due.day} ${due.entry_id}`}>
              <button type="button" className="pill is-near" aria-pressed={due.day === picked} onClick={() => onPick(due.day)}>{t('{name}, due {date}', { name: dueText(due).name, date: dates.short(due.day) })}</button>
            </li>
          ))}
        </ul>
      )}
      <div className="due-weekdays sub note" aria-hidden>{Array.from({ length: 7 }, (_, i) => <span key={i}>{dates.shortWeekday((ledger.profile.week_start_day + i) % 7)}</span>)}</div>
      <div className="due-days" role="group" aria-label={t('Days')} onKeyDown={(e) => moveInGrid(e, 7)}>
        {eachDay(range.start, range.end).map((day, i) => {
          const own = byDay.get(day) ?? []
          const isMarked = day === today || dayOfMonth(day) === 1
          return (
            <button
              key={day}
              type="button"
              className="due-day"
              tabIndex={day === picked || (i === 0 && (picked < range.start || picked > range.end)) ? 0 : -1}
              aria-pressed={day === picked}
              aria-current={day === today ? 'date' : undefined}
              aria-label={[dates.long(day), ...(own.length ? own.map(say) : [t('nothing due')])].join(', ')}
              onClick={() => onPick(day)}
            >
              <span className={cx('note', isMarked && 'is-marked')}>{day === today ? t('Today, {date}', { date: String(dayOfMonth(day)) }) : dayOfMonth(day) === 1 ? dates.short(day) : dayOfMonth(day)}</span>
              {own.map((due) => (
                <span key={`${due.kind} ${due.id} ${due.status} ${due.entry_id}`} className={cx('due', `is-${groupOf(due)}`, due.status === 'paid' && due.kind !== 'payday' && 'is-paid')}>
                  <span>{dueText(due).name}</span>
                  {due.amount !== null && <span>{state(due)}</span>}
                </span>
              ))}
            </button>
          )
        })}
      </div>
    </section>
  )
}
