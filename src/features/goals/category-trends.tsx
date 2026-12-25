'use client'

import { useMemo } from 'react'
import { periodOf, shiftPeriod } from '@/domain/periods'
import { biggest, categoryTrends, type Direction } from '@/domain/insights/trends'
import { msg } from '@/domain/errors'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { useSite } from '../site/site-provider'

export const DIRECTION_NAMES: Record<Direction, string> = { up: msg('Going up'), down: msg('Going down'), steady: msg('Steady') }

/** Which categories take more or less each month. */
export function CategoryTrends() {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  // the sentence is about every category, the list shows the biggest changes
  const trends = useMemo(() => categoryTrends(ledger, today), [ledger, today])
  const shown = biggest(trends)
  const thisMonth = periodOf(today, ledger.profile.month_start_day)
  const most = Math.max(1, ...shown.map((trend) => Math.abs(trend.change)))
  const up = trends.find((trend) => trend.direction === 'up')
  const down = trends.findLast((trend) => trend.direction === 'down')
  const about = ({ category, change }: { category: { name: string }; change: number }) => ({ category: tName(category.name), amount: baht(Math.abs(change)) })

  return (
    <section className="card is-roomy category-trends">
      <HowTitle title={t('Trend by category')}>
        <p>{t('The change is the middle one of the changes between every two months, so one unusual month does not decide it.')}</p>
        <p>{t('Less than 4% a month counts as steady.')}</p>
      </HowTitle>
      <p className="lead">
        {!trends.length
          ? t('Too early to tell. It needs entries from at least 3 months.')
          : up
            ? t('{category} is going up the most, about {amount} more a month.', about(up))
            : down
              ? t('Nothing is going up. {category} goes down the most, about {amount} a month.', about(down))
              : t('Every category is steady.')}
      </p>
      {trends.length > 0 && (
        <>
          <p className="trend-sides sub note" aria-hidden><span>{t('Less each month')}</span><span>{t('More each month')}</span></p>
          <ul>
            {shown.map(({ category, change, direction }) => (
              <li key={category.id} className={`is-${direction}`}>
                <b><span className="emoji" aria-hidden>{category.emoji}</span>{tName(category.name)}</b>
                <span className={cx('trend-bar', change < 0 && 'is-less')} style={{ '--length': Math.abs(change) / most }}><i aria-hidden /><b className="note">{change >= 50 ? '+' : change <= -50 ? '−' : ''}{baht(Math.abs(change))}</b></span>
                {direction !== 'steady' && <span className={`pill is-${direction}`}>{t(DIRECTION_NAMES[direction])}</span>}
              </li>
            ))}
          </ul>
          <p className="sub note">{t('The usual change a month, {from} to {to}. {to} counts as if it goes on like this.', { from: dates.month(shiftPeriod(thisMonth, -5).month), to: dates.month(thisMonth.month) })}</p>
        </>
      )}
    </section>
  )
}
