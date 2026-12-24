import { useState } from 'react'
import type { LoanState } from '@/domain/loans'
import type { Loan, Satang } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RollingNumber } from '@/ui/rolling-number'
import { useLoanText } from './use-loan-text'

type Props = { direction: Loan['direction']; total: Satang; states: LoanState[]; picked?: number; onPick: (id: number) => void; isAdding: boolean; onAdd: (button: HTMLElement) => void }

/** One direction: what is owed in total, and every loan. Choosing one opens it in the card below. */
export function LoanList({ direction, total, states, picked, onPick, isAdding, onAdd }: Props) {
  const { t } = useI18n()
  const text = useLoanText()
  const [showsSettled, setShowsSettled] = useState(false)
  const isLent = direction === 'lent'
  const settled = states.filter((state) => state.left <= 0).toSorted((a, b) => (b.start?.happened_on ?? '').localeCompare(a.start?.happened_on ?? ''))
  // the one that was just settled stays in sight
  const shown = [...states.filter((state) => state.left > 0), ...settled.filter(({ loan }) => showsSettled || loan.id === picked)]
  return (
    <section className={cx('card is-roomy on-dark loan-list', isLent ? 'is-orange' : 'is-dark')} style={{ '--span': 6 }}>
      <div className="row at-top">
        <div>
          <h2>{isLent ? t('Friends owe you') : t('You owe')}</h2>
          <p className="huge" aria-live="polite"><RollingNumber value={total} format={bahtOf} /></p>
        </div>
        <button type="button" className="button" aria-expanded={isAdding} onClick={(e) => onAdd(e.currentTarget)}>{isLent ? t('I lent money') : t('I borrowed money')}</button>
      </div>
      {shown.length > 0 && (
        <ul>
          {shown.map((state) => {
            const { loan, left, total } = state
            const { detail, late } = text(state)
            return (
              <li key={loan.id}>
                <button type="button" aria-pressed={loan.id === picked} onClick={() => onPick(loan.id)}>
                  <span className="initial" aria-hidden>{[...loan.person][0]!.toUpperCase()}</span>
                  <span className="main"><b>{loan.person}</b>{detail && <small>{detail}</small>}{late && <span className="pill is-near">{late}</span>}</span>
                  <span className="owed"><b>{left > 0 ? bahtOf(left) : t('Settled')}</b><small>{t('of {amount}', { amount: bahtOf(total) })}</small></span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {!shown.length && <p className="sub">{isLent ? t('Nobody owes you anything.') : t('You owe nobody anything.')}</p>}
      {settled.length > 0 && <button type="button" className="text-button" aria-expanded={showsSettled} onClick={() => setShowsSettled(!showsSettled)}>{showsSettled ? t('Hide settled') : t('Show settled ({count})', { count: settled.length })}</button>}
    </section>
  )
}
