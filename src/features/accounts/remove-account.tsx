'use client'

import Link from 'next/link'
import { holdsMoney, whyNotRemovable } from '@/domain/ledger/accounts'
import type { Account, Satang } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { FormError } from '@/ui/controls/field'
import { isReady } from '../site/pages'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

type Props = { account: Account; balance: Satang; onClose: () => void }

/** Asks before an account is hidden. When it cannot be, it says what to do first. */
export function RemoveAccount({ account, balance, onClose }: Props) {
  const { t, tName } = useI18n()
  const { base, ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const name = tName(account.name)
  const refusal = whyNotRemovable(account, balance)
  const cards = ledger.cards.filter((card) => card.account_id === account.id).map((card) => card.name)
  const [title, text] = account.is_main
    ? [t('{name} is your main account', { name }), t('Your pay arrives here, and your cards and bills are paid from here. Choose another main account first: open it, press the pencil next to its name, then "Use as my main account".')]
    : refusal
      ? [balance > 0 && holdsMoney(account) ? t('Empty {name} first', { name }) : t('Bring {name} to 0 first', { name }), t(refusal.message, refusal.params)]
      : [t('Remove {name}?', { name }), t('It leaves your list of accounts. Your totals and old entries stay the same.')]

  return (
    <Dialog title={title} onClose={onClose}>
      {(close) => (
        <>
          <p className="sub">{text}</p>
          {!refusal && <p className="dialog-note">{t('Note: removed accounts are kept in Account history. You can bring this one back from there any time.')}</p>}
          {!refusal && cards.length > 0 && <p className="form-note note">{t('Its cards are hidden with it, and come back with it: {cards}.', { cards: cards.join(', ') })}</p>}
          <FormError>{problem()}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close} autoFocus>{refusal ? t('Close') : t('Cancel')}</button>
            {!refusal && (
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
