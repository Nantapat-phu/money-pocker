'use client'

import { useMemo, useState } from 'react'
import { entriesByDay, longBack } from '@/domain/ledger/activity'
import { yearOf } from '@/domain/dates'
import { startOfWeek } from '@/domain/calendar/month-calendar'
import { sum } from '@/domain/money'
import { useI18n } from '@/i18n/provider'
import { HeatGrid, HeatScale } from '@/ui/charts/heat-grid'
import { HowTitle } from '@/ui/controls/how'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { Segmented } from '@/ui/controls/segmented'
import { useSite } from '../site/site-provider'

const whole = (n: number) => String(Math.round(n))

/** How much was logged on every day, to see where entries are missing. */
export function ActivityCard() {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const [months, setMonths] = useState(6)
  const from = longBack(today, months)
  const days = useMemo(() => entriesByDay(ledger, startOfWeek(from, ledger.profile.week_start_day), today), [ledger, from, today])
  // only whole weeks can be compared
  const weeks = Array.from({ length: Math.floor(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7)).filter((week) => week[0]!.day >= from).map((week) => sum(week, (d) => d.count))
  const text = yearOf(from) === yearOf(today) ? dates.long : dates.longYear

  return (
    <section id="entries" tabIndex={-1} className="card is-roomy is-dark on-dark activity-card" style={{ '--span': 7 }}>
      <div className="row">
        <HowTitle title={t('Entries per day')}>
          <p>{t('Entries of every kind count. The three numbers use whole weeks only, so a week that is not over yet does not pull them down.')}</p>
        </HowTitle>
        <Segmented label={t('How far back')} value={months} onChange={setMonths} options={[{ value: 3, label: t('3 months') }, { value: 6, label: t('6 months') }, { value: 12, label: t('12 months') }]} />
      </div>
      <div className="activity">
        <dl>
          <div><dd className="big"><RollingNumber value={Math.min(...weeks)} format={whole} /></dd><dt className="sub note">{t('Fewest in a week')}</dt></div>
          <div><dd className="big"><RollingNumber value={sum(weeks, (n) => n) / weeks.length} format={whole} /></dd><dt className="sub note">{t('Average a week')}</dt></div>
          <div><dd className="big"><RollingNumber value={Math.max(...weeks)} format={whole} /></dd><dt className="sub note">{t('Most in a week')}</dt></div>
        </dl>
        <HeatGrid key={`${months} ${today}`} days={days} from={from} />
      </div>
      <div className="row"><span aria-live="polite">{t('{from} to {to}', { from: text(from), to: text(today) })}</span><HeatScale /></div>
    </section>
  )
}
