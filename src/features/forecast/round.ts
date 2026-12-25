import { daysBetween, todayInThailand } from '@/domain/dates'
import type { Day, Forecast, Ledger, Satang } from '@/domain/types'
import { wantsHistory, type WantsHistory } from '@/domain/insights/wants-history'
import { forEveryone } from '@/lib/for-everyone'

export type ForecastStore = {
  /** The users with enough days of entries who have no forecast of this day yet. */
  waiting: (today: Day) => Promise<string[]>
  /** null when the account was deleted in the meantime. */
  ledgerOf: (user: string) => Promise<Ledger | null>
  save: (user: string, forecast: Forecast) => Promise<void>
}
/** The wants from today until the end of the month, or null when the daily average was closer in the past. */
export type AskModel = (history: WantsHistory) => Promise<Satang | null>
type Tools = { store: ForecastStore; ask: AskModel; now: Date; hasTime: () => boolean }

/** Asks the model once a day for each user, just after midnight. Runs a few times, for whoever an earlier round missed. */
export async function forecastRound({ store, ask, now, hasTime }: Tools) {
  const today = todayInThailand(now)
  const people = (await store.waiting(today)).map((id) => ({ id }))
  const historyOf = async (user: string) => {
    const ledger = await store.ledgerOf(user)
    return ledger && wantsHistory(ledger, today)
  }
  return forEveryone('forecast', people, hasTime, async ({ id }) => {
    const history = await historyOf(id)
    if (!history) return 0
    const toCome = await ask(history)
    // changed while the model was busy, so the next round asks again
    if (JSON.stringify(await historyOf(id)) !== JSON.stringify(history)) return 0
    await store.save(id, { made_on: today, wants_to_come: Math.round(toCome ?? 0), method: toCome === null ? 'formula' : 'ml', days_of_data: daysBetween(history.first, today) + 1 })
    return 1
  })
}
