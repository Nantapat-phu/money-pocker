import { addDays, dayIn, daysBetween, eachDay } from '../dates'
import { dailyBalances, entriesIn, totalOf, wantHabits, wantsAndNeeds } from '../ledger/ledger'
import { BAHT, sum, wholeBaht } from '../money'
import { periodOf, shiftPeriod, type Period } from '../periods'
import { unpaidUntil, type Due } from '../calendar/schedule'
import type { Day, Forecast, Ledger, Satang, Transaction } from '../types'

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
  /** The part of the wants that is for payments with a due date. */
  dueWants: Satang
  wantsTotal: number
  /** What is likely to be left of this month's income. */
  saving: number
  /** How the wants were worked out. */
  method: Forecast['method']
  daysOfData: number
}

/** Paid for a due date. The date stays when the bill or plan is deleted later, its id does not. */
const isPlanned = (t: Transaction) => t.kind === 'expense' && t.due_on !== null

export function outlook(ledger: Ledger, today: Day): Outlook {
  const startDay = ledger.profile.month_start_day
  const period = periodOf(today, startDay)
  const entries = entriesIn(ledger.transactions, period)
  const daysGone = daysBetween(period.start, today) + 1
  const daysLeft = period.days - daysGone
  const { want: wants, need: needs } = wantsAndNeeds(entries, ledger.categories)

  const isWant = (id: number | null) => ledger.categories.find((c) => c.id === id)?.necessity === 'want'
  const due = unpaidUntil(ledger, period.end, today).filter((d) => d.category_id !== null)
  const [dueWants, dueNeeds] = [due.filter((d) => isWant(d.category_id)), due.filter((d) => !isWant(d.category_id))]
  const total = (dues: Due[]) => sum(dues, (d) => d.amount!)

  // Bills and other planned payments come once, so they are added by their date and kept out of the daily average.
  const planned = sum(entries, (t) => (isPlanned(t) && !isWant(t.category_id) ? t.amount : 0))
  const moreNeeds = ((needs - planned) / daysGone) * daysLeft + total(dueNeeds)

  // Want subscriptions are small and usually inside the daily average. They only count when they are more than it allows for.
  const [subscriptions, others] = [dueWants.filter((d) => d.kind === 'subscription'), dueWants.filter((d) => d.kind !== 'subscription')]
  const learned = ledger.forecasts.at(-1)
  const usesModel = learned?.method === 'ml' && learned.made_on === today && daysLeft > 0
  const habitsSince = (from: Day) => sum(wantHabits(entries, ledger.categories), (t) => (t.happened_on >= from ? t.amount : 0))
  // the model answered before the first entry of today, so what was spent today is a part of its answer
  const expected = usesModel ? learned.wants_to_come - habitsSince(today) : (habitsSince(period.start) / daysGone) * daysLeft
  const moreWants = Math.max(expected, total(subscriptions)) + total(others)

  const income = expectedIncome(ledger, period, today)
  const spent = wants + needs
  const first = ledger.transactions.reduce((min, t) => (t.happened_on < min ? t.happened_on : min), today)
  return {
    period, daysGone, daysLeft, income, spent, wants, needs, moreWants, moreNeeds,
    dueWants: total(dueWants),
    wantsTotal: wants + moreWants,
    saving: income - spent - moreWants - moreNeeds,
    method: usesModel ? 'ml' : 'formula',
    daysOfData: usesModel ? learned.days_of_data : daysBetween(first, today) + 1,
  } // prettier-ignore
}

/** What the forecast is made of, in whole baht that add up. The rounding goes into what is still expected, because that is a guess anyway. */
export function savingParts(now: Pick<Outlook, 'income' | 'spent' | 'moreWants' | 'moreNeeds' | 'saving'>) {
  const [income, spent, wants, saving] = [now.income, now.spent, now.moreWants, now.saving].map(wholeBaht) as [number, number, number, number]
  const rest = income - spent - saving
  if (now.moreNeeds >= BAHT) return { income, spent, wants, needs: rest - wants, saving }
  return wants ? { income, spent, wants: rest, needs: 0, saving } : { income, spent: income - saving, wants, needs: 0, saving }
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

/** What to spend less each day to get there, in whole baht and never too little. null on the last day, when there is nothing left to divide. */
export const lessADay = (missing: number, daysLeft: number): Satang | null => (daysLeft ? Math.max(0, Math.ceil(missing / daysLeft / BAHT - 1e-6)) * BAHT : null)

/** The balance of a month by day. The days still to come are an estimate, a straight line to what is likely to be left. */
export function balanceLine(ledger: Ledger, now: Outlook, { start, end }: Period, today: Day) {
  if (end < today) return { days: dailyBalances(ledger, { start, end }), estimate: [] }
  const days = dailyBalances(ledger, { start, end: today })
  const incomeToCome = now.income - totalOf(entriesIn(ledger.transactions, { start, end: today }), 'income')
  const aDay = (incomeToCome - now.moreWants - now.moreNeeds) / now.daysLeft
  return { days, estimate: eachDay(addDays(today, 1), end).map((day, i) => ({ day, balance: days.at(-1)!.balance + aDay * (i + 1) })) }
}
