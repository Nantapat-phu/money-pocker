'use client'

import Link from 'next/link'
import { sum } from '@/domain/money'
import type { Day, Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowLink } from '@/ui/row-opener'
import { useEntryAbout } from '../entries/use-entry-about'
import { useSite } from '../site/site-provider'
import type { CalendarView } from './month-calendar'

/** More than this would make the page jump when another day is chosen. */
const SHOWN = 3

/** The entries of the day that is chosen in the calendar. */
export function DayCard({ day, entries, view }: { day: Day; entries: Transaction[]; view: CalendarView }) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const entryAbout = useEntryAbout()
  const onDay = entries.filter((entry) => entry.happened_on === day)
  const shown = onDay.filter((entry) => view === 'both' || entry.kind === (view === 'income' ? 'income' : 'expense'))
  const total = (kind: string) => sum(shown, (entry) => (entry.kind === kind ? entry.amount : 0))
  const [spending, income] = [total('expense'), total('income')]
  const totals = [spending && t('Spending {amount}.', { amount: bahtOf(spending) }), income && t('Income {amount}.', { amount: bahtOf(income) })].filter(Boolean).join(' ')
  const isMarked = ledger.no_spend_days.some((d) => d.day === day)
  return (
    <section className="card day-card" aria-live="polite">
      <div className="row"><h2>{day === today ? t('Today, {date}', { date: dates.long(day) }) : dates.long(day)}</h2><Link href={`${base}/transactions`}>{t('All transactions')}</Link></div>
      <p className="sub">
        {totals || (view === 'income' ? t('No income on this day.') : view === 'spending' || onDay.length ? t('No spending on this day.') : isMarked ? t('You marked this as a day without spending.') : t('Nothing logged on this day.'))}
      </p>
      <ul className="lines">
        {shown.slice(0, SHOWN).map((entry) => {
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
      {shown.length > SHOWN && <p className="see-all"><Link href={`${base}/transactions?day=${day}`}>{t('See all {count}', { count: shown.length })}</Link></p>}
    </section>
  )
}
