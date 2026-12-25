'use client'

import { useState, type FormEvent } from 'react'
import { useI18n, useNameBox } from '@/i18n/provider'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { KIND_NAMES } from './words'

const KINDS = ['bank', 'e_wallet', 'cash'] as const

export function AddAccount({ onDone, onAdded }: { onDone: () => void; onAdded: (account: number) => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const name = useNameBox('')
  const [kind, setKind] = useState<(typeof KINDS)[number]>('bank')
  const [bank, setBank] = useState('')
  const [balance, setBalance] = useState('')
  const same = name.value.trim().toLowerCase()
  const removed = ledger.accounts.find((a) => a.removed_at && a.name.toLowerCase() === same)

  const add = async (event: FormEvent) => {
    event.preventDefault()
    const saved = await save('addAccount', { name: name.value, kind, bank, balance })
    if (!saved) return
    onAdded(saved.accounts.at(-1)!.id)
    onDone()
  }
  const bringBack = async () => {
    if (!removed || !(await save('bringBack', { id: removed.id, name: removed.name }))) return
    onAdded(removed.id)
    onDone()
  }
  return (
    <form className="form" onSubmit={add} noValidate>
      <div className="form-grid">
        <Field label={t('Account name')} value={name.text} onChange={(e) => name.setText(e.target.value)} placeholder={t('Savings')} maxLength={40} error={wrong('name')} autoFocus />
        <FieldGroup label={t('Kind')} error={wrong('kind')}>
          {(errorId) => <Picker label={t('Kind')} errorId={errorId} value={kind} onChange={setKind} options={KINDS.map((value) => ({ value, label: t(KIND_NAMES[value]) }))} />}
        </FieldGroup>
        {kind !== 'cash' && <Field label={t('Bank or app, if you like')} value={bank} onChange={(e) => setBank(e.target.value)} placeholder={kind === 'bank' ? 'KBank' : 'TrueMoney'} maxLength={40} error={wrong('bank')} />}
        <Field label={t('Money in it now, baht')} value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="0" inputMode="decimal" error={wrong('balance')} />
      </div>
      {removed ? (
        <p className="form-note note" role="status">
          {t('You removed an account with this name.')}{' '}
          <button type="button" className="link-button" onClick={bringBack} disabled={isSaving}>{t('Bring back {name}', { name: tName(removed.name) })}</button>
        </p>
      ) : (
        <p className="form-note sub note">{t('This is what is in it today. It is not counted as income.')}</p>
      )}
      <FormError>{problem('name', 'kind', 'bank', 'balance')}</FormError>
      <div className="form-end">
        <button type="button" className="button" onClick={onDone}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={isSaving}>{t('Save account')}</button>
      </div>
    </form>
  )
}
