'use client'

import { useState } from 'react'
import type { CommandInput, CommandName } from '@/domain/commands'
import { msg, RuleError } from '@/domain/errors'
import type { Ledger } from '@/domain/types'
import { useT } from '@/i18n/provider'
import { useSite } from './site-provider'

/** Saves one form: whether it is busy, and what was wrong, by field. */
export function useSave() {
  const t = useT()
  const { run } = useSite()
  const [isSaving, setSaving] = useState(false)
  const [refusal, setRefusal] = useState<RuleError | null>(null)
  const text = refusal ? t(refusal.message, refusal.params) : undefined

  /** The new ledger, or null when it was refused. `goBack` runs when that was not about a field, so a switch can show what is saved again. */
  async function save<N extends CommandName>(name: N, input: CommandInput<N>, goBack?: () => void): Promise<Ledger | null> {
    setSaving(true)
    setRefusal(null)
    try {
      return await run(name, input)
    } catch (error) {
      const refused = error instanceof RuleError ? error : new RuleError(msg('Something went wrong. Please try again.'))
      setRefusal(refused)
      if (!refused.field) goBack?.()
      return null
    } finally {
      setSaving(false)
    }
  }
  return {
    save,
    isSaving,
    clear: () => setRefusal(null),
    /** What is wrong with a field. */
    wrong: (field: string) => (refusal?.field === field ? text : undefined),
    /** What is wrong with the form as a whole, or with a field that is not one of these. */
    problem: (...fields: string[]) => (refusal && !fields.includes(refusal.field ?? '') ? text : undefined),
  }
}
