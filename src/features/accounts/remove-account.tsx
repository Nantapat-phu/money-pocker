'use client'

import Link from 'next/link'
import { holdsMoney } from '@/domain/accounts'
import type { Account, Satang } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/dialog'
import { FormError } from '@/ui/field'
import { isReady } from '../site/pages'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

type Props = { account: Account; balance: Satang; onClose: () => void }

/** Asks before an account is hidden. When it cannot be, it says what to do first. */
export function RemoveAccount({ account, balance, onClose }: Props) {
  const { t, tName } = useI18n()
  const { base } = useSite()
  const { save, isSaving, problem } = useSave()
  const name = tName(account.name)
  const amount = { amount: baht(Math.abs(balance)) }
  const [title, text] = account.is_main
    ? [t('{name} is your main account', { name }), t('Your pay arrives here, and your cards and bills are paid from here. Choose another main account first: open it, press the pencil next to its name, then "Use as my main account".')]
    : !balance
      ? [t('Remove {name}?', { name }), t('It leaves your list of accounts. Your totals and old entries stay the same.')]
      : holdsMoney(account)
        ? [t('Empty {name} first', { name }), t('There is still {amount} in it. Transfer it to another account, or adjust the balance to 0.', amount)]
        : [t('Pay {name} first', { name }), t('You still owe {amount} on it. Pay it, or adjust the balance to 0.', amount)]
  const canRemove = !account.is_main && !balance

  return (
    <Dialog title={title} onClose={onClose}>
      {(close) => (
        <>
          <p className="sub">{text}</p>
          {canRemove && <p className="dialog-note">{t('Note: removed accounts are kept in Account history. You can bring this one back from there any time.')}</p>}
          <FormError>{problem()}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close} autoFocus>{canRemove ? t('Cancel') : t('Close')}</button>
            {canRemove && (
              <button type="button" className="button is-danger" disabled={isSaving} onClick={async () => (await save('removeAccount', { id: account.id })) && close()}>
                {t('Remove account')}
              </button>
            )}
            {!account.is_main && balance > 0 && holdsMoney(account) && isReady('add') && (
              <Link className="button is-primary" href={`${base}/add?kind=transfer&from=${account.id}`}>{t('Transfer money')}</Link>
            )}
          </div>
        </>
      )}
    </Dialog>
  )
}
