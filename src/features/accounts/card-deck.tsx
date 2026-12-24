'use client'

import type { Card } from '@/domain/types'
import { useT } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import './card-deck.css'

/** The id is of a card or of a credit card account, so it can be a word that says which. */
export type DeckCard = Pick<Card, 'name' | 'last4' | 'colour'> & { id: number | string; fact: { label: string; value: string } }

/** A card as it looks, a picture of what is said next to it. Only the last four digits are ever known. */
export function CardFace({ card }: { card: Omit<DeckCard, 'id'> }) {
  const t = useT()
  return (
    <span className={cx('card-face', `is-${card.colour}`)} aria-hidden>
      <span className="card-shape" />
      <span className="card-shape is-large" />
      <span className="card-circles"><i /><i /></span>
      <span className="card-field"><small>{t('Card number')}</small><b className="card-digits">•••• {card.last4 || '0000'}</b></span>
      <span className="card-foot">
        <span className="card-field"><small>{t('Card name')}</small><b>{card.name}</b></span>
        <span className="card-field"><small>{card.fact.label}</small><b>{card.fact.value}</b></span>
      </span>
    </span>
  )
}

/** Cards on top of each other. Choosing one behind brings it to the front, choosing the front one shows the next. */
export function CardDeck({ cards, front, onFront }: { cards: DeckCard[]; front: number; onFront: (index: number) => void }) {
  const t = useT()
  const label = (card: DeckCard) => t('Show {name} ending {digits}', { name: card.name, digits: card.last4 })
  return (
    <div className="card-deck">
      <div className="card-pile">
        {cards.map((card, i) => {
          const behind = (i - front + cards.length) % cards.length
          return (
            <button
              key={card.id}
              type="button"
              className="card-in-pile"
              style={{ '--behind': Math.min(behind, 2), zIndex: cards.length - behind, opacity: behind > 2 ? 0 : 1 }}
              aria-label={label(card)}
              aria-pressed={behind === 0}
              tabIndex={behind > 2 ? -1 : 0}
              onClick={() => onFront(behind === 0 ? (i + 1) % cards.length : i)}
            >
              <CardFace card={card} />
            </button>
          )
        })}
      </div>
      {cards.length > 1 && (
        <div className="card-dots" role="group" aria-label={t('Choose a card')}>
          {cards.map((card, i) => (
            <button key={card.id} type="button" aria-label={label(card)} aria-pressed={i === front} onClick={() => onFront(i)}><i /></button>
          ))}
        </div>
      )}
    </div>
  )
}
