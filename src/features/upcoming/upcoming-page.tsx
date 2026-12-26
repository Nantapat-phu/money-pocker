'use client'

import { useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { daysBetween, isDay } from '@/domain/dates'
import { calendarIn, unpaidUntil } from '@/domain/calendar/schedule'
import type { Day } from '@/domain/types'
import { fiveWeeks, groupOf, leavingSoon, type DueGroup } from '@/domain/calendar/upcoming'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { joinList } from '@/i18n/join'
import { Cards } from '@/ui/page/cards'
import { useSite } from '../site/site-provider'
import { DayDues } from './day-dues'
import { DueCalendar } from './due-calendar'
import { InstallmentsCard } from './installments-card'
import { RepeatingCosts } from './repeating-costs'
import { SubscriptionsCard } from './subscriptions-card'
import { useDueText } from './use-due-text'
import './upcoming-page.css'

export function UpcomingPage() {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const dueText = useDueText()
  const [group, setGroup] = useState<DueGroup | 'all'>('all')
  const weekStart = ledger.profile.week_start_day
  const day = useSearchParams().get('day')
  const asked = isDay(day) ? day : null
  const [chosen, setChosen] = useState<Day | null>(asked)
  const [page, setPage] = useState(() => (asked ? Math.max(0, Math.floor(daysBetween(fiveWeeks(today, weekStart, 0).start, asked) / 35)) : 0))
  const range = fiveWeeks(today, weekStart, page)
  const { dues, unpaid } = useMemo(() => {
    const { start, end } = fiveWeeks(today, weekStart, page)
    return { dues: calendarIn(ledger, { start, end }, today), unpaid: unpaidUntil(ledger, end, today) }
  }, [ledger, today, weekStart, page])
  const isShown = (due: (typeof dues)[number]) => group === 'all' || groupOf(due) === group
  const shown = dues.filter(isShown)
  const late = unpaid.filter((due) => due.status === 'overdue' && due.day < range.start && isShown(due))

  const now = fiveWeeks(today, weekStart, 0)
  const soon = useMemo(() => leavingSoon(unpaidUntil(ledger, now.end, today), today, now.end), [ledger, today, now.end])
  // the day that was chosen, or else the first one that needs something
  const first = [...late, ...shown].find((due) => due.status === 'overdue') ?? shown.find((due) => due.day >= today && due.status === 'due') ?? shown[0]
  const isUseful = chosen !== null && ((chosen >= range.start && chosen <= range.end) || late.some((due) => due.day === chosen))
  const picked = isUseful ? chosen : (first?.day ?? (page === 0 ? today : range.start))
  const pickGroup = (next: typeof group) => {
    setGroup(next)
    // a day without anything of this kind would leave the panel empty
    if (!dues.some((due) => due.day === picked && (next === 'all' || groupOf(due) === next))) setChosen(null)
  }
  const amount = bahtOf(soon.amount)
  const names = joinList(t, soon.dues.map((due) => dueText(due).name))
  const others = soon.total - soon.amount
  const rest = others > 0 && t('Everything else up to {date} adds up to {amount}.', { date: dates.long(now.end), amount: bahtOf(others) })
  return (
    <>
      <header className="page-head">
        <div>
          <h1>
            {soon.when === 'overdue' ? t('{amount} is overdue', { amount })
              : soon.when === 'month start' ? t('{amount} leaves in the first 5 days of {month}', { amount, month: dates.month(soon.nextMonth) })
              : soon.amount ? t('{amount} leaves in the next 7 days', { amount })
              : t('Nothing to pay in the next 7 days')}
          </h1>
          {(names || rest) && <p>{names && rest ? t('{names}. {rest}', { names, rest }) : names || rest}</p>}
        </div>
      </header>
      <Cards className="upcoming-page">
        <DueCalendar range={range} dues={shown} late={late} group={group} onGroup={pickGroup} picked={picked} onPick={setChosen} page={page} onPage={setPage} />
        <div className="stack" style={{ '--span': 4 }}>
          <DayDues key={picked} day={picked} dues={[...late, ...shown].filter((due) => due.day === picked)} until={range.end} toPay={leavingSoon(unpaid, today, range.end).total} />
          <InstallmentsCard />
        </div>
        <SubscriptionsCard />
        <RepeatingCosts />
      </Cards>
    </>
  )
}
