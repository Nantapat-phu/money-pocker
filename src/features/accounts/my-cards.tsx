'use client'

import { useState } from 'react'
import { activeAccounts } from '@/domain/ledger/accounts'
import { cardDues, nextOn } from '@/domain/calendar/schedule'
import type { Account, Card } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Icon } from '@/ui/icon'
import { useSite } from '../site/site-provider'
import { CardDeck, type DeckCard } from './card-deck'
import { EditAccount } from './edit-account'
import { EditCard } from './edit-card'

type OwnCard = DeckCard & { account: Account; card?: Card }

/** Cards linked to an account, and credit cards, which are accounts themselves. */
export function useCards(): OwnCard[] {
  const { t, dates, tName } = useI18n()
  const { ledger, today } = useSite()
  const accounts = activeAccounts(ledger.accounts)
  const linked = ledger.cards.flatMap((card) => {
    const account = accounts.find((a) => a.id === card.account_id)
    return account ? [{ ...card, id: `card-${card.id}`, card, account, fact: { label: t('Pays from'), value: tName(account.name) } }] : []
  })
  const credit = accounts.filter((a) => a.kind === 'credit_card').map((account) => ({
    id: `account-${account.id}`, name: tName(account.name), last4: account.last4!, colour: 'orange' as const, account,
    fact: { label: t('Pay by'), value: dates.short(cardDues(account, ledger, today)[0]?.day ?? nextOn(account.bill_day!, today)) },
  })) // prettier-ignore
  return [...linked, ...credit]
}

export function MyCards({ onChoose, onAdd }: { onChoose: (account: number) => void; onAdd: () => void }) {
  const { t } = useI18n()
  const cards = useCards()
  const [frontId, setFrontId] = useState<OwnCard['id'] | null>(null)
  // the card that was opened, also when another one comes to the front meanwhile
  const [edited, setEdited] = useState<OwnCard | null>(null)
  const at = Math.max(0, cards.findIndex((card) => card.id === frontId))
  const front = cards[at]

  return (
    <section className="card my-cards">
      <div className="row">
        <h2>{t('My cards')}</h2>
        <button type="button" className="button" onClick={onAdd}><Icon name="plus" />{t('Add new')}</button>
      </div>
      {front ? (
        <>
          <CardDeck
            cards={cards}
            front={at}
            onFront={(index) => {
              setFrontId(cards[index]!.id)
              onChoose(cards[index]!.account.id)
            }}
          />
          <div className="row">
            <p className="sub note">{cards.length > 1 ? t('Choose a card to bring it to the front.') : t('Choose the card to see its account.')}</p>
            <button type="button" className="round-button is-plain" aria-label={t('Edit {name}', { name: front.name })} aria-haspopup="dialog" onClick={() => setEdited(front)}>
              <Icon name="edit" />
            </button>
          </div>
        </>
      ) : (
        <p className="sub">{t('No cards yet. Add one to see which account it takes money from.')}</p>
      )}
      {edited && (edited.card ? <EditCard card={edited.card} onClose={() => setEdited(null)} /> : <EditAccount account={edited.account} onClose={() => setEdited(null)} />)}
    </section>
  )
}
