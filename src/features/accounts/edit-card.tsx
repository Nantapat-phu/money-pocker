'use client'

import { useState } from 'react'
import type { Card } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CardForm } from './card-form'

/** Changes a card, or takes it away after asking once more. */
export function EditCard({ card, onClose }: { card: Card; onClose: () => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const [isRemoving, setRemoving] = useState(false)
  // the form keeps the card as it was when it was opened
  const [opened] = useState(card)
  const { name, account_id } = opened
  const account = ledger.accounts.find((a) => a.id === account_id)

  return (
    <Dialog title={isRemoving ? t('Remove {name}?', { name }) : t('Edit card')} onClose={onClose}>
      {(close) =>
        isRemoving ? (
          <>
            <p className="sub">{t('Only the card goes away. {account} keeps its money and all its entries.', { account: account ? tName(account.name) : '' })}</p>
            <FormError>{problem()}</FormError>
            <div className="form-end">
              <button type="button" className="button" onClick={() => setRemoving(false)} autoFocus>{t('Cancel')}</button>
              <button type="button" className="button is-danger" disabled={isSaving} onClick={async () => (await save('removeCard', { id: opened.id })) && close()}>{t('Remove card')}</button>
            </div>
          </>
        ) : (
          <CardForm card={opened} onDone={close}>
            <button type="button" className="button warns" onClick={() => setRemoving(true)}>{t('Remove card')}</button>
          </CardForm>
        )
      }
    </Dialog>
  )
}
