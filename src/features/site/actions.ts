'use server'

import { unauthorized } from 'next/navigation'
import type { Change } from '@/domain/changes'
import { isCommand, plan } from '@/domain/commands'
import { msg, RuleError, type Params } from '@/domain/errors'
import type { Ledger } from '@/domain/types'
import { serverToday } from '@/lib/today'
import { currentUser, loadLedger, saveChanges, type SavedRows } from '@/lib/user-ledger'

export type Refusal = { message: string; params: Params; field?: string }
type Outcome = { ok: true; changes: Change[]; rows: SavedRows } | { ok: false; refusal: Refusal }

/** Works a command out on what the database holds now, and saves it. */
export async function runCommand(name: string, input: object): Promise<Outcome> {
  if (!(await currentUser())) unauthorized()
  try {
    if (!isCommand(name)) throw new RuleError(msg('Something went wrong. Please try again.'))
    const ledger = await loadLedger()
    if (!ledger) unauthorized()
    const changes = plan(name, ledger, Object(input), serverToday())
    return { ok: true, changes, rows: changes.length ? await saveChanges(changes) : [] }
  } catch (error) {
    if (error instanceof RuleError) return { ok: false, refusal: { message: error.message, params: error.params, field: error.field } }
    throw error
  }
}

export async function reloadLedger(): Promise<Ledger> {
  if (!(await currentUser())) unauthorized()
  return (await loadLedger()) ?? unauthorized()
}
