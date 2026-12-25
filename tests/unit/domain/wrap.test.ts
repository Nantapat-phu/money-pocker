import { describe, expect, test } from 'vitest'
import { totalOf } from '@/domain/ledger/ledger'
import { periodNamed } from '@/domain/periods'
import { reportOf } from '@/domain/reports/report'
import type { Transaction } from '@/domain/types'
import { wrapOf } from '@/domain/reports/wrap'
import { percent, wordsOf } from '@/features/share/words'
import { dateFormats } from '@/i18n/format'
import { translator } from '@/i18n/translate'
import { ACCOUNT, B, CATEGORY, november, TODAY } from '../../support/november'

const nov = november()
const period = periodNamed('2026-11-01', 1)
const speech = { t: translator({}), tName: (name: string) => name, dates: dateFormats('en') }
const entry = (happened_on: string, amount: number, category: string, kind: Transaction['kind'] = 'expense'): Transaction => ({ ...nov.transactions[0]!, id: Math.random(), name: 'Secret dinner', note: 'with Fah', kind, amount: amount * B, happened_on, category_id: CATEGORY[category]!, account_id: ACCOUNT.Cash, bill_id: null, due_on: null })
const story = (transactions: Transaction[], today = '2026-12-05') => wrapOf({ ...nov, transactions }, period, today)!

describe('the pictures of a month', () => {
  test('RPT-12 they say the same as Overview', () => {
    const wrap = wrapOf(nov, period, TODAY)!
    const report = reportOf(nov, { start: period.start, end: TODAY })
    expect(wrap).toMatchObject({ income: report.income, spent: report.spent, saved: 3001 * B, entries: 57, days: 22, isOver: false, isGoalReached: false })
    expect(wrap.categories.map(({ category, spent }) => [category.id, spent])).toEqual(report.categories.filter((c) => c.spent).map((c) => [c.category.id, c.spent]))
    expect(wrap.calendar).toHaveLength(30)
    expect(wrap.calendar.reduce((sum, { spent }) => sum + spent, 0)).toBe(totalOf(nov.transactions, 'expense'))
    expect(wrap.top.map(({ day, category }) => [day, category.name])).toEqual([['2026-11-01', 'Rent'], ['2026-11-05', 'Installments']])
    const words = wordsOf(wrap, speech, false)
    expect(words.when).toBe('1 to 22 November 2026')
    expect(words.cover).toEqual({ title: 'My November money', text: '57 entries so far. Here is where it went.' })
    expect(words.days.title).toBe('Two days took 32%')
    expect(words.kept).toMatchObject({ title: 'I kept so far', share: '24%', pill: null })
  })
  test('RPT-13 amounts are only there when asked for, names and notes of entries never', () => {
    const wrap = story([entry('2026-11-02', 300, 'Food'), entry('2026-11-03', 100, 'Drinks'), entry('2026-11-04', 1000, 'Allowance', 'income')])
    const [without, withAmounts] = [false, true].map((shows) => JSON.stringify(wordsOf(wrap, speech, shows)))
    expect(without).not.toMatch(/฿/)
    expect(withAmounts).toContain('That is ฿300.')
    expect(withAmounts).toContain('That is ฿600.')
    for (const words of [without, withAmounts]) expect(words).not.toMatch(/Secret|Fah/)
  })
  test('RPT-14 a month that is over says whether the goal was reached, and one without money left says so', () => {
    const [food, more] = [entry('2026-11-02', 300, 'Food'), entry('2026-11-02', 100, 'Food')]
    const income = (amount: number) => entry('2026-11-01', amount, 'Allowance', 'income')
    const goal = nov.profile.saving_goal / B
    expect(story([food, income(goal + 300)])).toMatchObject({ mood: 'rich', isGoalReached: true })
    expect(story([food, income(goal + 299)])).toMatchObject({ mood: 'normal', isGoalReached: false })
    const kept = (transactions: Transaction[]) => wordsOf(story(transactions), speech, false).kept
    expect(kept([food, more, income(320)])).toMatchObject({ title: 'Nothing left', share: '25%', text: 'more went out than came in.' })
    expect(kept([food, income(300)])).toMatchObject({ title: 'Nothing left', share: '0%' })
    expect(kept([food])).toMatchObject({ title: 'Nothing came in', share: null })
    expect(story([food, income(300)]).mood).toBe('angry')
    expect(wrapOf({ ...nov, transactions: [income(300)] }, period, TODAY)).toBeNull()
  })
  test('RPT-14 a month is compared with the one before, on the same days', () => {
    const [now, then, late] = [entry('2026-11-02', 90, 'Food'), entry('2026-10-02', 100, 'Food'), entry('2026-10-30', 80, 'Food')]
    expect(wordsOf(story([now, then, late]), speech, false).compared).toBe('I spent 50% less than in October')
    expect(wordsOf(story([now, then, late], '2026-11-10'), speech, false).compared).toBe('I spent 10% less than by this day in October')
    expect(wordsOf(story([now]), speech, false).compared).toBeNull()
  })
  test('one day and one entry have their own words', () => {
    const words = wordsOf(story([entry('2026-11-02', 90, 'Food')]), speech, false)
    expect(words.cover.text).toBe('1 entry in 30 days. Here is where it went.')
    expect(words.days).toMatchObject({ title: 'One day took all of it', text: '2 Nov was mostly for Food. I spent nothing on 29 days.' })
    expect(words.most.text).toBe('I paid for it once in November.')
    expect(words.often.rows).toEqual([{ count: '1', text: 'time for Food' }])
  })
  test('a small part is not nothing, and nearly all is not all', () => {
    expect([percent(1, 1000), percent(999, 1000), percent(1, 1), percent(0, 1), percent(15, 1)]).toEqual(['<1%', '>99%', '100%', '0%', '1,500%'])
  })
})
