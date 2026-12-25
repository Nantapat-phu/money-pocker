'use client'

import { useState, type FormEvent } from 'react'
import { holdsMoney } from '@/domain/ledger/accounts'
import { plan } from '@/domain/commands'
import { RuleError } from '@/domain/errors'
import type { Account, Satang, Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Field, FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

type Props = { account: Account; balance: Satang; /** The file it is about, right after an import. */ batchId?: number; onDone: () => void }

/** Puts the site right when it and the real account do not agree. Says beforehand what will be recorded. */
export function AdjustBalance({ account, balance, batchId, onDone }: Props) {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const [typed, setTyped] = useState('')
  const isCredit = !holdsMoney(account)
  const input = { id: account.id, balance: typed, ...(batchId !== undefined && { batchId }) }

  const { difference, refusal } = (() => {
    try {
      const entry = typed ? plan('adjustBalance', ledger, input, today).find((change) => change.op === 'insert') : undefined
      return { difference: entry ? (entry.rows[0] as Transaction).amount : 0 }
    } catch (error) {
      return { difference: 0, refusal: error as RuleError }
    }
  })()
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (difference && (await save('adjustBalance', input))) onDone()
  }
  return (
    <form className="form" onSubmit={submit} noValidate>
      <Field label={isCredit ? t('What you really owe on it now, baht') : t('What is really in it now, baht')} value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="decimal" autoFocus />
      <p className="form-note sub note" aria-live="polite">
        {refusal
          ? t(refusal.message, refusal.params)
          : difference
            ? t('This adds one entry of {amount}. It is not counted as income or spending.', { amount: `${difference > 0 ? '+' : ''}${bahtOf(difference)}` })
            : t('The site says {amount}. Use this when an entry was forgotten.', { amount: bahtOf(isCredit ? -balance : balance) })}
      </p>
      <FormError>{problem()}</FormError>
      <div className="form-end">
        <button type="button" className="button" onClick={onDone}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={!difference || isSaving}>{t('Save balance')}</button>
      </div>
    </form>
  )
}
