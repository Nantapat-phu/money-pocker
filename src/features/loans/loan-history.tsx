'use client'

import { useMemo } from 'react'
import { dayOfMonth } from '@/domain/dates'
import { isShare, loanStates, repayKind } from '@/domain/ledger/loans'
import type { Loan, Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'

export const FIRST_ROWS = 4
const MORE = 12

/** Everything that was lent, borrowed and paid back, the newest first. The page remembers how many rows are open, because the card changes columns. */
export function LoanHistory({ rows, onMore }: { rows: number; onMore: (rows: number) => void }) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const moves = useMemo(
    () =>
      loanStates(ledger)
        .flatMap(({ loan, start, repayments }) => [...(start ? [start] : []), ...repayments].map((entry) => ({ loan, entry })))
        .sort((a, b) => b.entry.happened_on.localeCompare(a.entry.happened_on) || b.entry.id - a.entry.id),
    [ledger],
  )
  const title = ({ direction, person, ...loan }: Loan, { kind }: Transaction) => {
    const isLent = direction === 'lent'
    if (kind === repayKind({ direction })) return isLent ? t('{person} paid you back', { person }) : t('You paid {person} back', { person })
    if (isShare(loan)) return t('You paid for {person}', { person })
    return isLent ? t('You lent {person}', { person }) : t('You borrowed from {person}', { person })
  }
  return (
    <section className="card is-roomy history">
      <h2>{t('History')}</h2>
      {moves.length ? (
        <ul className="lines loan-history">
          {moves.slice(0, rows).map(({ loan, entry }) => (
            <li key={entry.id}>
              <span className="date-box"><b>{dayOfMonth(entry.happened_on)}</b>{dates.shortMonth(entry.happened_on)}</span>
              <span className="main"><b>{title(loan, entry)}</b>{(loan.reason || entry.happened_on.slice(0, 4) !== today.slice(0, 4)) && <small className="sub">{[loan.reason, entry.happened_on.slice(0, 4) !== today.slice(0, 4) && dates.year(entry.happened_on)].filter(Boolean).join(', ')}</small>}</span>
              <span className="amount">{bahtOf(entry.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sub">{t('Nothing yet.')}</p>
      )}
      <div className="row loan-history-end">
        <p className="sub note">{t('Loans change your balance. They are never counted as income or spending.')}</p>
        {moves.length > rows && <button type="button" className="button" onClick={() => onMore(rows + MORE)}>{t('Show more')}</button>}
      </div>
    </section>
  )
}
