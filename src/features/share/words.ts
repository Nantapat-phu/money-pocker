import { dayOfMonth } from '@/domain/dates'
import { shiftPeriod } from '@/domain/periods'
import type { Satang } from '@/domain/types'
import type { SpentOn, Wrap } from '@/domain/reports/wrap'
import { baht, type DateFormats } from '@/i18n/format'
import type { Translate } from '@/i18n/translate'

type Speech = { t: Translate; tName: (name: string) => string; dates: DateFormats }
type Row = { emoji: string; name: string; value: string; /** 0 to 1, of the longest bar. */ size: number }

/** Every word on the pictures. The drawing adds nothing to them, so this is the whole of what somebody else gets to read. */
export type Words = {
  when: string
  cover: { title: string; text: string }
  most: { label: string; name: string; share: string; text: string; heading: string; list: string; rows: Row[] }
  days: { label: string; title: string; text: string }
  often: { label: string; title: string; rows: { count: string; text: string }[] }
  kept: { label: string; title: string; share: string | null; text: string; pill: string | null }
  compared: string | null
}

/** A small part is not nothing, and nearly all is not all. */
export function percent(part: number, whole: number): string {
  const share = (part / whole) * 100
  if (share > 0 && share < 0.5) return '<1%'
  if (share < 100 && share >= 99.5) return '>99%'
  return `${Math.round(share).toLocaleString('en-US')}%`
}

/** Amounts stay out unless the user asks for them. */
export function wordsOf(wrap: Wrap, { t, tName, dates }: Speech, showsAmounts: boolean): Words {
  const { period, end, isOver, spent, saved, income, top, often, before } = wrap
  const month = dates.month(period.month)
  const nameOf = ({ category }: SpentOn) => tName(category.name)
  const first = wrap.categories[0]!
  const amountOr = (amount: Satang, other: string) => (showsAmounts ? baht(amount) : other)
  const withAmount = (text: string, amount: Satang) => (showsAmounts ? `${text} ${t('That is {amount}.', { amount: baht(amount) })}` : text)

  const entries = wrap.entries === 1 ? t('1 entry') : t('{count} entries', { count: wrap.entries.toLocaleString('en-US') })
  const times = first.times === 1 ? t('I paid for it once in {month}.', { month }) : t('I paid for it {count} times in {month}.', { count: first.times, month })
  const [one, two] = top
  const mostly = !two ? t('{day} was mostly for {category}.', { day: dates.short(one!.day), category: tName(one!.category.name) })
    : one!.category.id === two.category.id ? t('{day} and {other} were mostly for {category}.', { day: dates.short(one!.day), other: dates.short(two.day), category: tName(two.category.name) })
    : t('{day} was mostly for {category}, and {other} for {second}.', { day: dates.short(one!.day), category: tName(one!.category.name), other: dates.short(two.day), second: tName(two.category.name) }) // prettier-ignore
  const free = wrap.daysWithoutSpending
  const freeDays = free === 0 ? '' : free === 1 ? t('I spent nothing on 1 day.') : t('I spent nothing on {count} days.', { count: free })

  return {
    when: t('{first} to {last}', { first: period.start.slice(0, 7) === end.slice(0, 7) ? dayOfMonth(period.start) : dates.short(period.start), last: dates.longYear(end) }),
    cover: {
      title: t('My {month} money', { month }),
      text: isOver ? t('{entries} in {days} days. Here is where it went.', { entries, days: wrap.days }) : t('{entries} so far. Here is where it went.', { entries }),
    },
    most: {
      label: t('Most of it went to'),
      name: nameOf(first),
      share: percent(first.spent, spent),
      text: withAmount(times, first.spent),
      heading: t('{name} took the most', { name: nameOf(first) }),
      list: t('Where it went'),
      rows: wrap.categories.slice(0, 6).map((row) => ({ emoji: row.category.emoji, name: nameOf(row), value: amountOr(row.spent, percent(row.spent, spent)), size: row.spent / first.spent })),
    },
    days: {
      label: t('Day by day'),
      title: two ? t('Two days took {share}', { share: percent(one!.spent + two.spent, spent) }) : t('One day took all of it'),
      text: [mostly, freeDays].filter(Boolean).join(' '),
    },
    often: {
      label: t('Again and again'),
      title: t('What I kept paying for'),
      rows: often.slice(0, 3).map((row) => ({ count: String(row.times), text: row.times === 1 ? t('time for {name}', { name: nameOf(row) }) : t('times for {name}', { name: nameOf(row) }) })),
    },
    kept: keptWords(),
    compared: before === null ? null : comparedWords(before),
  }

  function keptWords(): Words['kept'] {
    const label = t('What stayed in my pocket')
    const pill = wrap.isGoalReached ? t('Saving goal reached') : null
    if (saved > 0) return { label, pill, title: isOver ? t('I kept') : t('I kept so far'), share: percent(saved, income), text: withAmount(t('of what came in.'), saved) }
    if (!income) return { label, pill, title: t('Nothing came in'), share: null, text: t('I paid with what I had before.') }
    if (!saved) return { label, pill, title: t('Nothing left'), share: '0%', text: t('of what came in.') }
    return { label, pill, title: t('Nothing left'), share: percent(-saved, income), text: withAmount(t('more went out than came in.'), -saved) }
  }
  function comparedWords(before: Satang) {
    const other = dates.month(shiftPeriod(period, -1).month)
    const share = percent(Math.abs(spent - before), before)
    if (share === '0%') return isOver ? t('I spent as much as in {month}', { month: other }) : t('I spent as much as by this day in {month}', { month: other })
    if (spent < before) return isOver ? t('I spent {share} less than in {month}', { share, month: other }) : t('I spent {share} less than by this day in {month}', { share, month: other })
    return isOver ? t('I spent {share} more than in {month}', { share, month: other }) : t('I spent {share} more than by this day in {month}', { share, month: other })
  }
}
