'use server'

import { unauthorized } from 'next/navigation'
import type { Change } from '@/domain/changes'
import { isCommand, plan } from '@/domain/commands'
import { msg, RuleError, type Params } from '@/domain/errors'
import type { Ledger } from '@/domain/types'
import { serverToday } from '@/lib/today'
import { isSaved, loadLedger, ownerOfPage, saveChanges, type SavedRows } from '@/lib/user-ledger'

export type Refusal = { message: string; params: Params; field?: string }
type Outcome = { ok: true; changes: Change[]; rows: SavedRows } | { ok: false; refusal: Refusal }

/**
 * Works a command out on what the database holds now, and saves it. `owner` is who the page was opened for.
 * The same `request` is saved once: a second time answers with no changes.
 */
export async function runCommand(owner: string, name: string, input: object, request: string): Promise<Outcome> {
  await ownerOfPage(owner)
  try {
    if (!isCommand(name)) throw new RuleError(msg('Something went wrong. Please try again.'))
    const ledger = await loadLedger()
    if (!ledger) unauthorized()
    const changes = plan(name, ledger, Object(input), serverToday())
    const rows = changes.length ? await saveChanges(changes, request) : []
    return rows ? { ok: true, changes, rows } : { ok: true, changes: [], rows: [] }
  } catch (error) {
    // a try whose answer was lost can be the reason for this refusal
    if (error instanceof RuleError && (await isSaved(request))) return { ok: true, changes: [], rows: [] }
    if (error instanceof RuleError) return { ok: false, refusal: { message: error.message, params: error.params, field: error.field } }
    throw error
  }
}

export async function reloadLedger(owner: string): Promise<Ledger> {
  await ownerOfPage(owner)
  return (await loadLedger()) ?? unauthorized()
}
