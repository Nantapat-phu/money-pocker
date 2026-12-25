'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { CommandInput, CommandName } from '@/domain/commands'
import type { Transaction } from '@/domain/types'
import { useT } from '@/i18n/provider'
import { FormError } from '@/ui/controls/field'
import { useTyped } from '@/ui/controls/row-opener'
import { useSave } from '../site/use-save'
import { DeleteEntry } from './delete-entry'
import { useRefusal } from './use-refusal'
import './line-form.css'

type Props<N extends CommandName> = {
  entry: Transaction
  title: string
  command: N
  input: CommandInput<N>
  /** What saving does. It makes room for what is wrong. */
  message: string
  deleteLabel: string
  onClose: () => void
  onDeleted: (name: string) => void
  /** The fields. */
  children: ReactNode
  more?: ReactNode
}

/** The form under an entry of the list: some fields, what saving does, and Delete, Cancel and Save. */
export function LineForm<N extends CommandName>({ entry, title, command, input, message, deleteLabel, onClose, onDeleted, children, more }: Props<N>) {
  const t = useT()
  const { save, isSaving, problem } = useSave()
  const refusal = useRefusal(command, input)
  const typed = useTyped(input)
  const box = useRef<HTMLFormElement>(null)
  const [isDeleting, setDeleting] = useState(false)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (refusal || isSaving) return
    if (await save(command, input)) leave()
  }
  const leave = () => {
    // the user can be somewhere else in the list by the time it is saved
    const isHere = box.current?.isConnected
    onClose()
    if (isHere) document.getElementById(`edit-${entry.id}`)?.focus()
  }
  return (
    <form ref={box} className="form line-form" {...typed} onSubmit={submit} noValidate>
      <h3>{title}</h3>
      <div className="line-fields">{children}</div>
      <p className="form-note sub note" aria-live="polite">{refusal ? t(refusal.message, refusal.params) : message} {more}</p>
      <FormError>{problem()}</FormError>
      <div className="form-end">
        <button type="button" className="button warns" disabled={isSaving} onClick={() => setDeleting(true)}>{deleteLabel}</button>
        <button type="button" className="button" onClick={leave}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={refusal !== null || isSaving}>{t('Save entry')}</button>
      </div>
      {isDeleting && <DeleteEntry entry={entry} onClose={() => setDeleting(false)} onDeleted={onDeleted} />}
    </form>
  )
}
