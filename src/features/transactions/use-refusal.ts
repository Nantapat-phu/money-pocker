import type { CommandInput, CommandName } from '@/domain/commands'
import { plan } from '@/domain/commands'
import { RuleError } from '@/domain/errors'
import { useSite } from '../site/site-provider'

/** Why a form cannot be saved as it is now, or null. */
export function useRefusal<N extends CommandName>(name: N, input: CommandInput<N>): RuleError | null {
  const { ledger, today } = useSite()
  try {
    plan(name, ledger, input, today)
    return null
  } catch (error) {
    if (error instanceof RuleError) return error
    throw error
  }
}
