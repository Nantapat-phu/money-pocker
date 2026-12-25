import type { Outlook } from '@/domain/insights/forecast'
import type { Period } from '@/domain/periods'
import type { Transaction } from '@/domain/types'

/** The month the page is about, and the forecast of the month in progress. */
export type ShownMonth = { now: Outlook; period: Period; entries: Transaction[]; isNow: boolean }
