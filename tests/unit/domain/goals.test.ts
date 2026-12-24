import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { setNecessity, setSpendingLimit } from '@/domain/commands/goals'
import { cutPlan, spreadOver, trySpending } from '@/domain/cut-plan'
import { outlook } from '@/domain/forecast'
import { limitIn, limitsIn, limitState, spendingUse } from '@/domain/limits'
import { baht } from '@/domain/money'
import { periodOf } from '@/domain/periods'
import type { Ledger } from '@/domain/types'
import { B, CATEGORY, entry, november, refusal, TODAY } from '../../support/november'

const nov = november()
const NOVEMBER = periodOf(TODAY)
const withGoal = (goal: number, ledger: Ledger = nov): Ledger => ({ ...ledger, profile: { ...ledger.profile, saving_goal: goal * B } })
const spending = (name: string, amount: number) => entry({ amount: amount * B, category_id: CATEGORY[name] })
const inBaht = (satang: number) => Number((satang / B).toFixed(2))

describe('limits', () => {
  test('GOL-05 near starts at 80% and over starts above 100%', () => {
    expect([399.99, 400, 500, 500.01].map((spent) => limitState(Math.round(spent * B), 500 * B))).toEqual(['ok', 'near', 'near', 'over'])
  })
  test('GOL-06 the November sample', () => {
    const names = (state: string) => limitsIn(nov, NOVEMBER).filter((l) => l.state === state).map((l) => l.category.name)
    expect(names('over')).toEqual(['Shopping'])
    expect(names('near').toSorted()).toEqual(['Entertainment', 'Health', 'Installments', 'Phone', 'Rent', 'Subscriptions', 'Utilities'])
  })
  test('a limit that only a bill used is paid', () => {
    expect(limitsIn(nov, NOVEMBER).filter((l) => l.isPaid).map((l) => l.category.name).toSorted()).toEqual(['Installments', 'Phone', 'Rent'])
  })
  test('GOL-07 the limit for all spending warns in the same way', () => {
    const ledger = applyChanges(nov, setSpendingLimit(nov, { categoryId: null, amount: '11,500', opened: null }, TODAY))
    expect(spendingUse(ledger, NOVEMBER, null)).toMatchObject({ spent: 9_499 * B, state: 'near' })
    const more = { ...ledger, transactions: [...ledger.transactions, spending('Food', 2101)] }
    expect(spendingUse(more, NOVEMBER, null)).toEqual({ spent: 11_600 * B, limit: 11_500 * B, state: 'over' })
  })
  test('GOL-03 without a limit there is no warning', () => {
    const ledger = applyChanges(nov, setSpendingLimit(nov, { categoryId: CATEGORY.Shopping!, amount: '0', opened: 500 * B }, TODAY))
    expect(spendingUse(ledger, NOVEMBER, CATEGORY.Shopping!)).toEqual({ spent: 690 * B, limit: null, state: 'none' })
  })
  test('GOL-04 a limit cannot be negative or text', () => {
    const set = (amount: string) => refusal(() => setSpendingLimit(nov, { categoryId: CATEGORY.Travel!, amount, opened: null }, TODAY))
    expect([set('-1'), set('abc')]).toEqual(['Enter an amount above 0.', 'Enter an amount above 0.'])
    expect(set('')).toBeNull()
  })
  test('a limit that was changed somewhere else is not overwritten', () => {
    expect(refusal(() => setSpendingLimit(nov, { categoryId: CATEGORY.Food!, amount: '100', opened: 3_000 * B }, TODAY))).toMatch('somewhere else')
  })
  test('income has no limit and is not a want or a need', () => {
    expect(refusal(() => setSpendingLimit(nov, { categoryId: CATEGORY.Wages!, amount: '100', opened: null }, TODAY))).not.toBeNull()
    expect(refusal(() => setNecessity(nov, { opened: nov.categories.find((c) => c.name === 'Wages')!, necessity: 'want' }))).not.toBeNull()
  })
  test('a hidden category is only listed while it is used', () => {
    const hide = (name: string) => limitsIn({ ...nov, categories: nov.categories.map((c) => (c.name === name ? { ...c, is_hidden: true } : c)) }, NOVEMBER).some((l) => l.category.name === name)
    expect([hide('Travel'), hide('Drinks')]).toEqual([false, true])
  })
  test('a category can become a need', () => {
    const drinks = nov.categories.find((c) => c.name === 'Drinks')!
    const after = applyChanges(nov, setNecessity(nov, { opened: drinks, necessity: 'need' }))
    expect(after.categories.find((c) => c.id === drinks.id)!.necessity).toBe('need')
    expect(limitIn(after.spending_limits, drinks.id, '2026-11-01')).toBe(500 * B)
  })
})

describe('where to cut', () => {
  function plan(goal: number, ledger = nov) {
    const now = outlook(ledger, TODAY)
    const { wants, ...rest } = cutPlan(withGoal(goal, ledger), now)
    const left = Object.fromEntries(wants.map((w) => [w.category.id, w.usual - w.cut]))
    const { saving } = trySpending(now, { wants, ...rest }, left)
    return { ...rest, cuts: Object.fromEntries(wants.map((w) => [w.category.name, inBaht(w.cut)])), saving: inBaht(saving) }
  }
  test('GOL-08 when the goal will be reached, nothing needs cutting', () => {
    expect(plan(800)).toMatchObject({ missing: 0, cuts: { Shopping: 0, Entertainment: 0, Drinks: 0 } })
  })
  test('nothing is missing without a goal, or when it is less than half a baht', () => {
    expect(plan(0).missing).toBe(0)
    expect(plan(838)).toMatchObject({ missing: 0, cuts: { Shopping: 0 } })
  })
  test('GOL-09 it cuts the most overspent want first, by half at most', () => {
    expect(plan(1000)).toMatchObject({ isReachable: true, cuts: { Shopping: 130, Entertainment: 40, Drinks: 0 }, saving: 1007.73 })
  })
  test('GOL-10 when half is not enough it cuts up to three quarters', () => {
    expect(plan(1240)).toMatchObject({ cuts: { Shopping: 200, Entertainment: 180, Drinks: 30 }, saving: 1247.73 })
  })
  test('GOL-11 when that is not enough it cuts everything that can be cut', () => {
    expect(plan(1440)).toMatchObject({ cuts: { Shopping: 277.88, Entertainment: 249.69, Drinks: 74.7 }, saving: 1440 })
  })
  test('GOL-12 a goal that cannot be reached is said plainly', () => {
    const { isReachable, free, missing } = plan(1600)
    const most = outlook(nov, TODAY).saving + free
    expect([isReachable, baht(most), baht(missing - free)]).toEqual([false, '฿1,522', '฿78'])
  })
  test('GOL-13 a subscription due this month is not something to cut', () => {
    const { cuts, free, booked } = plan(1000)
    expect(cuts).not.toHaveProperty('Subscriptions')
    expect([free, booked].map(inBaht)).toEqual([684.64, 35])
  })
  test('GOL-14 needs are never suggested', () => {
    const over = { ...nov, transactions: [...nov.transactions.filter((t) => t.category_id !== CATEGORY.Shopping), spending('Food', 1880)] }
    expect(Object.keys(plan(3000, over).cuts)).toEqual(['Entertainment', 'Drinks'])
  })
  test('GOL-16 the sliders and the daily amount say the same thing', () => {
    const now = outlook(nov, TODAY)
    const free = cutPlan(nov, now)
    const left = Object.fromEntries(free.wants.map((w) => [w.category.id, w.usual - ({ Shopping: 130, Entertainment: 40 }[w.category.name] ?? 0) * B]))
    const tried = trySpending(now, free, left)
    expect([tried.less, tried.lessADay, tried.saving].map(inBaht)).toEqual([170, 21.25, 1007.73])
    const spread = spreadOver(now, free, tried.aDay)
    expect(inBaht(trySpending(now, free, spread).saving)).toBe(1007.73)
  })
  test('GOL-26 wants that ML expects can be cut before the first one of the month', () => {
    const today = '2026-12-02'
    const forecasts = [{ made_on: today, wants_to_come: 1500 * B, method: 'ml' as const, days_of_data: 90 }]
    const december = { ...nov, subscriptions: [], forecasts }
    const now = outlook(december, today)
    const { free, booked, wants, isReachable } = cutPlan(withGoal((now.saving + 500 * B) / B, december), now)
    expect([free, booked, isReachable].map(Number)).toEqual([1500 * B, 0, 1])
    // split the way the wants of November were
    expect(wants.map((w) => w.category.name)).toEqual(['Shopping', 'Entertainment', 'Drinks'])
    expect(wants.reduce((sum, w) => sum + w.usual, 0)).toBeCloseTo(1500 * B)
    expect(wants.reduce((sum, w) => sum + w.cut, 0)).toBe(500 * B)
  })
  test('without wants, or on the last day, there is nothing to try', () => {
    expect(cutPlan({ ...nov, transactions: [] }, outlook({ ...nov, transactions: [] }, TODAY)).wants).toEqual([])
    const last = outlook(nov, '2026-11-30')
    const { free, wants } = cutPlan(nov, last)
    expect([free, trySpending(last, { ...cutPlan(nov, last) }, {}).aDay, wants.length]).toEqual([0, 0, 3])
  })
})
