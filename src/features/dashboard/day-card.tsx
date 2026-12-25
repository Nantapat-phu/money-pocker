'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { addDays } from '@/domain/dates'
import type { Outlook } from '@/domain/insights/forecast'
import { roomADay } from '@/domain/insights/insights'
import { BAHT, sum } from '@/domain/money'
import type { Day } from '@/domain/types'
import { baht, bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowLink } from '@/ui/controls/row-opener'
import { useEntryAbout } from '../entries/use-entry-about'
import { useSite } from '../site/site-provider'
import type { CalendarView } from './month-calendar'

/** The entries of the day that is chosen in the calendar. All of them are here, the list scrolls inside the card so the page does not jump. */
export function DayCard({ day, view, now }: { day: Day; view: CalendarView; /** Given when the day is compared with what can be spent a day. */ now: Outlook | null }) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const entryAbout = useEntryAbout()
  const onDay = useMemo(() => ledger.transactions.filter((entry) => entry.happened_on === day), [ledger.transactions, day])
  const shown = onDay.filter((entry) => view === 'both' || entry.kind === (view === 'income' ? 'income' : 'expense'))
  const total = (kind: string) => sum(shown, (entry) => (entry.kind === kind ? entry.amount : 0))
  const [spending, income] = [total('expense'), total('income')]
  const isMarked = ledger.no_spend_days.some((d) => d.day === day)
  const room = useMemo(() => (now ? roomADay(ledger, now, today).aDay : 0), [ledger, now, today])
  // what is left for each day only says something about today and the day before, and a payment with a due date is not a part of it
  const isUsual = now !== null && now.daysLeft > 0 && day >= addDays(today, -1) && !onDay.some((entry) => entry.kind === 'expense' && entry.due_on !== null)

  const compared = () => {
    if (!room || !spending || !isUsual) return ''
    const say = { amount: baht(Math.abs(room - spending)), room: baht(room) }
    return Math.abs(room - spending) < BAHT / 2 ? t('Just your {room} a day.', say) : spending < room ? t('{amount} less than your {room} a day.', say) : t('{amount} more than your {room} a day.', say)
  }
  const totals = [spending && t('Spending {amount}.', { amount: bahtOf(spending) }), income && t('Income {amount}.', { amount: bahtOf(income) }), compared()].filter(Boolean).join(' ')
  const date = { date: dates.long(day) }
  return (
    <section className="card day-card" aria-live="polite">
      <div className="row"><h2>{day === today ? t('Today, {date}', date) : day === addDays(today, -1) ? t('Yesterday, {date}', date) : date.date}</h2><Link href={`${base}/transactions`}>{t('All transactions')}</Link></div>
      <p className="sub">
        {totals || (view === 'income' ? t('No income on this day.') : view === 'spending' || onDay.length ? t('No spending on this day.') : isMarked ? t('You marked this as a day without spending.') : t('Nothing logged on this day.'))}
      </p>
      {shown.length > 0 && (
        <ul key={day} className="lines" tabIndex={0} aria-label={t('Entries of {date}', date)}>
          {shown.map((entry) => {
            const { name, emoji, isWant, about, amount, isIn } = entryAbout(entry)
            return (
              <li key={entry.id} className="whole-row">
                <span className={cx('emoji-dot', isWant && 'is-want')} aria-hidden>{emoji}</span>
                <span className="main"><b>{name}</b><small className="sub">{about}</small></span>
                <span className={cx('amount', isIn && 'is-in')}>{amount}</span>
                <RowLink href={`${base}/transactions?entry=${entry.id}`} label={t('Edit {name}', { name })} />
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
