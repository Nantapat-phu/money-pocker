'use client'

import { useMemo, useState } from 'react'
import { addMonths } from '@/domain/dates'
import { outlook } from '@/domain/forecast'
import { entriesIn } from '@/domain/ledger'
import { isWithin, periodNamed, periodOf } from '@/domain/periods'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/cards'
import { MonthPicker } from '@/ui/month-picker'
import { ExportButton } from '../reports/export-button'
import { ShareButton } from '../share/share-button'
import { useSite } from '../site/site-provider'
import { ActivityCard } from './activity-card'
import { BalanceCard } from './balance-card'
import { CardsCard } from './cards-card'
import { ComingUp } from './coming-up'
import { DayCard } from './day-card'
import { ForecastCard } from './forecast-card'
import { Greeting } from './greeting'
import { MonthCalendar, type CalendarView } from './month-calendar'
import { SixMonths } from './six-months'
import { SpentCard } from './spent-card'
import { WantsCard } from './wants-card'
import './overview-page.css'

export function OverviewPage() {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const startDay = ledger.profile.month_start_day
  const thisMonth = periodOf(today, startDay).month
  // no month means the one that goes on, also when a tab stays open into the next
  const [month, setMonth] = useState<Day | null>(null)
  const [picked, setPicked] = useState<Day | null>(null)
  const [view, setView] = useState<CalendarView>('both')

  const now = useMemo(() => outlook(ledger, today), [ledger, today])
  const period = useMemo(() => periodNamed(month ?? thisMonth, startDay), [month, thisMonth, startDay])
  const entries = useMemo(() => entriesIn(ledger.transactions, period), [ledger.transactions, period])
  // one empty month before it can be reached too, to see that there is nothing earlier
  const first = useMemo(() => periodOf(ledger.transactions.reduce((day, { happened_on }) => (happened_on < day ? happened_on : day), today), startDay).month, [ledger.transactions, today, startDay])
  const isNow = period.month === thisMonth
  const lastWithEntry = entries.reduce((day, { happened_on }) => (happened_on > day ? happened_on : day), '')
  const day = picked && isWithin(picked, period) ? picked : isNow ? today : lastWithEntry || period.end
  const show = (next: Day) => setMonth(next === thisMonth ? null : next)
  const shown = { now, period, entries, isNow }

  return (
    <>
      <header className="page-head">
        <h1>{t('Overview')}</h1>
        <div className="page-tools">
          <MonthPicker value={period.month} min={addMonths(first, -1)} max={thisMonth} onChange={show} />
          <ShareButton period={period} />
          <ExportButton key={period.month} range={{ start: period.start, end: isNow ? today : period.end }} />
        </div>
      </header>
      <Cards className="overview">
        <Greeting now={now} />
        <SpentCard {...shown} />
        <ForecastCard {...shown} onNow={() => setMonth(null)} />
        <BalanceCard key={period.month} {...shown} />
        <MonthCalendar {...shown} picked={day} onPick={setPicked} view={view} onView={setView} />
        <div className="stack overview-side" style={{ '--span': 4 }}>
          <DayCard day={day} entries={entries} view={view} />
          <WantsCard {...shown} />
        </div>
        <ActivityCard />
        <CardsCard />
        <SixMonths />
        <ComingUp />
      </Cards>
    </>
  )
}
