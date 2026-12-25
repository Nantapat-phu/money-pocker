import { alertsOf, keyOf, partOfKey, type AlertKey } from '../reports/alerts'
import type { Change } from '../changes'
import type { Day, Ledger } from '../types'
import { insert } from './find'
import { read } from './read'

const MOST = 500
const keysIn = (input: { alerts: AlertKey[] }) => new Set(read(input).list('alerts', MOST, (alert) => keyOf(alert as AlertKey)))
const setDismissed = (id: number, dismissed_at: Day | null): Change => ({ op: 'update', table: 'notifications', match: { id }, set: { dismissed_at } })

/** Takes alerts out of the bell for good. The same thing can be told again next month. */
export function dismissAlerts(ledger: Ledger, input: { alerts: AlertKey[] }, today: Day): Change[] {
  const keys = keysIn(input)
  const rows = new Map(ledger.notifications.map((n) => [keyOf(n as AlertKey), n]))
  const chosen = alertsOf(ledger, today).filter((alert) => keys.has(keyOf(alert)))
  const added = chosen.filter((alert) => !rows.has(keyOf(alert)))
  return [
    ...chosen.flatMap((alert) => rows.get(keyOf(alert)) ?? []).filter((row) => !row.dismissed_at).map((row) => setDismissed(row.id, today)),
    ...(added.length ? [insert('notifications', ...added.map((alert) => ({ ...partOfKey(alert), dismissed_at: today })))] : []),
  ] // prettier-ignore
}
/** Brings back what was just cleared. */
export function restoreAlerts(ledger: Ledger, input: { alerts: AlertKey[] }): Change[] {
  const keys = keysIn(input)
  return ledger.notifications.filter((n) => n.dismissed_at && keys.has(keyOf(n as AlertKey))).map((n) => setDismissed(n.id, null))
}
