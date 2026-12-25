import type { Outlook } from './forecast'
import { entriesIn, spendingByCategory } from '../ledger/ledger'
import { limitIn } from './limits'
import { BAHT, sum } from '../money'
import type { Category, Ledger, Transaction } from '../types'

const STEP = 10 * BAHT

/** Amounts are satang with fractions, because they are a forecast. Round them when they are shown. */
export type CutPlan = {
  /** What is still expected for wants and cannot be cut, such as a subscription that is due. */
  booked: number
  /** What is still expected for wants and can be cut. */
  free: number
  /** What is missing to reach the goal. */
  missing: number
  isReachable: boolean
  wants: { category: Category; /** Likely to be spent on it until the end of the month. */ usual: number; cut: number }[]
}

/** How much less to spend on which wants to reach the goal. The one furthest over its limit goes first, and no more is taken from each than needed. */
export function cutPlan({ profile, categories, transactions, spending_limits }: Ledger, now: Outlook): CutPlan {
  const entries = entriesIn(transactions, now.period)
  const spent = spendingByCategory(entries)
  const wantIds = new Set(categories.filter((c) => c.necessity === 'want').map((c) => c.id))
  // the payments of plans come by themselves, whatever the user does
  const chosenIn = (some: Transaction[]) => spendingByCategory(some.filter((t) => t.due_on === null && wantIds.has(t.category_id!)))
  const thisMonth = chosenIn(entries)
  // ML expects wants before the first one of the month, so they are split the way they were before
  const chosen = thisMonth.size ? thisMonth : chosenIn(transactions)
  const cuttable = categories.filter((c) => chosen.has(c.id))
  const all = sum(cuttable, (c) => chosen.get(c.id)!)
  const free = all ? Math.max(0, now.moreWants - now.dueWants) : 0
  // less than half a baht is shown as reached, and without a goal nothing is missing
  const short = profile.saving_goal - now.saving
  const missing = profile.saving_goal && short >= BAHT / 2 ? short : 0

  const used = (c: Category) => (spent.get(c.id) ?? 0) / (limitIn(spending_limits, c.id, now.period.month) ?? Infinity)
  const wants = cuttable.map((category) => ({ category, usual: (free * chosen.get(category.id)!) / all, cut: 0 })).sort((a, b) => used(b.category) - used(a.category))
  const upTo = (part: number) => (usual: number) => Math.floor((usual * part) / STEP) * STEP
  const inSteps = Math.ceil(missing / STEP - 1e-9) * STEP
  const part = [0.5, 0.75].find((p) => sum(wants, (w) => upTo(p)(w.usual)) >= inSteps)
  let rest = part ? inSteps : missing
  for (const want of wants) {
    want.cut = Math.min(rest, part ? upTo(part)(want.usual) : want.usual)
    rest -= want.cut
  }
  return { booked: now.moreWants - free, free, missing, isReachable: missing <= free + BAHT / 2, wants }
}

/** What is still to be spent on each category, by its id. */
export type Left = Record<number, number>

/** What the month comes to when this is spent until its end. A category that is not in it goes on as usual. */
export function trySpending(now: Outlook, { free, booked, wants }: CutPlan, left: Left) {
  const more = sum(wants, (w) => left[w.category.id] ?? w.usual)
  const aDay = (amount: number) => (now.daysLeft ? amount / now.daysLeft : 0)
  return { saving: now.saving + free - more, less: free - more, lessADay: aDay(free - more), aDay: aDay(booked + more) }
}
/** The other way: a daily amount for all wants, with every category changing by the same part. */
export function spreadOver(now: Outlook, { free, booked, wants }: CutPlan, aDay: number): Left {
  const part = free ? Math.max(0, aDay * now.daysLeft - booked) / free : 0
  return Object.fromEntries(wants.map((w) => [w.category.id, w.usual * part]))
}
