import { cutPlan } from './cut-plan'
import { addDays, daysBetween, eachDay } from '../dates'
import { balanceLine, lessADay, type Outlook } from './forecast'
import { entriesIn, spendingByCategory, totalBalance, totalOf } from '../ledger/ledger'
import { limitIn, limitsIn, spendingUse } from './limits'
import { BAHT, sum } from '../money'
import { startOfWeek } from '../calendar/month-calendar'
import type { Period } from '../periods'
import { unpaidUntil } from '../calendar/schedule'
import type { Category, Day, Ledger, Satang, Transaction } from '../types'

const WEEKS = 5
const TOP = 3

export type Room = {
  /** The days it is for. Today is one of them until something is spent. */
  days: number
  /** What is kept when no more than this is spent: the goal, or only a month that does not cost more than it brings in. */
  keeps: 'goal' | 'income' | 'nothing' | 'unknown'
  /** In whole baht, never too much. */
  aDay: Satang
  /** What is still due this month and is taken off first. */
  due: Satang
}
/** What can be spent on each day that is left of the month. After spending something on its last day, what can still be spent on that day. */
export function roomADay(ledger: Ledger, now: Outlook, today: Day): Room {
  const due = sum(unpaidUntil(ledger, now.period.end, today), (d) => (d.category_id === null ? 0 : d.amount!))
  const isSpentOn = ledger.transactions.some((t) => t.happened_on === today && t.kind === 'expense') || ledger.no_spend_days.some((d) => d.day === today)
  const days = Math.max(1, now.daysLeft + (isSpentOn ? 0 : 1))
  if (!now.income) return { keeps: 'unknown', aDay: 0, due, days }
  const over = (kept: Satang) => Math.max(0, Math.floor((now.income - now.spent - due - kept) / days / BAHT) * BAHT)
  const goal = ledger.profile.saving_goal
  // a goal that the forecast calls out of reach is not promised here either
  if (goal && over(goal) && cutPlan(ledger, now).isReachable) return { keeps: 'goal', aDay: over(goal), due, days }
  return { keeps: over(0) ? 'income' : 'nothing', aDay: over(0), due, days }
}

/** The spending of the week of a day and the four before it, and what most of each went to. */
export function weekOf({ transactions, categories, profile }: Pick<Ledger, 'transactions' | 'categories' | 'profile'>, day: Day) {
  const start = startOfWeek(day, profile.week_start_day)
  const daysGone = daysBetween(start, day)
  const weekFrom = (from: Day, days: number) => {
    const entries = entriesIn(transactions, { start: from, end: addDays(from, days) })
    const spending = spendingByCategory(entries)
    return {
      start: from,
      end: addDays(from, days),
      spent: totalOf(entries, 'expense'),
      top: categories.filter((c) => spending.get(c.id)).map((category) => ({ category, spent: spending.get(category.id)! })).sort((a, b) => b.spent - a.spent).slice(0, TOP),
    }
  }
  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(start, (i - WEEKS + 1) * 7)).map((from) => weekFrom(from, from === start ? daysGone : 6))
  const [last, now] = weeks.slice(-2) as [(typeof weeks)[0], (typeof weeks)[0]]
  // on the first morning of a week there is only the one before to tell about
  const topIsBefore = now.top.length === 0
  return {
    weeks,
    spent: now.spent,
    /** On the same days of the week before. */
    before: weekFrom(last.start, daysGone).spent,
    hasBefore: transactions.some((t) => t.happened_on <= addDays(day, -7)),
    isWhole: daysGone === 6,
    top: topIsBefore ? last.top : now.top,
    topIsBefore,
  } // prettier-ignore
}

type Logged = Pick<Ledger, 'transactions' | 'no_spend_days'>
const loggedOn = ({ transactions, no_spend_days }: Logged) => new Set([...transactions.map((t) => t.happened_on), ...no_spend_days.map((d) => d.day)])

/** The last day something was written down for. */
export const latestLogged = (ledger: Logged, today: Day): Day | null => [...loggedOn(ledger)].reduce<Day | null>((last, day) => (day <= today && (!last || day > last) ? day : last), null)

/** How many days of a month could have been logged, and which were not. Today can still be, so it only counts once it is. */
export function daysLogged(ledger: Logged, { start, end }: Pick<Period, 'start' | 'end'>, today: Day): { days: number; missed: Day[] } {
  const logged = loggedOn(ledger)
  const first = [...logged].reduce((min, day) => (day < min ? day : min), today)
  const last = logged.has(today) ? today : addDays(today, -1)
  const days = eachDay(first > start ? first : start, end < last ? end : last)
  return { days: days.length, missed: days.filter((day) => !logged.has(day)) }
}

/** Where the balance is at the end of the month when everything goes on as it does, and the first day below zero on the way. */
export function moneyEnds(ledger: Ledger, now: Outlook, today: Day) {
  const { days, estimate } = balanceLine(ledger, now, now.period, today)
  const last = days.at(-1)!
  return {
    now: last.balance,
    balance: (estimate.at(-1) ?? last).balance,
    // below zero already, there is nothing left to run out
    runsOut: last.balance < 0 ? null : (estimate.find((d) => d.balance < 0)?.day ?? null),
    /** What is expected to be spent, with what is still due. */
    aDay: now.daysLeft ? (now.moreWants + now.moreNeeds) / now.daysLeft : 0,
  }
}

export type Advice =
  | { kind: 'start' | 'noIncome' | 'tooHigh' | 'noGoal' | 'fine' }
  | { kind: 'below' | 'overAll' | 'missed'; amount: Satang }
  | { kind: 'runsOut'; day: Day; less: Satang }
  /** `less` is what the goal still asks for, or 0 when nothing can or has to be done about it. */
  | { kind: 'over'; category: Category; amount: Satang; less: Satang }
  | { kind: 'less'; less: Satang }

/** The one thing that helps most now. These are plain rules, the most urgent first. */
export function adviceFor(ledger: Ledger, now: Outlook, today: Day): Advice {
  if (!ledger.transactions.length) return { kind: 'start' }
  const total = totalBalance(ledger)
  if (total < 0) return { kind: 'below', amount: -total }
  const { balance, runsOut } = moneyEnds(ledger, now, today)
  if (runsOut) return { kind: 'runsOut', day: runsOut, less: lessADay(-balance, now.daysLeft)! }

  const { missing, isReachable, wants } = cutPlan(ledger, now)
  const less = missing && isReachable ? (lessADay(missing, now.daysLeft) ?? 0) : 0
  // payments of a plan come by themselves, so only what was chosen can be left
  const chosen = new Set(wants.map((w) => w.category.id))
  const worst = limitsIn(ledger, now.period)
    .filter((l) => l.state === 'over' && chosen.has(l.category.id))
    .sort((a, b) => b.spent - b.limit! - (a.spent - a.limit!))[0]
  if (worst) return { kind: 'over', category: worst.category, amount: worst.spent - worst.limit!, less }
  const all = spendingUse(ledger, now.period, null)
  if (all.state === 'over') return { kind: 'overAll', amount: all.spent - all.limit! }

  if (!now.income) return { kind: 'noIncome' }
  if (!ledger.profile.saving_goal) return { kind: 'noGoal' }
  if (!missing) return { kind: 'fine' }
  if (!now.daysLeft) return { kind: 'missed', amount: missing }
  return less ? { kind: 'less', less } : { kind: 'tooHigh' }
}

/** The entry behind a piece of advice, and what following it to the end leaves over by the end of the month. Without a category it is about all wants. */
export function behindAdvice(ledger: Ledger, now: Outlook, category: Category | null): { entry: Transaction | undefined; more: number; /** For a goal that is not reached yet. */ isEnough: boolean } {
  const { wants, free, missing } = cutPlan(ledger, now)
  const more = category ? (wants.find((w) => w.category.id === category.id)?.usual ?? 0) : free
  return { entry: category ? tookOver(ledger, now.period, category) : largestWant(ledger, now.period), more, isEnough: missing > 0 && more >= missing }
}
/** The entry that took a category past its limit. */
function tookOver({ transactions, spending_limits }: Ledger, period: Period, { id }: Category) {
  let left = limitIn(spending_limits, id, period.month) ?? Infinity
  return entriesIn(transactions, period)
    .filter((t) => t.category_id === id)
    .sort((a, b) => a.happened_on.localeCompare(b.happened_on) || a.id - b.id)
    .find((t) => (left -= t.amount) < 0)
}
/** Payments of a plan come by themselves, so they are left out. */
function largestWant({ transactions, categories }: Ledger, period: Period) {
  const wants = new Set(categories.filter((c) => c.necessity === 'want').map((c) => c.id))
  return entriesIn(transactions, period)
    .filter((t) => t.due_on === null && wants.has(t.category_id!))
    .sort((a, b) => b.amount - a.amount)[0]
}
