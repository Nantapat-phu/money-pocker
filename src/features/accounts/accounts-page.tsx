'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { activeAccounts, haveAndOwe, mainAccount } from '@/domain/ledger/accounts'
import { baht } from '@/i18n/format'
import { useT } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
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
  // in the address, so the same account is open after going back from a transfer
  const chosen = Number(useSearchParams().get('account'))
  const page = usePathname()
  const setChosen = (id: number) => {
    // a slow save can end when the visitor is already on another page
    if (window.location.pathname === page) window.history.replaceState(null, '', `?account=${id}`)
  }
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
      <Cards className="accounts-page">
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
      </Cards>
    </>
  )
}
