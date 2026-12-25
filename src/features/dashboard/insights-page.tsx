'use client'

import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { MonthPicker } from '@/ui/controls/month-picker'
import { ActivityCard } from './activity-card'
import { AnswersCard } from './answers-card'
import { BalanceCard } from './balance-card'
import { goToCard } from './go-to-card'
import { SixMonths } from './six-months'
import { useMonth } from './use-month'
import { WantsCard } from './wants-card'
import './dashboard.css'
import './insights-page.css'

/** What to do about the numbers, and why. */
export function InsightsPage() {
  const { t } = useI18n()
  const { shown, picker, backToNow } = useMonth()
  return (
    <>
      <header className="page-head">
        <h1>{t('Insights')}</h1>
        <div className="page-tools"><MonthPicker {...picker} /></div>
      </header>
      <Cards className="dashboard">
        <AnswersCard {...shown} onNow={backToNow} />
        <WantsCard {...shown} />
        <BalanceCard key={shown.period.month} {...shown} />
        <SixMonths />
        <ActivityCard />
      </Cards>
      <p className="back-to-top"><a className="button" href="#content" onClick={goToCard}>{t('Back to top')}</a></p>
    </>
  )
}
