'use client'

import { useState, type FormEvent } from 'react'
import { holdsMoney } from '@/domain/ledger/accounts'
import type { Account } from '@/domain/types'
import { useI18n, useNameBox } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { Field, FormError } from '@/ui/controls/field'
import { useSave } from '../site/use-save'

export function EditAccount({ account, onClose }: { account: Account; onClose: () => void }) {
  const { t } = useI18n()
  const { save, isSaving, wrong, problem } = useSave()
  // what is changed is compared with the account as it was when this was opened
  const [opened] = useState(account)
  const name = useNameBox(account.name)
  const [bank, setBank] = useState(account.bank_name ?? '')
  const [last4, setLast4] = useState(account.last4 ?? '')
  const [billDay, setBillDay] = useState(String(account.bill_day ?? ''))
  const isCredit = !holdsMoney(account)

  return (
    <Dialog title={isCredit ? t('Edit card') : t('Edit account')} onClose={onClose}>
      {(close) => (
        <form
          noValidate
          onSubmit={async (event: FormEvent) => {
            event.preventDefault()
            if (await save('editAccount', { opened, name: name.value, bank, last4, billDay })) close()
          }}
        >
          <div className="form-grid">
            <Field label={isCredit ? t('Card name') : t('Account name')} value={name.text} onChange={(e) => name.setText(e.target.value)} maxLength={40} error={wrong('name')} autoFocus />
            {isCredit ? (
              <>
                <Field label={t('Last 4 digits')} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" error={wrong('last4')} />
                <Field label={t('Bill due on day')} value={billDay} onChange={(e) => setBillDay(e.target.value.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" error={wrong('billDay')} />
              </>
            ) : (
              account.kind !== 'cash' && <Field label={t('Bank or app, if you like')} value={bank} onChange={(e) => setBank(e.target.value)} maxLength={40} error={wrong('bank')} />
            )}
          </div>
          <p className="form-note sub note">{t('The new name shows on past entries too.')}</p>
          {!isCredit && !account.is_main && (
            <button type="button" className="link-button" disabled={isSaving} onClick={() => save('makeMain', { id: account.id })}>{t('Use as my main account')}</button>
          )}
          {account.is_main && <p className="form-note note">{t('This is your main account. Your pay arrives here, and your cards and bills are paid from here.')}</p>}
          <FormError>{problem('name', 'bank', 'last4', 'billDay')}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close}>{t('Cancel')}</button>
            <button className="button is-primary" disabled={isSaving}>{t('Save changes')}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
