'use client'

import { useMemo } from 'react'
import { compareMonths } from '@/domain/compare'
import { dayOfMonth } from '@/domain/dates'
import { BAHT } from '@/domain/money'
import { shiftPeriod } from '@/domain/periods'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { HowTitle } from '@/ui/how'
import { RollingNumber } from '@/ui/rolling-number'
import { useSite } from '../site/site-provider'
import type { ShownMonth } from './shown-month'

/** The spending of the month next to the month before, by the same day. */
export function SpentCard({ period, isNow }: ShownMonth) {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const { spent, before, hasBefore, rise, days, daysWithoutWants } = useMemo(() => compareMonths(ledger, period, today), [ledger, period, today])
  const [month, last] = [dates.month(period.month), dates.month(shiftPeriod(period, -1).month)]
  const more = spent - before
  const most = Math.max(spent, before, 1)

  return (
    <section className="card spent-card" style={{ '--span': 4 }}>
      <div>
        <HowTitle title={isNow ? t('Spent by day {day}', { day: dayOfMonth(today) }) : t('Spent in {month}', { month })}>
          <p>{isNow ? t('Your spending in {month} so far, next to the same days of {last}. The average divides it by the {days} days until today.', { month, last, days }) : t('Your spending in {month} next to all of {last}. The average divides it by {days} days.', { month, last, days })}</p>
          <p>{t('Transfers, loans and corrections of a balance count as neither income nor spending.')}</p>
        </HowTitle>
        <p className="lead">
          {!hasBefore ? t('Nothing to compare with yet') : more >= BAHT / 2 ? t('{amount} more than {month}', { amount: baht(more), month: last }) : more <= -BAHT / 2 ? t('{amount} less than {month}', { amount: baht(-more), month: last }) : t('The same as {month}', { month: last })}
        </p>
        <div className="spent-bars">
          <span className="sub">{month}</span><i className="is-shown" style={{ '--share': spent / most }} /><b><RollingNumber value={spent} format={baht} /></b>
          {hasBefore && <><span className="sub">{last}</span><i style={{ '--share': before / most }} /><b><RollingNumber value={before} format={baht} /></b></>}
        </div>
        <p className="sub note">
          {!hasBefore ? t('It takes a second month of entries to compare.') : rise ? t('{category} went up the most, by {amount}.', { category: tName(rise.category.name), amount: baht(rise.amount) }) : t('No category went up.')}
        </p>
      </div>
      <dl>
        <div><dd className="big"><RollingNumber value={spent / days} format={baht} /></dd><dt className="sub note">{t('Average a day')}</dt></div>
        <div><dd className="big">{t('{n} of {count}', { n: daysWithoutWants, count: days })}</dd><dt className="sub note">{t('Days with no wants')}</dt></div>
      </dl>
    </section>
  )
}
