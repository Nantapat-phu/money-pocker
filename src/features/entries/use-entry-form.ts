'use client'

import { useMemo, useState } from 'react'
import { activeAccounts, mainAccount } from '@/domain/accounts'
import type { EntryKind } from '@/domain/entries'
import { guessCategory } from '@/domain/guess-category'
import { bahtTyped } from '@/domain/money'
import type { Day, Transaction } from '@/domain/types'
import { useSite } from '../site/site-provider'
import { useNameModel } from './use-name-model'

export type EntryForm = { kind: EntryKind; amount: string; name: string; categoryId: number | null; accountId: number; toAccountId: number | null; day: Day; note: string }
type State = {
  /** Only what was filled in. The rest is what a new form starts with. */
  form: Partial<EntryForm>
  /** What the user chose is never changed for them. Until then the category follows the name. */
  hasChosen: boolean
  /** The entry that is being changed. */
  opened: Transaction | null
  isDone: boolean
  /** What pressing No spending today said. It goes when the form is used again. */
  dayNote: string | null
}
const NEW: State = { form: {}, hasChosen: false, opened: null, isDone: false, dayNote: null }

/** The Add transaction form: what is in it, which entry it changes, and whether it was just saved. */
export function useEntryForm() {
  const { ledger, today } = useSite()
  const model = useNameModel()
  const [state, setState] = useState<State>(NEW)

  const { kind = 'expense', name = '' } = state.form
  const guess = useMemo(() => (state.hasChosen || kind === 'transfer' ? null : guessCategory(ledger, name, kind, model)), [state.hasChosen, ledger, name, kind, model])
  const main = mainAccount(ledger.accounts)!.id
  const form: EntryForm = {
    kind, name, amount: '', note: '', accountId: main,
    toAccountId: activeAccounts(ledger.accounts).find((a) => a.id !== main)?.id ?? null,
    day: today, // follows the calendar until one is chosen, also in a tab that is open past midnight
    ...state.form,
    categoryId: (state.hasChosen ? state.form.categoryId : guess?.categoryId) ?? null,
  } // prettier-ignore

  const change = (changed: Partial<EntryForm>) => setState({ ...state, isDone: false, dayNote: null, form: { ...state.form, ...changed } })
  return {
    ...state,
    form,
    guessedFrom: guess && (guess.isOwn ? ('past' as const) : ('words' as const)),
    change,
    pickCategory: (categoryId: number) => setState({ ...state, isDone: false, dayNote: null, hasChosen: true, form: { ...state.form, categoryId } }),
    /** Another kind has other categories, so the one that was chosen goes. */
    setKind: (kind: EntryKind) => setState({ ...state, isDone: false, dayNote: null, hasChosen: state.opened !== null, form: { ...state.form, kind, categoryId: null } }),
    /** Fills the form in without saving anything. */
    fill: (filled: Partial<EntryForm>) => setState({ ...NEW, form: filled, hasChosen: true }),
    open: (entry: Transaction) =>
      setState({
        ...NEW,
        form: {
          kind: entry.kind as EntryKind, amount: bahtTyped(entry.amount), name: entry.name, categoryId: entry.category_id, accountId: entry.account_id,
          ...(entry.to_account_id !== null && { toAccountId: entry.to_account_id }), day: entry.happened_on, note: entry.note ?? '',
        },
        hasChosen: true, opened: entry,
      }), // prettier-ignore
    clear: () => setState(NEW),
    /** Not when something else was opened while it was being saved. */
    finish: () => setState((now) => (now === state ? { ...now, opened: null, isDone: true, dayNote: null } : now)),
    markDay: (dayNote: string) => setState({ ...state, isDone: false, dayNote }),
  }
}
export type EntryFormState = ReturnType<typeof useEntryForm>
