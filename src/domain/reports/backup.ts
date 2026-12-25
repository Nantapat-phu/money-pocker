import { addDays, monthOf } from '../dates'
import { periodOf } from '../periods'
import type { Day, Ledger } from '../types'

/** After a day on which no mail could go out, it is tried again for this long. */
const DAYS_TO_TRY = 7

/** The first day of the month that a backup is due for, or null. Every 3 months is January, April, July and October. */
export function backupDue({ profile, transactions, notifications }: Ledger, today: Day): Day | null {
  const { start, month } = periodOf(today, profile.month_start_day)
  const isTime = profile.backup_every > 0 && (monthOf(month) - 1) % profile.backup_every === 0 && today < addDays(start, DAYS_TO_TRY)
  const wasSent = notifications.some((n) => n.topic === 'backup' && n.period_on === month && n.emailed_at)
  return isTime && !wasSent && transactions.length ? month : null
}
