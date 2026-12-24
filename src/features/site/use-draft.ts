'use client'

import { useState } from 'react'
import type { CommandInput, CommandName } from '@/domain/commands'
import type { Ledger } from '@/domain/types'
import { useSave } from './use-save'

/**
 * A form over something that is always there, such as the profile. It keeps only what was changed,
 * so the rest follows what is saved, also from another device, and only the changes are sent.
 */
export function useDraft<T extends object>(saved: T) {
  const [changed, setChanged] = useState<Partial<T>>({})
  const [hasSaved, setSaved] = useState(false)
  const { save, ...state } = useSave()
  return {
    ...state,
    form: { ...saved, ...changed },
    changed,
    setChanged,
    change: (part: Partial<T>) => setChanged({ ...changed, ...part }),
    isSaved: hasSaved && Object.keys(changed).length === 0,
    /** `goBack` shows what is saved again when it fails, for a form of switches. What somebody typed stays. */
    async submit<N extends CommandName>(name: N, { input = changed as CommandInput<N>, goBack = false } = {}): Promise<Ledger | null> {
      // the switches went back when it failed, so there is nothing to save and the reason stays
      if (state.problem() && Object.keys(input).length === 0) return null
      setSaved(false)
      const ledger = await save(name, input, goBack ? () => setChanged({}) : undefined)
      if (!ledger) return null
      // unless something was changed while it was being saved
      setChanged((now) => (now === changed ? {} : now))
      setSaved(true)
      return ledger
    },
  }
}
