'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { compareMonths } from '@/domain/insights/compare'
import { behindAdvice, daysLogged, moneyEnds } from '@/domain/insights/insights'
import { belowZero, dailyBalances, totalOf } from '@/domain/ledger/ledger'
import { limitsIn } from '@/domain/insights/limits'
import { BAHT } from '@/domain/money'
import { shiftPeriod } from '@/domain/periods'
import { directionOf, monthlySpending, STEADY } from '@/domain/insights/trends'
import type { Category } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Icon } from '@/ui/icon'
import { useEntryName } from '../entries/use-entry-name'
import { useSite } from '../site/site-provider'
import { goToCard } from './go-to-card'
import type { ShownMonth } from './shown-month'
import { useAdvice } from './use-advice'
import { useDaysText } from './use-days-text'

/** The questions behind the numbers, answered. What helps most stands first, and each answer leads to the card that shows it. */
export function AnswersCard(props: ShownMonth & { onNow: () => void }) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const { period, isNow } = props
  const daysText = useDaysText()
  const { days, missed } = useMemo(() => daysLogged(ledger, period, today), [ledger, period, today])
  const say = { days, month: dates.month(period.month) }
  const logged = !days
    ? t('Nothing to log yet')
    : missed.length === days
      ? t('No, nothing was logged')
      : missed.length
        ? t('No, nothing on {days}', { days: daysText(missed) })
        : isNow
          ? days > 1 ? t('Yes, all {days} days of {month} so far', say) : t('Yes, so far')
          : t('Yes, all {days} days of {month}', say)
  const money = useMoneyAnswer(props)
  const spending = useSpendingAnswer(props)
  const answers = [
    { to: 'balance', ...money },
    { to: 'six-months', ...spending },
    { to: 'entries', question: t('Did I log every day?'), answer: logged },
  ]
  return (
    <section className="answers" aria-label={t('Answers')}>
      {isNow ? <DoFirst {...props} /> : <LookBack {...props} />}
      <ul>
        {answers.map(({ to, question, answer }) => (
          <li key={to}><a href={`#${to}`} onClick={goToCard}><span className="sub">{question}</span><b>{answer}</b><i><Icon name="down" /></i></a></li>
        ))}
      </ul>
    </section>
  )
}

function DoFirst({ now }: ShownMonth) {
  const { t } = useI18n()
  const { base } = useSite()
  const { title, why, to, link, category = null } = useAdvice(now)
  return (
    <div className="answers-first on-dark">
      <h2>{t('Do this first')}</h2>
      <strong>{title}</strong>
      <p>{why}</p>
      {/* where to cut is the card below, so there is nothing to open */}
      {to === 'cut' ? <Behind now={now} category={category} /> : <Link className="button" href={`${base}/${to}`}>{link}</Link>}
    </div>
  )
}

/** What led to it, and what doing it brings. */
function Behind({ now, category }: { now: ShownMonth['now']; category: Category | null }) {
  const { t, dates } = useI18n()
  const { ledger } = useSite()
  const entryName = useEntryName()
  const { entry, more, isEnough } = useMemo(() => behindAdvice(ledger, now, category), [ledger, now, category])
  const say = { amount: baht(more), day: dates.long(now.period.end), goal: baht(ledger.profile.saving_goal) }
  return (
    <dl>
      {entry && (
        <div>
          <dt>{category ? t('What took it over') : t('Your largest want this month')}</dt>
          <dd>{t('{name} for {amount} on {day}.', { name: entryName(entry), amount: baht(entry.amount), day: dates.long(entry.happened_on) })}</dd>
        </div>
      )}
      {more >= BAHT && (
        <div>
          <dt>{category ? t('If you buy no more of it') : t('If you buy no more wants')}</dt>
          <dd>{[t('About {amount} more is left on {day}.', say), isEnough && t('That is enough for your {goal} goal.', say)].filter(Boolean).join(' ')}</dd>
        </div>
      )}
    </dl>
  )
}

/** Nothing can be done about a month that is over, so it says how it went. */
function LookBack({ period, entries, onNow }: ShownMonth & { onNow: () => void }) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const goal = ledger.profile.saving_goal
  const saved = totalOf(entries, 'income') - totalOf(entries, 'expense')
  const worst = useMemo(() => limitsIn(ledger, period).filter((l) => l.state === 'over').sort((a, b) => b.spent - b.limit! - (a.spent - a.limit!))[0], [ledger, period])
  const say = { goal: baht(goal), amount: baht(goal - saved) }
  return (
    <div className="answers-first on-dark">
      <h2>{t('How {month} went', { month: dates.month(period.month) })}</h2>
      <strong>{!entries.length ? t('Nothing was logged') : saved >= 0 ? t('You saved {amount}', { amount: baht(saved) }) : t('You spent {amount} more than came in', { amount: baht(-saved) })}</strong>
      <p>
        {entries.length > 0 && [
          goal > 0 && (saved >= goal ? t('That is your goal of {goal} or more.', say) : t('That is {amount} short of your goal of {goal}.', say)),
          worst && t('{category} went {amount} over its limit.', { category: tName(worst.category.name), amount: baht(worst.spent - worst.limit!) }),
        ].filter(Boolean).join(' ')}
      </p>
      <button type="button" className="button" onClick={onNow}>{t('Back to this month')}</button>
    </div>
  )
}

function useMoneyAnswer({ now, period, entries, isNow }: ShownMonth) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const daysText = useDaysText()
  return useMemo(() => {
    if (!isNow) {
      const below = belowZero(dailyBalances(ledger, period)).map((d) => d.day)
      return { question: t('Did my money last?'), answer: below.length ? t('No, it was below zero on {days}', { days: daysText(below) }) : t('Yes, it never went below zero') }
    }
    if (!entries.length) return { question: t('Will my money last?'), answer: t('It takes the first entry of the month to say') }
    const { balance, runsOut } = moneyEnds(ledger, now, today)
    const left = { amount: baht(balance), day: dates.long(now.period.end) }
    const answer = runsOut ? t('No, it runs out around {day}', { day: dates.long(runsOut) }) : balance < 0 ? t('No, it is below zero') : now.daysLeft ? t('Yes, about {amount} is left on {day}', left) : t('Yes, {amount} is left', left)
    return { question: t('Will my money last?'), answer }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the words only change with the language, and so does t
  }, [ledger, now, period, entries, today, isNow, t, dates])
}

function useSpendingAnswer({ period, entries, isNow }: ShownMonth) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const { spent, before, hasBefore } = useMemo(() => {
    if (!isNow) return compareMonths(ledger, period, today)
    // a month that goes on is compared as it is likely to end
    const [last, month] = monthlySpending(ledger, today).slice(-2)
    return { spent: month!.expected, before: last!.expected, hasBefore: last!.expected > 0 }
  }, [ledger, period, today, isNow])
  const say = { amount: baht(Math.abs(spent - before)), month: dates.month(shiftPeriod(period, -1).month) }
  const direction = directionOf(spent - before, before, STEADY)
  const answer = () => {
    if (isNow && !entries.length && hasBefore) return t('It takes the first entry of the month to say')
    if (!hasBefore || !before) return t('It takes a second month of entries to compare')
    if (direction === 'steady') return t('About the same as {month}', say)
    if (direction === 'down') return isNow ? t('Yes, about {amount} less than {month}', say) : t('Yes, {amount} less than {month}', say)
    return isNow ? t('No, about {amount} more than {month}', say) : t('No, {amount} more than {month}', say)
  }
  return { question: isNow ? t('Am I spending less than before?') : t('Did I spend less than before?'), answer: answer() }
}
