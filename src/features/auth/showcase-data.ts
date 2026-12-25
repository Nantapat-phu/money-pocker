import { addDays, eachDay } from '@/domain/dates'
import { outlook } from '@/domain/insights/forecast'
import { accountBalances, dailyBalances, entriesIn, totalOf } from '@/domain/ledger/ledger'
import { periodOf } from '@/domain/periods'
import type { Category, Transaction } from '@/domain/types'
import { sampleLedger } from '../demo/sample-ledger'

const SHOWN_DAY = '2026-11-22'
const WEEKS = 25

/** What the Sign in page shows: one November of the sample data, worked out by the same formulas as the site. */
export function showcase() {
  const ledger = sampleLedger(SHOWN_DAY)
  const period = periodOf(SHOWN_DAY)
  const november = entriesIn(ledger.transactions, period)
  const category = new Map(ledger.categories.map((c) => [c.id, c]))
  const account = new Map(ledger.accounts.map((a) => [a.id, a]))
  const balances = accountBalances(ledger)
  const counts = Map.groupBy(ledger.transactions, (t) => t.happened_on)
  const forecast = outlook(ledger, SHOWN_DAY)
  const line = (t: Transaction) => ({
    id: t.id, day: t.happened_on, name: t.name, kind: t.kind, amount: t.amount,
    account: account.get(t.account_id)!.name,
    category: categoryOf(category.get(t.category_id ?? 0)),
  }) // prettier-ignore
  return {
    today: SHOWN_DAY,
    period,
    income: totalOf(november, 'income'),
    spending: totalOf(november, 'expense'),
    entries: november.filter((t) => t.kind !== 'transfer').map(line),
    logged: eachDay(addDays(SHOWN_DAY, 1 - WEEKS * 7), SHOWN_DAY).map((day) => ({ day, count: counts.get(day)?.length ?? 0 })),
    cards: ledger.cards.map((card) => ({ ...card, account: account.get(card.account_id)! })),
    balances: ledger.accounts.map((a) => ({ name: a.name, balance: balances.get(a.id)! })),
    saving: forecast.saving,
    goal: ledger.profile.saving_goal,
    daysLeft: forecast.daysLeft,
    balanceByDay: dailyBalances(ledger, { start: period.start, end: SHOWN_DAY }).map((d) => d.balance),
    balanceAtEnd: dailyBalances(ledger, { start: SHOWN_DAY, end: SHOWN_DAY })[0]!.balance - forecast.moreWants - forecast.moreNeeds,
  }
}
const categoryOf = (c: Category | undefined) => c && { name: c.name, emoji: c.emoji, isWant: c.necessity === 'want' }

export type Showcase = ReturnType<typeof showcase>
