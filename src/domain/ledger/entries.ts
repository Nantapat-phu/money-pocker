import { msg } from '../errors'
import type { Transaction } from '../types'

/** The kinds a user enters by hand. Loans and adjustments are made on their own pages. */
export const ENTRY_KINDS = ['expense', 'income', 'transfer'] as const
export type EntryKind = (typeof ENTRY_KINDS)[number]
export const isPlainEntry = (entry: Transaction): entry is Transaction & { kind: EntryKind } => (ENTRY_KINDS as readonly string[]).includes(entry.kind)

export const NAME_LENGTH = 120
export const NOTE_LENGTH = 500
export const MOST_LOG_AGAIN = 5
export const TRANSFER = msg('Transfer')
export const IN_FUTURE = msg('This date is in the future. Choose today or a day before.')
