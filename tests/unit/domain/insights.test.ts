import { describe, expect, test } from 'vitest'
import { cutPlan } from '@/domain/insights/cut-plan'
import { outlook } from '@/domain/insights/forecast'
import { adviceFor, behindAdvice, daysLogged, latestLogged, moneyEnds, roomADay, weekOf } from '@/domain/insights/insights'
import { periodNamed, periodOf } from '@/domain/periods'
import type { Ledger, Transaction } from '@/domain/types'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const NOV = periodOf(TODAY)
const with_ = (...more: Transaction[]): Ledger => ({ ...nov, transactions: [...nov.transactions, ...more] })
const goal = (saving_goal: number): Ledger => ({ ...nov, profile: { ...nov.profile, saving_goal: saving_goal * B } })
const on = (happened_on: string, amount: number, name = 'Food', more: Partial<Transaction> = {}) => entry({ id: 800 + Number(happened_on.slice(8)), happened_on, amount: amount * B, category_id: CATEGORY[name], ...more })

describe('OVW-39 what can be spent a day', () => {
  const room = (ledger: Ledger, today = TODAY) => roomADay(ledger, outlook(ledger, today), today)
  test('is the income without the spending, the goal and what is still due', () => {
    const { keeps, aDay, due } = room(nov)
    expect(keeps).toBe('goal')
    // 12,500 - 9,499 - 1,000 - what is due, over 8 days
    expect(aDay).toBe(Math.floor((2001 - due / B) / 8) * B)
    expect(aDay * 8 + due).toBeLessThanOrEqual(2001 * B)
  })
  test('without a goal, or when it is out of reach, it only keeps the month above zero', () => {
    expect(room(goal(0)).keeps).toBe('income')
    expect(room(goal(3001))).toMatchObject({ keeps: 'income' })
  })
  test('it does not promise a goal that the forecast calls out of reach', () => {
    // needs at 600 a day leave no room for the goal, whatever happens to the wants
    const needs = with_(on('2026-11-22', 100), on('2026-11-01', 1800))
    expect(cutPlan(needs, outlook(needs, TODAY)).isReachable).toBe(false)
    expect(room(needs)).toMatchObject({ keeps: 'income', aDay: Math.floor((1101 - 35) / 8) * B })
  })
  test('there can be nothing left', () => {
    expect(room(with_(on('2026-11-21', 5000)))).toMatchObject({ keeps: 'nothing', aDay: 0 })
  })
  test('without income it is not known', () => {
    expect(room({ ...nov, transactions: [], paydays: [] }).keeps).toBe('unknown')
  })
  test('a day counts until something is spent on it', () => {
    const morning = { ...nov, bills: [], subscriptions: [], installments: [], loans: [] }
    expect(room(morning, '2026-11-29')).toMatchObject({ keeps: 'goal', aDay: 1000 * B, days: 2 })
    expect(room({ ...morning, transactions: [...nov.transactions, on('2026-11-29', 101)] }, '2026-11-29')).toMatchObject({ aDay: 1900 * B, days: 1 })
    expect(room({ ...morning, no_spend_days: [{ day: '2026-11-29' }] }, '2026-11-29')).toMatchObject({ aDay: 2001 * B, days: 1 })
  })
  test('on the last day it is all for that day', () => {
    const last = { ...nov, bills: [], subscriptions: [], installments: [], loans: [] }
    expect(room(last, '2026-11-30')).toMatchObject({ keeps: 'goal', aDay: 2001 * B })
  })
})

describe('OVW-40 the spending by week', () => {
  test('five weeks, the change, and where it went', () => {
    const { weeks, spent, before, isWhole, top } = weekOf(nov, TODAY)
    expect(weeks.map((w) => w.start)).toEqual(['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16'])
    expect(weeks.at(-1)!.spent).toBe(spent)
    expect([spent / B, before / B, isWhole]).toEqual([1999, 1895, true])
    expect(top.map((c) => [c.category.name, c.spent / B])).toEqual([['Food', 635], ['Shopping', 575], ['Entertainment', 270]])
  })
  test('a week that goes on is compared with the same days', () => {
    // Wednesday: 16 to 18 next to 9 to 11
    const { spent, before, isWhole } = weekOf(nov, '2026-11-18')
    expect([spent / B, before / B, isWhole]).toEqual([1080, 1015, false])
  })
  test('each week says where the most of it went', () => {
    const { weeks } = weekOf(nov, TODAY)
    expect(weeks[3]).toMatchObject({ start: '2026-11-09', end: '2026-11-15', spent: 1895 * B })
    expect(weeks[3]!.top).toHaveLength(3)
    expect(weeks.map((w) => w.top.every((c, i) => !i || c.spent <= w.top[i - 1]!.spent))).toEqual([true, true, true, true, true])
  })
  test('while nothing is spent this week, it says where the week before went', () => {
    expect(weekOf(nov, TODAY).topIsBefore).toBe(false)
    const { spent, top, topIsBefore } = weekOf(nov, '2026-11-23')
    expect([spent, topIsBefore]).toEqual([0, true])
    expect(top.map((c) => [c.category.name, c.spent / B])).toEqual([['Food', 635], ['Shopping', 575], ['Entertainment', 270]])
    expect(weekOf(with_(on('2026-11-23', 40)), '2026-11-23')).toMatchObject({ topIsBefore: false, top: [{ spent: 40 * B }] })
  })
  test('weeks can start on Sunday', () => {
    const sunday = { ...nov, profile: { ...nov.profile, week_start_day: 0 as const } }
    expect(weekOf(sunday, TODAY).weeks.at(-1)).toMatchObject({ start: '2026-11-22', spent: 224 * B })
  })
})

describe('OVW-41 the last day with entries', () => {
  test('is today only when something was logged today', () => {
    expect(latestLogged(nov, TODAY)).toBe(TODAY)
    expect(latestLogged(nov, '2026-11-23')).toBe(TODAY)
    // also in the month before
    expect(latestLogged({ ...nov, no_spend_days: [] }, '2026-12-01')).toBe(TODAY)
  })
  test('a day marked as no spending counts, and a new user has none', () => {
    expect(latestLogged({ ...nov, no_spend_days: [{ day: '2026-11-23' }] }, '2026-11-23')).toBe('2026-11-23')
    expect(latestLogged({ transactions: [], no_spend_days: [] }, TODAY)).toBe(null)
  })
})

describe('OVW-42 will the money last', () => {
  test('what is left at the end of the month, at the usual pace', () => {
    const { balance, runsOut, aDay } = moneyEnds(nov, outlook(nov, TODAY), TODAY)
    expect([Math.round(balance / B), runsOut, Math.round(aDay / B)]).toEqual([1318, null, 270])
  })
  test('the day it runs out', () => {
    const poor = with_(on('2026-11-01', 2600, 'Rent', { due_on: '2026-11-01' }))
    // 881 left at 270 a day lasts until 25 November
    expect(moneyEnds(poor, outlook(poor, TODAY), TODAY).runsOut).toBe('2026-11-26')
  })
  test('a balance that is below zero now does not run out again', () => {
    const below = with_(on('2026-11-01', 5000, 'Rent', { due_on: '2026-11-01' }))
    expect(moneyEnds(below, outlook(below, TODAY), TODAY)).toMatchObject({ now: -1519 * B, runsOut: null })
  })
  test('on the last day it is what there is', () => {
    expect(moneyEnds(nov, outlook(nov, '2026-11-30'), '2026-11-30')).toMatchObject({ balance: 3481 * B, runsOut: null })
  })
})

describe('OVW-43 did I log every day', () => {
  test('every day has an entry', () => {
    expect(daysLogged(nov, NOV, TODAY)).toEqual({ days: 22, missed: [] })
  })
  test('today is not missed yet, and a day without spending is not missed', () => {
    const ledger = { ...nov, transactions: nov.transactions.filter((t) => t.happened_on !== TODAY && t.happened_on !== '2026-11-10'), no_spend_days: [] }
    expect(daysLogged(ledger, NOV, TODAY)).toEqual({ days: 21, missed: ['2026-11-10'] })
    expect(daysLogged({ ...ledger, no_spend_days: [{ day: '2026-11-10' }] }, NOV, TODAY).missed).toEqual([])
  })
  test('days before the first entry do not count, and a month before it has none', () => {
    expect(daysLogged({ transactions: [on('2026-11-20', 1)], no_spend_days: [] }, NOV, '2026-11-21')).toEqual({ days: 1, missed: [] })
    expect(daysLogged({ transactions: [on('2026-11-20', 1)], no_spend_days: [] }, periodNamed('2026-10-01'), TODAY).days).toBe(0)
  })
})

describe('OVW-44 what to do first', () => {
  const kind = (ledger: Ledger, today = TODAY) => adviceFor(ledger, outlook(ledger, today), today)
  const within = (ledger: Ledger): Ledger => ({ ...ledger, spending_limits: [] })
  test('the want that is furthest over its limit', () => {
    expect(kind(nov)).toMatchObject({ kind: 'over', category: { name: 'Shopping' }, amount: 190 * B, less: 21 * B })
  })
  test('a balance below zero, and money that runs out, come before it', () => {
    expect(kind(with_(on('2026-11-01', 5000, 'Rent', { due_on: '2026-11-01' })))).toMatchObject({ kind: 'below' })
    const poor = kind(with_(on('2026-11-01', 2600, 'Rent', { due_on: '2026-11-01' })))
    // 2,163 to come and 881 there, over 8 days
    expect(poor).toEqual({ kind: 'runsOut', day: '2026-11-26', less: 161 * B })
  })
  test('the limit for all spending', () => {
    expect(kind({ ...nov, spending_limits: [{ id: 1, category_id: null, from_month: '2026-11-01', amount: 9000 * B }] })).toEqual({ kind: 'overAll', amount: 499 * B })
  })
  test('the goal, when no limit was passed', () => {
    expect(kind(within(nov))).toEqual({ kind: 'less', less: 21 * B })
    expect(kind(within(goal(5000)))).toEqual({ kind: 'tooHigh' })
    expect(kind(within(goal(0)))).toEqual({ kind: 'noGoal' })
    expect(kind(within(goal(500)))).toEqual({ kind: 'fine' })
  })
  test('on the last day a goal is missed or not', () => {
    const last = within({ ...nov, bills: [], subscriptions: [], installments: [], loans: [] })
    expect(kind({ ...last, profile: { ...last.profile, saving_goal: 4000 * B } }, '2026-11-30')).toEqual({ kind: 'missed', amount: 999 * B })
    expect(kind(last, '2026-11-30')).toEqual({ kind: 'fine' })
  })
  test('without income that comes first, before any goal', () => {
    const noIncome = { ...within(nov), paydays: [], transactions: nov.transactions.filter((t) => t.kind !== 'income'), accounts: nov.accounts.map((a, i) => (i ? a : { ...a, opening_balance: 30_000 * B })) }
    expect(kind(noIncome)).toEqual({ kind: 'noIncome' })
  })
  test('somebody new starts with an entry', () => {
    expect(kind({ ...nov, transactions: [] })).toEqual({ kind: 'start' })
  })
  test('a want that only went over by its planned payments is not something to leave', () => {
    const planned = { ...nov, transactions: nov.transactions.map((t) => (t.category_id === CATEGORY.Shopping ? { ...t, due_on: t.happened_on } : t)) }
    expect(kind(planned).kind).not.toBe('over')
  })
})

describe('OVW-48 what is behind the first thing to do', () => {
  const behind = (ledger: Ledger, name: string | null = null, today = TODAY) => behindAdvice(ledger, outlook(ledger, today), nov.categories.find((c) => c.name === name) ?? null)
  test('the entry that took a category over its limit, and what leaving it alone brings', () => {
    // 115 on 8 Nov, then 575 on 18 Nov, with a limit of 500
    const { entry, more, isEnough } = behind(nov, 'Shopping')
    expect(entry).toMatchObject({ name: 'Shoes', amount: 575 * B, happened_on: '2026-11-18' })
    // wants go on at 1,979 / 22 a day for 8 days, 35 of it is booked, and Shopping is 690 of the 1,700 that were chosen
    expect(more / B).toBeCloseTo(((1979 / 22) * 8 - 35) * (690 / 1700), 1)
    expect(isEnough).toBe(true)
  })
  test('what comes after the limit was passed is not what took it over', () => {
    expect(behind(with_(on('2026-11-20', 900, 'Shopping')), 'Shopping').entry).toMatchObject({ name: 'Shoes' })
  })
  test('without one category it is the largest want, and all wants', () => {
    const { entry, more } = behind(nov)
    expect(entry).toMatchObject({ name: 'Shoes' })
    expect(more / B).toBeCloseTo((1979 / 22) * 8 - 35, 1)
  })
  test('it only says that the goal is reached when it is', () => {
    expect(behind(goal(1500), 'Shopping').isEnough).toBe(false)
    expect(behind(goal(0), 'Shopping').isEnough).toBe(false)
    expect(behind(goal(500), 'Shopping').isEnough).toBe(false)
  })
  test('on the last day there is nothing left to save, and without wants no entry', () => {
    expect(behind(nov, 'Shopping', '2026-11-30').more).toBe(0)
    expect(behind({ ...nov, transactions: nov.transactions.filter((t) => t.kind === 'income') }).entry).toBeUndefined()
  })
})
