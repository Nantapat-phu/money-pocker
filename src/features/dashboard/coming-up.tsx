'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { addMonths, dayOfMonth } from '@/domain/dates'
import { unpaidUntil } from '@/domain/calendar/schedule'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowLink } from '@/ui/controls/row-opener'
import { isReady } from '../site/pages'
import { useSite } from '../site/site-provider'
import { useDueText } from '../upcoming/use-due-text'

const SHOWN = 4

/** What has to be paid next, and money that friends still have to pay back. */
export function ComingUp() {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const dueText = useDueText()
  const dues = useMemo(() => unpaidUntil(ledger, addMonths(today, 1), today).slice(0, SHOWN), [ledger, today])
  return (
    <section className="card is-roomy coming-up" style={{ '--span': 5 }}>
      <div className="row"><h2>{t('Coming up')}</h2>{isReady('upcoming') && <Link href={`${base}/upcoming`}>{t('Calendar')}</Link>}</div>
      {dues.length ? (
        <ul className="lines">
          {dues.map((due) => {
            const { name, about } = dueText(due)
            return (
              <li key={`${due.kind} ${due.id} ${due.day}`} className="whole-row">
                <span className="date-box"><b>{dayOfMonth(due.day)}</b>{dates.shortMonth(due.day)}</span>
                <span className="main"><b>{name}</b><small className="sub">{due.status === 'overdue' ? t('{about}, overdue', { about }) : about}</small></span>
                <span className={cx('amount', due.isIncome && 'is-in')}>{due.isIncome ? '+' : '-'}{bahtOf(due.amount!)}</span>
                <RowLink href={`${base}/upcoming?day=${due.day}`} label={t('Show {name} on the calendar', { name })} />
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="sub">{t('Nothing is due in the next month.')}</p>
      )}
    </section>
  )
}
