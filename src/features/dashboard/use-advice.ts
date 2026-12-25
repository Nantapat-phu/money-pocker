import { useMemo } from 'react'
import { addDays } from '@/domain/dates'
import type { Outlook } from '@/domain/insights/forecast'
import { adviceFor } from '@/domain/insights/insights'
import type { Category } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

type Text = { title: string; why: string; /** Where to do it. `cut` is the card with the wants. */ to: 'cut' | 'goals' | 'add'; link: string; /** The one category it is about. */ category?: Category }

/** The one thing that helps most now, in words. */
export function useAdvice(now: Outlook): Text {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const advice = useMemo(() => adviceFor(ledger, now, today), [ledger, now, today])
  const goal = baht(ledger.profile.saving_goal)
  const end = dates.long(now.period.end)
  const toCut = { to: 'cut', link: t('See where to cut') } as const
  const toGoals = { to: 'goals', link: t('See my goal') } as const
  const reach = (less: number) => t('Spend {less} less a day on wants and you reach your {goal} goal.', { less: baht(less), goal })
  switch (advice.kind) {
    case 'start':
      return { title: t('Log the first thing you buy'), why: t('This page answers more with every entry.'), to: 'add', link: t('Add transaction') }
    case 'below':
      return { title: t('Bring your balance back above zero'), why: t('It is {amount} below zero. Buy only what you need until it is back.', { amount: baht(advice.amount) }), ...toCut }
    case 'runsOut':
      return { title: t('Spend {less} less a day', { less: baht(advice.less) }), why: t('At this pace your money runs out around {day}.', { day: dates.long(advice.day) }), ...toCut }
    case 'over':
      return {
        title: t('Leave {category} until {day}', { category: tName(advice.category.name), day: dates.long(addDays(now.period.end, 1)) }),
        why: [t('It is {amount} over its limit.', { amount: baht(advice.amount) }), advice.less && reach(advice.less)].filter(Boolean).join(' '),
        category: advice.category,
        ...toCut,
      }
    case 'overAll':
      return { title: t('Buy only what you need until {day}', { day: end }), why: t('All spending is {amount} over its limit.', { amount: baht(advice.amount) }), ...toCut }
    case 'less':
      return { title: t('Spend {less} less a day', { less: baht(advice.less) }), why: t('Do it on wants until {day} and you reach your {goal} goal.', { day: end, goal }), ...toCut }
    case 'tooHigh':
      return { title: t('Choose a lower goal for this month'), why: t('{goal} is out of reach, even with no more wants.', { goal }), to: 'goals', link: t('Change my goal') }
    case 'missed':
      return { title: t('Plan the next month'), why: t('You missed your goal of {goal} by {amount}.', { goal, amount: baht(advice.amount) }), ...toGoals }
    case 'noIncome':
      return { title: t('Add your income'), why: t('Then this page can say how much you can spend a day.'), to: 'add', link: t('Add transaction') }
    case 'noGoal':
      return { title: t('Choose a saving goal'), why: t('Then this page can say how much you can spend a day.'), to: 'goals', link: t('Choose a goal') }
    case 'fine':
      return { title: t('Go on like this'), why: t('Your goal is {goal} and you are on pace to reach it.', { goal }), ...toGoals }
  }
}
