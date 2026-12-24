import 'server-only'
import { unauthorized } from 'next/navigation'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import type { Change } from '@/domain/changes'
import { checkBalance, GONE } from '@/domain/commands/find'
import { msg, RuleError } from '@/domain/errors'
import type { Ledger } from '@/domain/types'
import { changeToBaht, ledgerToSatang, rowToSatang } from './money-columns'
import { userClient } from './supabase/server'

export type User = { id: string; email: string }
export type SavedRows = Record<string, unknown>[][]

/** The signed-in user, or null. The token is checked, not only read. */
export async function currentUser(): Promise<User | null> {
  const { data, error } = await (await userClient()).auth.getClaims()
  // no answer is not the same as signed out
  if (isAuthRetryableFetchError(error)) throw error
  return data?.claims ? { id: data.claims.sub, email: String(data.claims.email ?? '') } : null
}

/** The signed-in user, who must be the one this page was opened for. Somebody else can have signed in from another tab. */
export async function ownerOfPage(id: string): Promise<User> {
  const user = await currentUser()
  if (!user || user.id !== id) unauthorized()
  return user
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

/** Saves every change, or none of them. Answers null when this request was saved before. */
export async function saveChanges(changes: Change[], request?: string): Promise<SavedRows | null> {
  const { data, error } = await (await userClient()).rpc('apply_changes', { changes: changes.map(changeToBaht), request })
  if (!error) return (data as SavedRows | null)?.map((rows) => rows?.map(rowToSatang) ?? []) ?? null
  if (error.code === UNIQUE_VIOLATION) throw new RuleError(msg('This is saved already.'))
  const refusal = REFUSALS[error.message]
  if (refusal) throw new RuleError(refusal)
  throw new Error(`apply_changes: ${error.message}`)
}

/** Whether this request was saved before. The balance of no account never matches, so nothing is saved by asking. */
export const isSaved = (request: string): Promise<boolean> =>
  saveChanges([checkBalance(0, 0)], request).then((rows) => rows === null, (error) => {
    if (error instanceof RuleError) return false
    throw error
  })
