'use client'

import { useState } from 'react'
import { activeAccounts, haveAndOwe, mainAccount } from '@/domain/accounts'
import { baht } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { useSite } from '../site/site-provider'
import { AccountList } from './account-list'
import { AccountPanel } from './account-panel'
import { CardForm } from './card-form'
import { LatestEntries } from './latest-entries'
import { MyCards } from './my-cards'
import './accounts-page.css'

export function AccountsPage() {
  const t = useT()
  const { ledger } = useSite()
  const [chosen, setChosen] = useState<number | null>(null)
  const [isAddingCard, setAddingCard] = useState(false)
  const accounts = activeAccounts(ledger.accounts)
  // the chosen one can be gone, removed here or on another device
  const account = accounts.find((a) => a.id === chosen) ?? mainAccount(accounts)!
  const { have, owe } = haveAndOwe(ledger)

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{owe ? t('You have {have} and owe {owe}', { have: baht(have), owe: baht(owe) }) : t('You have {have}', { have: baht(have) })}</h1>
          <p>{t('That leaves {total} across your accounts and cards.', { total: baht(have - owe) })}</p>
        </div>
      </header>
      <div className="cards accounts-page arrive">
        <div className="stack" style={{ '--span': 4 }}>
          <MyCards onChoose={setChosen} onAdd={() => setAddingCard(true)} />
          <AccountList chosen={account.id} onChoose={setChosen} />
        </div>
        <div className="stack" style={{ '--span': 8 }}>
          {isAddingCard && (
            <section className="card add-card">
              <h2>{t('Add a card')}</h2>
              <CardForm onDone={() => setAddingCard(false)} onAdded={setChosen} />
            </section>
          )}
          <AccountPanel key={account.id} account={account} />
          <LatestEntries account={account} />
        </div>
      </div>
    </>
  )
}
