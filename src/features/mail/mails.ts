import type { Alert } from '@/domain/reports/alerts'
import { monthOf } from '@/domain/dates'
import { msg } from '@/domain/errors'
import type { Summary } from '@/domain/reports/summary'
import type { Day, Ledger } from '@/domain/types'
import { baht, bahtOf, countOf } from '@/i18n/format'
import { rangeText } from '@/i18n/range-text'
import type { Words } from '@/i18n/words'
import { entryName } from '../entries/entry-name'
import { alertText } from '../notifications/alert-text'
import { buttons, card, heading, list, paragraph, pocker, total, type Mail, type Row } from './layout'

/** `site` is the address of the website, for links and pictures. */
type For = { words: Words; site: string }

export const SETTINGS_LINK = msg('Change emails in Settings')

const WHERE = { goals: msg('See my limits'), upcoming: msg('What is due'), loans: msg('Who owes who') }

/** Everything about money that is new today, in one mail. */
export function moneyMail(alerts: Alert[], today: Day, { words, site }: For): Mail {
  const { t, dates } = words
  const titles = alerts.map((alert) => alertText(alert, words).title)
  const [first, count] = [titles[0]!, alerts.length - 1]
  const page = alertText(alerts[0]!, words).page as keyof typeof WHERE
  return {
    subject: !count ? first : count === 1 ? t('{first}, and 1 more thing', { first }) : t('{first}, and {count} more things', { first, count }),
    preview: titles.slice(1).join('. '),
    foot: t('Money alerts come in one email a day at most.'),
    body:
      heading(count ? t('{count} money matters worth a look', { count: count + 1 }) : t('One money matter worth a look')) +
      paragraph(t('It is {day}. Here is what is new, while there is still time to plan.', { day: dates.full(today) })) +
      card(list(alerts.map((alert) => alertRow(alert, words)))) +
      buttons({ label: t(WHERE[page]), href: `${site}/${page}` }),
  }
}
function alertRow(alert: Alert, words: Words): Row {
  const { t, tName, dates } = words
  if ('due' in alert) {
    const { kind, name, day, amount, status, isIncome } = alert.due
    const on = { day: dates.full(day) }
    const note = status === 'overdue' ? t('Was due on {day}', on) : kind === 'subscription' ? t('Renews on {day}', on) : kind !== 'loan' ? t('Due on {day}', on) : isIncome ? t('Pays you back on {day}', on) : t('You pay it back on {day}', on)
    return { title: tName(name), note, amount: bahtOf(amount!) }
  }
  const [spent, limit] = [baht(alert.spent), baht(alert.limit)]
  const amount = baht(Math.abs(alert.limit - alert.spent))
  if (alert.topic === 'wants_forecast') return { title: t('All wants together'), note: t('About {spent} at the end of the month, limits {limit}', { spent, limit }), amount: t('{amount} over', { amount }), isHot: true }
  const isHot = alert.topic === 'limit_over'
  return { title: alert.name === null ? t('All spending') : tName(alert.name), note: t('Spent {spent} of {limit}', { spent, limit }), amount: isHot ? t('{amount} over', { amount }) : t('{amount} left', { amount }), isHot }
}

/** For a day with nothing logged. */
export function reminderMail(day: Day, time: string, { words: { t, dates }, site }: For): Mail {
  return {
    subject: t('Nothing logged today yet'),
    preview: t("Add today's spending while you still remember it."),
    foot: t('You set this reminder for {time}. It only comes on days with nothing logged.', { time: time.slice(0, 5) }),
    body:
      heading(t('Got a minute to log today?')) +
      paragraph(t('There is nothing logged for {day}. If you spent nothing, tell us and the day will still count.', { day: dates.full(day) })) +
      buttons({ label: t('Add transaction'), href: `${site}/add` }, { label: t('No spending today'), href: `${site}/add?none=${day}`, isQuiet: true }),
  }
}

/** Comes with the file of `backupFile`. */
export function backupMail({ transactions }: Ledger, { words: { t, dates }, site }: For): Mail {
  const days = transactions.map((entry) => entry.happened_on).sort()
  const about = { count: countOf(days.length), first: dates.longYear(days[0]!), last: dates.longYear(days.at(-1)!) }
  return {
    subject: t('Your Money Pocker backup'),
    preview: t('Every entry in one Excel file.'),
    foot: t('You asked for this backup in Settings, where you can also turn it off.'),
    body:
      heading(t('Here is your backup')) +
      paragraph(days.length === 1 ? t('The Excel file has your one entry, from {first}. Keep it somewhere safe.', about) : t('The Excel file has all {count} entries, from {first} to {last}. Keep it somewhere safe.', about)) +
      paragraph(t('Everything you logged is in it, so send it on only to people you trust. Import can read spending and income back into the site, up to 5,000 rows at a time. Transfers, loans and balance corrections are in the file, but you would add those again yourself.')) +
      buttons({ label: t('Open Overview'), href: `${site}/overview` }),
  }
}

const MOST_ENTRIES = 20

/** One summary in three rhythms: a day lists its entries, a week or a month its biggest categories. */
export function summaryMail(summary: Summary, ledger: Ledger, time: string, { words, site }: For): Mail {
  const { t, tName } = words
  const { every, spent, expenses, most } = summary
  const accountName = (id: number) => tName(ledger.accounts.find((a) => a.id === id)!.name)
  const categoryName = (id: number | null) => tName(ledger.categories.find((c) => c.id === id)!.name)
  const say = RHYTHMS[every](summary, words, time.slice(0, 5))
  const rows: Row[] =
    every === 'daily'
      ? expenses.slice(-MOST_ENTRIES).map((e) => ({ title: entryName(e, ledger.loans, words), note: `${categoryName(e.category_id)}, ${accountName(e.account_id)}`, amount: bahtOf(e.amount) }))
      : most.map(({ category, spent: part }) => ({ title: tName(category.name), note: t('{percent}% of the total', { percent: Math.round((part / spent) * 100) }), amount: baht(part) })) // prettier-ignore
  return {
    ...say,
    body: heading(say.title) + paragraph(say.intro) + card(total(say.total, baht(spent)), list(rows), pocker(site, say.line), list(totalRows(summary, words))) + buttons({ label: t('Open Overview'), href: `${site}/overview` }),
  }
}

function totalRows({ every, now, income, spent, range, goal }: Summary, { t, dates }: Words): Row[] {
  const goalNote = goal ? t('Goal {amount}', { amount: baht(goal) }) : t('No goal set')
  if (every === 'monthly')
    return [
      { title: t('Money in'), note: rangeText(t, dates, range, true), amount: baht(income) },
      { title: income < spent ? t('Spent more than came in') : t('Money saved'), note: goalNote, amount: baht(Math.abs(income - spent)), isHot: income < spent },
    ]
  return [
    { title: t('Spent this month'), note: rangeText(t, dates, { start: now.period.start, end: range.end }, true), amount: baht(now.spent) },
    { title: t('Expected saving'), note: goalNote, amount: baht(now.saving) },
  ]
}

type Say = Omit<Mail, 'body'> & { title: string; intro: string; total: string; line: string }
const RHYTHMS: Record<Summary['every'], (summary: Summary, words: Words, time: string) => Say> = {
  daily: ({ range, entries, missing, goal, now }, { t, dates }, time) => {
    const day = dates.full(range.end)
    const count = entries.length
    const about = { day, count, weekday: dates.weekday(range.end) }
    return {
      subject: t('Your money today, {day}', about),
      preview: count === 1 ? t('One entry today, and where the month is heading.') : count ? t('{count} entries today, and where the month is heading.', about) : t('Nothing today, and where the month is heading.'),
      foot: t('You get this summary every day at {time}.', { time }),
      title: t('Here is how your {weekday} went', about),
      intro: count === 1 ? t('You logged one entry on {day}. Below is how the month is going so far.', about) : count ? t('You logged {count} entries on {day}. Below is what you spent, and how the month is going so far.', about) : t('You logged nothing on {day}. Below is how the month is going so far.', about),
      total: t('Spent today'),
      line: missing ? t('{amount} more and you reach your saving goal.', { amount: baht(missing) }) : now.saving <= 0 ? t('At this pace, nothing is left to save.') : goal ? t('You are on the way to your saving goal.') : t('No goal yet. How much shall we save?'),
    } // prettier-ignore
  },
  weekly: ({ range, expenses, spent, before }, { t, dates }, time) => {
    const about = { days: rangeText(t, dates, range, true), count: expenses.length }
    const more = spent - (before ?? spent)
    return {
      subject: t('Your money this week, {days}', about),
      preview: t('Where the week went, and where the month is heading.'),
      foot: t('You get this summary at the end of each week, at {time}.', { time }),
      title: t('Your week is done, here is where it went'),
      intro: expenses.length === 1 ? t('In the week of {days} you logged 1 expense. Below is how the month is going so far.', about) : expenses.length ? t('In the week of {days} you logged {count} expenses. Below is what took the most, and how the month is going so far.', about) : t('In the week of {days} you logged no expenses. Below is how the month is going so far.', about),
      total: t('Spent this week'),
      line: before === null ? t('Your first week is in. Keep it going.') : more > 0 ? t('{amount} more than last week.', { amount: baht(more) }) : more ? t('{amount} less than last week. Keep it going.', { amount: baht(-more) }) : t('Exactly as much as last week.'),
    } // prettier-ignore
  },
  monthly: ({ period, expenses, spent, before }, { t, dates }, time) => {
    const about = { month: dates.month(period.month), count: expenses.length }
    const more = spent - (before ?? spent)
    const compared = { amount: baht(Math.abs(more)), month: dates.monthName(((monthOf(period.month) + 10) % 12) + 1) }
    return {
      subject: t('Your money in {month}', about),
      preview: t('Where the month went, and how much you saved.'),
      foot: t('You get this summary at the end of each month, at {time}.', { time }),
      title: t('{month} is over, here is how it went', about),
      intro: expenses.length === 1 ? t('You logged 1 expense in {month}. Below is what you managed to save.', about) : expenses.length ? t('You logged {count} expenses in {month}. Below is what took the most, and what you managed to save.', about) : t('You logged no expenses in {month}. Below is what came in.', about),
      total: t('Spent in {month}', about),
      line: before === null ? t('Your first month is in. Keep it going.') : more > 0 ? t('{amount} more than {month}.', compared) : more ? t('{amount} less than {month}. Keep it going.', compared) : t('Exactly as much as {month}.', compared),
    } // prettier-ignore
  },
}
