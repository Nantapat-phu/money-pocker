import { ledgerToSatang } from './money-columns'
import type { Ledger } from '@/domain/types'

/** Runs one function of the database with the rights of the server. */
export type Call = (name: string, input: Record<string, unknown>) => Promise<unknown>

/** All of one user, or null when the account was deleted in the meantime. */
export const ledgerOf = (call: Call) => async (user: string) => {
  const ledger = (await call('ledger_of', { owner: user })) as Ledger
  return ledger.profile ? ledgerToSatang(ledger) : null
}
