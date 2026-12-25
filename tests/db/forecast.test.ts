import { afterAll, expect, test } from 'vitest'
import { outlook } from '@/domain/insights/forecast'
import { forecastRound } from '@/features/forecast/round'
import type { Call } from '@/lib/call'
import { forecastStore } from '@/lib/forecast-store'
import { at } from '../support/mail'
import { as, asAdmin, asService, closePool, idsOf, ledgerOf, newUser, run } from './client'

afterAll(closePool)

const FUNCTIONS: Record<string, string> = {
  forecast_waiting: 'select coalesce(jsonb_agg(w), $$[]$$) r from public.forecast_waiting(today => $1) w',
  ledger_of: 'select public.ledger_of(owner => $1) r',
  save_forecast: 'select public.save_forecast(owner => $1, forecast => $2) r',
}
const call: Call = async (name, input) => (await asService<{ r: unknown }>(FUNCTIONS[name]!, Object.values(input)))[0]!.r
const store = forecastStore(call)
const TODAY = '2026-11-22'

async function userSince(day: string) {
  const user = await newUser()
  const id = await idsOf(user)
  await run(user, 'addEntry', { kind: 'expense', amount: '120.50', name: 'Shoes', categoryId: id.Shopping!, accountId: id.Cash!, day, note: '' }, day)
  return { user, id }
}
/** A round that only looks after these. */
const round = (users: string[], answer: number | null) =>
  forecastRound({ store: { ...store, waiting: async (day) => (await store.waiting(day)).filter((user) => users.includes(user)) }, ask: async () => answer, now: at(TODAY, '00:10'), hasTime: () => true })

test('FCT-20 a forecast is made once a day, and only with 60 days of entries', async () => {
  const [old, young] = [await userSince('2026-09-23'), await userSince('2026-09-24')]
  const users = [old.user, young.user]
  expect(await round(users, 66_150)).toEqual({ done: 1, failed: 0 })
  expect(await round(users, 1)).toEqual({ done: 0, failed: 0 })
  const ledger = await ledgerOf(old.user)
  expect(ledger.forecasts).toEqual([{ made_on: TODAY, wants_to_come: 66_150, method: 'ml', days_of_data: 61 }])
  expect(outlook(ledger, TODAY)).toMatchObject({ method: 'ml', moreWants: 66_150 })
  expect((await ledgerOf(young.user)).forecasts).toEqual([])
})
test('FCT-20 two answers at the same time leave one', async () => {
  const { user } = await userSince('2026-09-01')
  await Promise.all([round([user], 100), round([user], 100)])
  expect((await ledgerOf(user)).forecasts).toHaveLength(1)
})
test('FCT-18 a forecast of other wants or of another month is thrown away', async () => {
  const [{ user, id }, other] = [await userSince('2026-09-01'), await userSince('2026-09-01')]
  const forecasts = async (owner = user) => (await ledgerOf(owner)).forecasts.length
  await round([user, other.user], 100)
  const category = async (name: string) => (await ledgerOf(user)).categories.find((c) => c.id === id[name])!
  await run(user, 'chooseLanguage', { language: 'th' })
  expect(await forecasts()).toBe(1)
  const drinks = await category('Drinks')
  await run(user, 'editCategory', { opened: drinks, name: drinks.name, emoji: drinks.emoji, description: '', kind: 'need', limit: '', openedLimit: null })
  expect(await forecasts()).toBe(0)
  await round([user], 100)
  await run(user, 'chooseMonthStart', { day: 25 })
  expect([await forecasts(), await forecasts(other.user)]).toEqual([0, 1])
  // the entries go to a need, so the wants are other ones
  await round([user], 100)
  expect(await forecasts()).toBe(1)
  await run(user, 'deleteCategory', { id: id.Shopping!, moveTo: id.Food! })
  expect(await forecasts()).toBe(0)
})
test('users cannot make a forecast or ask who is waiting', async () => {
  const { user } = await userSince('2026-09-01')
  await expect(as(user, `select public.forecast_waiting('2026-11-22')`)).rejects.toThrow('permission denied')
  await expect(as(user, `select public.save_forecast($1, '{}')`, [user])).rejects.toThrow('permission denied')
  await expect(as(null, `select public.save_forecast($1, '{}')`, [user])).rejects.toThrow('permission denied')
  expect(await asAdmin('select 1 from public.forecasts where user_id = $1', [user])).toHaveLength(0)
})
