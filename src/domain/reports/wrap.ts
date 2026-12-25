import { daysBetween, eachDay, weekdayOf } from '../dates'
import { compareMonths } from '../insights/compare'
import { entriesIn, spendingByCategory, totalOf } from '../ledger/ledger'
import { pockerMood, type Mood } from '../insights/mood'
import type { Period } from '../periods'
import type { Category, Day, Ledger, Satang } from '../types'

export type SpentOn = { category: Category; spent: Satang; /** How many entries. */ times: number }
export type WrapDay = { day: Day; spent: Satang }

/** A month as a story to share. It holds categories and totals only, never the name or the note of an entry. */
export type Wrap = {
  period: Period
  /** The last day it tells about: today, while the month goes on. */
  end: Day
  isOver: boolean
  days: number
  entries: number
  income: Satang
  spent: Satang
  saved: Satang
  isGoalReached: boolean
  mood: Mood
  /** Every category with spending, the most money first. */
  categories: SpentOn[]
  /** The same categories, the most entries first. */
  often: SpentOn[]
  /** Every day of the month, and how many empty places the calendar has before the first. */
  calendar: WrapDay[]
  offset: number
  /** Up to two days that took the most, in the order of the calendar, and what each was mostly for. */
  top: (WrapDay & { category: Category })[]
  daysWithoutSpending: number
  /** Spending on the same days of the month before, or null when there is nothing to compare with. */
  before: Satang | null
}

/** Null when nothing was spent, because there is no story then. */
export function wrapOf(ledger: Ledger, period: Period, today: Day): Wrap | null {
  const isOver = period.end < today
  const end = isOver ? period.end : today
  const entries = entriesIn(ledger.transactions, { start: period.start, end })
  const expenses = entries.filter((entry) => entry.kind === 'expense')
  if (!expenses.length) return null

  const [income, spent] = [totalOf(entries, 'income'), totalOf(entries, 'expense')]
  const saved = income - spent
  const goal = ledger.profile.saving_goal
  const spending = spendingByCategory(expenses)
  const categories = ledger.categories
    .filter(({ id }) => spending.has(id))
    .map((category) => ({ category, spent: spending.get(category.id)!, times: expenses.filter((entry) => entry.category_id === category.id).length }))
    .sort((a, b) => b.spent - a.spent)

  const calendar = eachDay(period.start, period.end).map((day) => ({ day, spent: totalOf(expenses.filter((entry) => entry.happened_on === day), 'expense') }))
  const mostlyFor = (day: Day) => {
    const ofDay = spendingByCategory(expenses.filter((entry) => entry.happened_on === day))
    return categories.reduce((most, { category }) => ((ofDay.get(category.id) ?? 0) > (ofDay.get(most.id) ?? 0) ? category : most), categories[0]!.category)
  }
  const top = calendar
    .filter((day) => day.spent)
    .toSorted((a, b) => b.spent - a.spent)
    .slice(0, 2)
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((day) => ({ ...day, category: mostlyFor(day.day) }))
  const { before, hasBefore } = compareMonths(ledger, period, today)

  return {
    period, end, isOver, income, spent, saved, categories, calendar, top,
    days: daysBetween(period.start, end) + 1,
    entries: entries.length,
    // rent can still be due in a month that goes on, so the goal is only reached when it is over
    isGoalReached: isOver && goal > 0 && saved >= goal,
    mood: pockerMood({ total: 0, saving: saved, goal: isOver ? goal : 0, hasEntries: true }),
    often: categories.toSorted((a, b) => b.times - a.times || b.spent - a.spent),
    offset: (weekdayOf(period.start) - ledger.profile.week_start_day + 7) % 7,
    daysWithoutSpending: calendar.filter((day) => day.day <= end && !day.spent).length,
    before: hasBefore && before > 0 ? before : null,
  } // prettier-ignore
}
