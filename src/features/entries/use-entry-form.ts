'use client'

import { useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { activeAccounts, mainAccount } from '@/domain/ledger/accounts'
import { isPlainEntry, type EntryKind } from '@/domain/ledger/entries'
import { guessCategory } from '@/domain/reading/guess-category'
import { bahtTyped } from '@/domain/money'
import type { Day, Ledger, Transaction } from '@/domain/types'
import { useSite } from '../site/site-provider'
import { useNameModel } from './use-name-model'

export type EntryForm = { kind: EntryKind; amount: string; name: string; categoryId: number | null; accountId: number; toAccountId: number | null; day: Day; note: string }
type State = {
  /** Only what was filled in. The rest is what a new form starts with. */
  form: Partial<EntryForm>
  /** What the user chose is never changed for them. Until then the category follows the name. */
  hasChosen: boolean
  /** The entry that is being changed, or was changed just now. */
  opened: Transaction | null
  isDone: boolean
  /** Something was filled in by hand since it was opened or saved. */
  isTyped: boolean
  /** What pressing No spending today said. It goes when the form is used again. */
  dayNote: string | null
}
const NEW: State = { form: {}, hasChosen: false, opened: null, isDone: false, isTyped: false, dayNote: null }

const opening = (entry: Transaction): State => ({
  ...NEW,
  form: {
    kind: entry.kind as EntryKind, amount: bahtTyped(entry.amount), name: entry.name, categoryId: entry.category_id, accountId: entry.account_id,
    ...(entry.to_account_id !== null && { toAccountId: entry.to_account_id }), day: entry.happened_on, note: entry.note ?? '',
  },
  hasChosen: true, opened: entry,
}) // prettier-ignore

/** What a link to the form asks for: an entry to change, or a transfer from an account. */
function linked(params: URLSearchParams, { accounts, transactions }: Ledger): State {
  const entry = transactions.find((e) => e.id === Number(params.get('edit')))
  if (entry && isPlainEntry(entry)) return opening(entry)
  const from = activeAccounts(accounts).find((a) => a.id === Number(params.get('from')))
  return { ...NEW, form: { ...(params.get('kind') === 'transfer' && { kind: 'transfer' }), ...(from && { accountId: from.id }) } }
}

/** The Add transaction form: what is in it, which entry it changes, and whether it was just saved. */
export function useEntryForm() {
  const { ledger, today } = useSite()
  const model = useNameModel()
  const params = useSearchParams()
  const [state, setState] = useState<State>(() => linked(params, ledger))

  const { kind = 'expense', name = '' } = state.form
  const guess = useMemo(() => (state.hasChosen || kind === 'transfer' ? null : guessCategory(ledger, name, kind, model)), [state.hasChosen, ledger, name, kind, model])
  const accountId = state.form.accountId ?? mainAccount(ledger.accounts)!.id
  const form: EntryForm = {
    kind, name, accountId, amount: '', note: '',
    toAccountId: activeAccounts(ledger.accounts).find((a) => a.id !== accountId)?.id ?? null,
    day: today, // follows the calendar until one is chosen, also in a tab that is open past midnight
    ...state.form,
    categoryId: (state.hasChosen ? state.form.categoryId : guess?.categoryId) ?? null,
  } // prettier-ignore

  /** Going on after a change was saved changes the same entry again. */
  const opened = state.isDone && state.opened ? (ledger.transactions.find((e) => e.id === state.opened!.id) ?? null) : state.opened
  const set = (changed: Partial<State>) => setState({ ...state, opened, isDone: false, dayNote: null, ...changed })
  return {
    form,
    opened: state.isDone ? null : opened,
    isDone: state.isDone,
    isTyped: state.isTyped,
    dayNote: state.dayNote,
    guessedFrom: guess && (guess.isOwn ? ('past' as const) : ('words' as const)),
    change: (changed: Partial<EntryForm>) => set({ isTyped: true, form: { ...state.form, ...changed } }),
    pickCategory: (categoryId: number) => set({ hasChosen: true, form: { ...state.form, categoryId } }),
    /** Another kind has other categories, so the one that was chosen goes. */
    setKind: (kind: EntryKind) => set({ hasChosen: opened !== null, form: { ...state.form, kind, categoryId: null } }),
    /** Fills the form in without saving anything. */
    fill: (filled: Partial<EntryForm>) => setState({ ...NEW, form: filled, hasChosen: filled.categoryId !== undefined }),
    open: (entry: Transaction) => setState(opening(entry)),
    clear: () => setState(NEW),
    // these three come after something was saved, and the form may be about something else by then
    close: (id: number) => setState((now) => (now.opened?.id === id ? NEW : now)),
    finish: () => setState((now) => (now === state ? { ...now, isDone: true, isTyped: false, dayNote: null } : now)),
    markDay: (dayNote: string) => setState((now) => ({ ...now, dayNote })),
  }
}
export type EntryFormState = ReturnType<typeof useEntryForm>
