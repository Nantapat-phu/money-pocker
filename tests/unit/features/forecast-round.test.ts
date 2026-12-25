import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { outlook } from '@/domain/insights/forecast'
import type { Forecast, Ledger } from '@/domain/types'
import { forecastRound, type ForecastStore } from '@/features/forecast/round'
import { askModel } from '@/lib/ml'
import { at } from '../../support/mail'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const old: Ledger = { ...nov, transactions: [entry({ happened_on: '2026-07-01', amount: 10 * B, category_id: CATEGORY.Shopping }), ...nov.transactions] }
const night = at(TODAY, '00:10')

function kept(ledgers: Record<string, Ledger>) {
  const saved: Record<string, Forecast> = {}
  const store: ForecastStore = {
    waiting: async () => Object.keys(ledgers).filter((name) => !saved[name]),
    ledgerOf: async (name) => ledgers[name] ?? null,
    save: async (name, forecast) => void (saved[name] = forecast),
  }
  return { saved, tools: { store, now: night, hasTime: () => true } }
}

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('the round writes down one answer for each user, also when the average is better', async () => {
  const { saved, tools } = kept({ ml: old, plain: old, young: nov, gone: null as never })
  const answers = [661.4 * B, null]
  expect(await forecastRound({ ...tools, ask: async () => answers.shift()! })).toEqual({ done: 2, failed: 0 })
  expect(saved).toEqual({
    ml: { made_on: TODAY, wants_to_come: 66_140, method: 'ml', days_of_data: 145 },
    plain: { made_on: TODAY, wants_to_come: 0, method: 'formula', days_of_data: 145 },
  })
})
test('FCT-15 when the model fails, the formula answers and the next round tries again', async () => {
  const { saved, tools } = kept({ one: old, two: old })
  let calls = 0
  const ask = async () => (++calls === 1 ? Promise.reject(new Error('down')) : 100)
  expect(await forecastRound({ ...tools, ask })).toEqual({ done: 1, failed: 1 })
  expect(Object.keys(saved)).toEqual(['two'])
  expect(outlook({ ...old, forecasts: [] }, TODAY).method).toBe('formula')
  expect(await forecastRound({ ...tools, ask })).toEqual({ done: 1, failed: 0 })
})
test('FCT-20 an answer about something that changed in the meantime is not kept', async () => {
  const ledgers = { one: old }
  const { saved, tools } = kept(ledgers)
  const ask = async () => {
    ledgers.one = { ...old, profile: { ...old.profile, month_start_day: 25 } }
    return 100
  }
  expect(await forecastRound({ ...tools, ask })).toEqual({ done: 0, failed: 0 })
  expect(saved).toEqual({})
  expect(await forecastRound({ ...tools, ask })).toEqual({ done: 1, failed: 0 })
})
test('FCT-15 the service answers with an error, then not at all', async () => {
  const model = askModel({ site: 'https://money-pocker.example', secret: 'key', patience: 20 })
  const history = { first: TODAY, totals: [], months: [], paydays: [] }
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response('no', { status: 500 }))
  vi.stubGlobal('fetch', fetch)
  await expect(model(history)).rejects.toThrow('500')
  fetch.mockImplementation((_, init) => new Promise((_, refuse) => init!.signal!.addEventListener('abort', () => refuse(init!.signal!.reason))))
  await expect(model(history)).rejects.toThrow(/time/i)
  fetch.mockImplementation(async () => Response.json({ to_come: 12.5 }))
  expect(await model(history)).toBe(12.5)
  fetch.mockImplementation(async () => Response.json({ to_come: 'x' }))
  await expect(model(history)).rejects.toThrow('answer')
})
test('the secret of the database is not sent to the model', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({ to_come: null }))
  vi.stubGlobal('fetch', fetch)
  await askModel({ site: 'https://money-pocker.example', secret: 'very-secret' })({ first: TODAY, totals: [1], months: [], paydays: [] })
  const [address, init] = fetch.mock.calls[0]!
  expect(address).toBe('https://money-pocker.example/api/forecast')
  // the same words are in api/forecast.py
  expect(new Headers(init!.headers).get('authorization')).toBe('Bearer 13808c5531d1e361625e61d9310dcd4eb349f87777f34d83df13b0d8d3f84bbf')
  expect(JSON.stringify(init)).not.toContain('very-secret')
})
