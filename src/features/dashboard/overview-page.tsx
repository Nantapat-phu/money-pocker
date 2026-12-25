'use client'

import { useMemo, useState } from 'react'
import { latestLogged } from '@/domain/insights/insights'
import { isWithin } from '@/domain/periods'
import type { Day } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { MonthPicker } from '@/ui/controls/month-picker'
import { ExportButton } from '../reports/export-button'
import { ShareButton } from '../share/share-button'
import { useSite } from '../site/site-provider'
import { ComingUp } from './coming-up'
import { DayCard } from './day-card'
import { ForecastCard } from './forecast-card'
import { Greeting } from './greeting'
import { MonthCalendar, type CalendarView } from './month-calendar'
import { MoneyCard } from './money-card'
import { useMonth } from './use-month'
import { WeekCard } from './week-card'
import './dashboard.css'
import './overview-page.css'

/** The whole picture on one page: what there is, where it goes, what comes next. */
export function OverviewPage() {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { shown, picker, backToNow } = useMonth()
  const { period, entries, isNow } = shown
  const [picked, setPicked] = useState<Day | null>(null)
  const [view, setView] = useState<CalendarView>('both')

  // many write everything down in the evening, so the card starts with the last day that has something
  const latest = useMemo(() => latestLogged(ledger, today) ?? today, [ledger, today])
  const lastWithEntry = entries.reduce((day, { happened_on }) => (happened_on > day ? happened_on : day), '')
  const day = picked && isWithin(picked, period) ? picked : isNow ? latest : lastWithEntry || period.end

  return (
    <>
      <header className="page-head">
        <h1>{t('Overview')}</h1>
        <div className="page-tools">
          <MonthPicker {...picker} />
          <ShareButton period={period} />
          <ExportButton key={period.month} range={{ start: period.start, end: isNow ? today : period.end }} />
        </div>
      </header>
      <Cards className="dashboard">
        <Greeting now={shown.now} />
        <WeekCard {...shown} />
        <ForecastCard {...shown} onNow={backToNow} />
        <ComingUp />
        {/* on the first of a month the last day with entries is in the month before */}
        <MonthCalendar {...shown} picked={isWithin(day, period) ? day : today} onPick={setPicked} view={view} onView={setView} />
        <div className="stack overview-side" style={{ '--span': 4 }}>
          <DayCard day={day} view={view} now={isNow && day === latest ? shown.now : null} />
          <MoneyCard />
        </div>
      </Cards>
    </>
  )
}
