import { useMemo } from 'react'
import { cutPlan } from '@/domain/insights/cut-plan'
import { addMonths } from '@/domain/dates'
import { lessADay, type Outlook } from '@/domain/insights/forecast'
import { limitsIn, spendingUse } from '@/domain/insights/limits'
import type { Mood } from '@/domain/insights/mood'
import { BAHT } from '@/domain/money'
import { unpaidUntil } from '@/domain/calendar/schedule'
import type { Satang } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

/** What Pocker can say now. The first line is the most useful one. */
export function usePockerLines({ mood, total, now, logged }: { mood: Mood; total: Satang; now: Outlook; logged: number }): string[] {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const goal = ledger.profile.saving_goal
  const limits = useMemo(() => limitsIn(ledger, now.period), [ledger, now.period])
  const all = useMemo(() => spendingUse(ledger, now.period, null), [ledger, now.period])
  const { missing, isReachable } = useMemo(() => cutPlan(ledger, now), [ledger, now])
  const due = useMemo(() => unpaidUntil(ledger, addMonths(today, 1), today).find((d) => !d.isIncome && d.kind !== 'loan'), [ledger, today])

  if (!ledger.transactions.length) return [t('Hello. Add your first entry and I will do the sums.'), t('A coffee counts too. Log the small things.'), t('Set a goal and I will tell you how far it is.')]
  const over = limits.filter((l) => l.state === 'over').sort((a, b) => b.spent - b.limit! - (a.spent - a.limit!))[0]?.category
  const thanks = logged > 1 ? t('{n} things logged today. Thank you.', { n: logged }) : logged ? t('1 thing logged today. Thank you.') : t('Nothing logged today yet. Did you buy anything?')
  const limitLine = all.state === 'over' ? t('We are {amount} over the limit for all spending.', { amount: baht(all.spent - all.limit!) }) : over ? t('{category} is over its limit. Skip it this week?', { category: tName(over.name) }) : all.limit || limits.some((l) => l.limit) ? t('No limit passed this month. Nice work.') : t('Give a category a limit and I will watch it.')
  const extra = now.saving - goal
  const less = isReachable && lessADay(missing, now.daysLeft)

  if (mood === 'angry')
    return [
      total < 0 ? t("I'm below zero. Can we stop here?") : t('Nothing is left to save this month.'),
      ...(now.saving <= 0 ? [t('At this pace, nothing is left to save.')] : []),
      ...(due ? [t('{name} is due on {day}. Hold the rest.', { name: tName(due.name), day: dates.long(due.day) })] : []),
      t('Shall we look at your limits?'),
    ]
  if (mood === 'rich')
    return [
      t('Goal reached. {amount} is safe.', { amount: baht(goal) }),
      extra >= BAHT / 2 ? t('You have {amount} extra. Save it or enjoy it?', { amount: baht(extra) }) : t('Right on the goal. Well done.'),
      limitLine,
      thanks,
    ]
  if (!goal) return [t('No goal yet. How much shall we save?'), limitLine, thanks]
  return [
    missing ? t('{amount} more and we reach the goal.', { amount: baht(missing) }) : extra >= BAHT / 2 ? t('A new month. Log the first thing you buy.') : t('Right on the goal. Well done.'),
    ...(less ? [t('Spend {amount} less a day and we make it.', { amount: baht(less) })] : []),
    limitLine,
    thanks,
  ]
}
