'use client'

import { change } from '@/domain/ledger/ledger'
import { loanStates } from '@/domain/ledger/loans'
import type { Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { useEntryName } from '../entries/use-entry-name'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

type Props = { entry: Transaction; onClose: () => void; onDeleted: (name: string) => void }

/** Asks before an entry is deleted, and says what else changes. */
export function DeleteEntry({ entry, onClose, onDeleted }: Props) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const name = useEntryName()(entry)
  const account = tName(ledger.accounts.find((a) => a.id === entry.account_id)!.name)
  const repayments = loanStates(ledger).find(({ start }) => start?.id === entry.id)?.repayments.length ?? 0
  const plan = entry.due_on && ledger.subscriptions.find((s) => s.id === entry.subscription_id)
  const amount = bahtOf(entry.amount < 0 ? -entry.amount : entry.amount)

  return (
    <Dialog title={t('Delete {name}?', { name })} onClose={onClose}>
      {(close) => (
        <>
          <p className="sub">
            {entry.kind === 'transfer'
              ? t('The {amount} goes back to {account}, and your totals stay the same.', { amount, account })
              : change(entry) < 0
                ? t('The {amount} goes back to {account}.', { amount, account })
                : t('The {amount} is taken out of {account} again.', { amount, account })}
          </p>
          {repayments > 0 && <p className="dialog-note">{repayments === 1 ? t('One repayment goes with it, because it belongs to this loan.') : t('{count} repayments go with it, because they belong to this loan.', { count: repayments })}</p>}
          {plan && <p className="dialog-note">{t('It pays for {name}, so what friends owe for it goes too.', { name: plan.name })}</p>}
          <FormError>{problem()}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close} autoFocus>{t('Cancel')}</button>
            <button type="button" className="button is-danger" disabled={isSaving} onClick={async () => {
              if (!(await save('deleteEntry', { id: entry.id }))) return
              close()
              onDeleted(name)
            }}>{t('Delete')}</button>
          </div>
        </>
      )}
    </Dialog>
  )
}
