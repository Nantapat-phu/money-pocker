'use client'

import { useState } from 'react'
import { activeAccounts } from '@/domain/ledger/accounts'
import { accountBalances } from '@/domain/ledger/ledger'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { HowTitle } from '@/ui/controls/how'
import { Icon } from '@/ui/icon'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { useSite } from '../site/site-provider'
import { AccountHistory } from './account-history'
import { AddAccount } from './add-account'
import { KIND_NAMES } from './words'

export function AccountList({ chosen, onChoose }: { chosen: number; onChoose: (account: number) => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const [isAdding, setAdding] = useState(false)
  const [isHistoryOpen, setHistoryOpen] = useState(false)
  const balances = accountBalances(ledger)
  const accounts = activeAccounts(ledger.accounts)
  const removed = ledger.accounts.length - accounts.length

  return (
    <section className="card">
      <div className="row">
        <HowTitle title={t('Accounts')}><p>{t('What an account started with, plus what came in, minus what went out.')}</p></HowTitle>
        <button type="button" className="button" aria-expanded={isAdding} onClick={() => setAdding(!isAdding)}><Icon name="plus" />{t('Add account')}</button>
      </div>
      {isAdding && <AddAccount onDone={() => setAdding(false)} onAdded={onChoose} />}
      <ul className="account-list">
        {accounts.map(({ id, name, kind, is_main }) => (
          <li key={id}>
            <button type="button" className="row" aria-pressed={id === chosen} onClick={() => onChoose(id)}>
              <span>
                <b>{tName(name)}</b>
                <small className="sub">{is_main ? t('{kind}, main', { kind: t(KIND_NAMES[kind]) }) : t(KIND_NAMES[kind])}</small>
              </span>
              <span className="amount"><RollingNumber value={balances.get(id)!} format={baht} /></span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="button" aria-haspopup="dialog" onClick={() => setHistoryOpen(true)}>
        {removed ? t('Account history ({count})', { count: removed }) : t('Account history')}
      </button>
      {isHistoryOpen && <AccountHistory onClose={() => setHistoryOpen(false)} />}
    </section>
  )
}
