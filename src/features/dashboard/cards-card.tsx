'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { activeAccounts } from '@/domain/accounts'
import { accountBalances } from '@/domain/ledger'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/how'
import { CardDeck } from '../accounts/card-deck'
import { useCards } from '../accounts/my-cards'
import { useSite } from '../site/site-provider'

export function CardsCard() {
  const { t, tName } = useI18n()
  const { base, ledger } = useSite()
  const cards = useCards()
  const [front, setFront] = useState(0)
  const balances = useMemo(() => accountBalances(ledger), [ledger])
  return (
    <section className="card half-on-tablet cards-card" style={{ '--span': 4 }}>
      <div className="row"><HowTitle title={t('My cards')}><p>{t('What an account started with, plus what came in, minus what went out.')}</p></HowTitle><Link href={`${base}/accounts`}>{t('Open')}</Link></div>
      {cards.length > 0 ? <CardDeck cards={cards} front={Math.min(front, cards.length - 1)} onFront={setFront} /> : <p className="sub">{t('No cards yet. Add one to see which account it takes money from.')}</p>}
      <ul className="lines">
        {activeAccounts(ledger.accounts).map((account) => {
          const balance = balances.get(account.id)!
          return <li key={account.id}><span className="main">{tName(account.name)}</span><span className={cx('amount', balance < 0 && 'is-out')}>{baht(balance)}</span></li>
        })}
      </ul>
    </section>
  )
}
