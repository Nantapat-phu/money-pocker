import 'server-only'
import type { Change } from '@/domain/changes'
import { GONE } from '@/domain/commands/find'
import { msg, RuleError } from '@/domain/errors'
import type { Ledger } from '@/domain/types'
import { changeToBaht, ledgerToSatang, rowToSatang } from './money-columns'
import { userClient } from './supabase/server'

export type User = { id: string; email: string }
export type SavedRows = Record<string, unknown>[][]

/** The signed-in user, or null. The token is checked, not only read. */
export async function currentUser(): Promise<User | null> {
  const { data } = await (await userClient()).auth.getClaims()
  return data?.claims ? { id: data.claims.sub, email: String(data.claims.email ?? '') } : null
}

/** Everything of the signed-in user, or null when the account was deleted on another device. */
export async function loadLedger(): Promise<Ledger | null> {
  const { data, error } = await (await userClient()).rpc('load_ledger')
  if (error) throw new Error(`load_ledger: ${error.message}`)
  return data.profile ? ledgerToSatang(data as Ledger) : null
}

const REFUSALS: Record<string, string> = {
  changed_elsewhere: GONE,
  over_repaid: msg('That is more than what is left to pay back.'),
}
const UNIQUE_VIOLATION = '23505'

/** Saves every change, or none of them. */
export async function saveChanges(changes: Change[]): Promise<SavedRows> {
  const { data, error } = await (await userClient()).rpc('apply_changes', { changes: changes.map(changeToBaht) })
  if (!error) return (data as SavedRows).map((rows) => rows?.map(rowToSatang) ?? [])
  if (error.code === UNIQUE_VIOLATION) throw new RuleError(msg('This is saved already.'))
  const refusal = REFUSALS[error.message]
  if (refusal) throw new RuleError(refusal)
  throw new Error(`apply_changes: ${error.message}`)
}
