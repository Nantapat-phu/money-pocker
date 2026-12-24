import { dayIn, daysBetween } from './dates'
import { entriesIn, totalOf, wantsAndNeeds } from './ledger'
import { sum } from './money'
import { periodOf, shiftPeriod, type Period } from './periods'
import { unpaidUntil } from './schedule'
import type { Day, Forecast, Ledger, Satang, Transaction } from './types'

export type Outlook = {
  period: Period
  daysGone: number
  daysLeft: number
  income: Satang
  spent: Satang
  wants: Satang
  needs: Satang
  /** Expected until the end of the month, in satang with fractions. Round when it is shown. */
  moreWants: number
  moreNeeds: number
  wantsTotal: number
  /** What is likely to be left of this month's income. */
  saving: number
  /** How the wants were worked out. */
  method: Forecast['method']
  daysOfData: number
}

const isScheduled = (t: Transaction) => t.bill_id !== null || t.installment_id !== null || t.subscription_id !== null

export function outlook(ledger: Ledger, today: Day): Outlook {
  const startDay = ledger.profile.month_start_day
  const period = periodOf(today, startDay)
  const entries = entriesIn(ledger.transactions, period)
  const daysGone = daysBetween(period.start, today) + 1
  const daysLeft = period.days - daysGone
  const { want: wants, need: needs } = wantsAndNeeds(entries, ledger.categories)

  const isWant = (id: number | null) => ledger.categories.find((c) => c.id === id)?.necessity === 'want'
  const due = unpaidUntil(ledger, period.end, today).filter((d) => d.category_id !== null)
  const dueTotal = (want: boolean) => sum(due, (d) => (isWant(d.category_id) === want ? d.amount! : 0))

  // Bills and other planned payments come once, so they are added by their date and kept out of the daily average.
  const planned = sum(entries, (t) => (t.kind === 'expense' && isScheduled(t) && !isWant(t.category_id) ? t.amount : 0))
  const moreNeeds = ((needs - planned) / daysGone) * daysLeft + dueTotal(false)

  // A want subscription is usually inside the daily average. It is only added when it is more than the average allows for.
  const average = Math.max((wants / daysGone) * daysLeft, dueTotal(true))
  const learned = ledger.forecasts.at(-1)
  const usesModel = learned?.method === 'ml' && learned.made_on === today
  const moreWants = usesModel ? Math.max(learned.wants_total - wants, dueTotal(true)) : average

  const income = expectedIncome(ledger, period, today)
  const spent = wants + needs
  const first = ledger.transactions.reduce((min, t) => (t.happened_on < min ? t.happened_on : min), today)
  return {
    period, daysGone, daysLeft, income, spent, wants, needs, moreWants, moreNeeds,
    wantsTotal: wants + moreWants,
    saving: income - spent - moreWants - moreNeeds,
    method: usesModel ? 'ml' : 'formula',
    daysOfData: usesModel ? learned.days_of_data : daysBetween(first, today) + 1,
  } // prettier-ignore
}

/** Until the last payday of the month, last month's income is the better guess. */
function expectedIncome({ transactions, paydays }: Ledger, period: Period, today: Day): Satang {
  const income = totalOf(entriesIn(transactions, period), 'income')
  const stillToCome = paydays.some(({ day }) => [period.start, period.end].some((month) => {
    const on = dayIn(month, day)
    return on > today && on <= period.end
  }))
  return stillToCome ? Math.max(income, totalOf(entriesIn(transactions, shiftPeriod(period, -1)), 'income')) : income
}
