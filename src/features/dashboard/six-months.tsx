'use client'

import { useMemo, useState } from 'react'
import { BAHT } from '@/domain/money'
import { monthlySpending, spendingTrend } from '@/domain/insights/trends'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { HowTitle } from '@/ui/controls/how'
import { DIRECTION_NAMES } from '../goals/category-trends'
import { useSite } from '../site/site-provider'

const plain = (satang: number) => baht(satang).replace('฿', '')

/** Six months next to each other, and where the spending is going. */
export function SixMonths() {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const months = useMemo(() => monthlySpending(ledger, today), [ledger, today])
  const trend = useMemo(() => spendingTrend(months, today), [months, today])
  const [picked, setPicked] = useState(months.length - 1)
  const most = Math.max(1, ...months.map((m) => m.expected))
  const { period, spent, expected } = months[picked]!
  const before = months[picked - 1]
  const isGoingOn = expected - spent >= BAHT / 2
  const more = expected - (before?.expected ?? 0)
  const say = { month: dates.month(period.month), spent: baht(spent), total: baht(expected), day: dates.short(period.end), amount: baht(Math.abs(more)), before: before ? dates.month(before.period.month) : '' }

  return (
    <section id="six-months" tabIndex={-1} className="card is-roomy six-months" style={{ '--span': 5 }}>
      <div className="row at-top">
        <div>
          <HowTitle title={t('Six months of spending')}>
            <p>{t('This month counts as what you spent so far plus what is still expected.')}</p>
            <p>{t('The change is the middle one of the changes between every two months, so one unusual month does not decide it.')}</p>
          </HowTitle>
          <p className="sub">
            {!trend ? t('The trend needs entries from at least 3 months.') : trend.direction === 'steady' ? t('About the same every month.') : trend.direction === 'up' ? t('About {amount} more each month.', { amount: baht(trend.change) }) : t('About {amount} less each month.', { amount: baht(-trend.change) })}
          </p>
        </div>
        {trend && trend.direction !== 'steady' && <span className={`pill is-${trend.direction}`}>{t(DIRECTION_NAMES[trend.direction])}</span>}
      </div>
      <div className="month-bars" role="group" aria-label={t('Spending by month')}>
        {months.map((m, i) => (
          <button
            key={m.period.month}
            type="button"
            className={`is-${m.direction}`}
            aria-pressed={i === picked}
            aria-label={`${dates.month(m.period.month)}, ${m.expected > m.spent ? t('{amount} estimated', { amount: baht(m.expected) }) : baht(m.spent)}`}
            onPointerEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            onClick={() => setPicked(i)}
          >
            <span style={{ '--height': m.expected / most, '--sure': m.expected ? m.spent / m.expected : 0 }}><b className="note">{plain(m.expected)}</b><i /></span>
            <span className="sub note">{dates.shortMonth(m.period.month)}</span>
          </button>
        ))}
      </div>
      <p className="month-detail" aria-live="polite">
        {isGoingOn ? t('{month}: {spent} so far, about {total} by {day}.', say) : t('{month}: {spent}.', say)}{' '}
        {before && before.expected > 0 && (months[picked]!.direction === 'steady' ? t('About the same as {before}.', say) : more > 0 ? t('{amount} more than {before}.', say) : t('{amount} less than {before}.', say))}
      </p>
      <p className="legend sub note">
        <span className="is-up"><i className="dot" />{t('Up on the month before')}</span><span className="is-steady"><i className="dot" />{t('Steady')}</span><span className="is-down"><i className="dot" />{t('Down')}</span>
      </p>
    </section>
  )
}
