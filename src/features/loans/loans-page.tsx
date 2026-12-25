'use client'

import { useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { loanStates, owedTotals, type LoanState } from '@/domain/ledger/loans'
import type { Loan } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { useSite } from '../site/site-provider'
import { LoanForm } from './loan-form'
import { FIRST_ROWS, LoanHistory } from './loan-history'
import { LoanList } from './loan-list'
import { PayBack } from './pay-back'
import './loans-page.css'

// what is due first goes first, and what has no date goes last
const byDate = ({ loan: a }: LoanState, { loan: b }: LoanState) => (a.due_on ?? '9').localeCompare(b.due_on ?? '9') || a.id - b.id

export function LoansPage() {
  const { t } = useI18n()
  const { ledger } = useSite()
  const states = useMemo(() => loanStates(ledger).toSorted(byDate), [ledger])
  const [adding, setAdding] = useState<Loan['direction'] | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const [rows, setRows] = useState(FIRST_ROWS)
  const payBack = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement>(null)
  const open = states.filter((state) => state.left > 0)
  const picked = states.find((state) => state.loan.id === chosen) ?? open[0]
  const people = new Set(open.map(({ loan }) => loan.person.toLowerCase())).size
  const { toUser, byUser } = owedTotals(states)

  const pick = (id: number) => {
    // the card can move to the other column, so it is measured where it ends up
    flushSync(() => setChosen(id))
    if (payBack.current!.getBoundingClientRect().top > window.innerHeight * 0.75) payBack.current!.scrollIntoView({ block: 'center' })
  }
  const list = (direction: Loan['direction'], total: number) => (
    <LoanList direction={direction} total={total} states={states.filter(({ loan }) => loan.direction === direction)} picked={picked?.loan.id} onPick={pick} onAdd={(button) => {
        opener.current = button
        setAdding(adding === direction ? null : direction)
      }}>
      {adding === direction && (
        <LoanForm
          direction={direction}
          onDone={(id) => {
            flushSync(() => {
              setAdding(null)
              if (id) setChosen(id)
            })
            opener.current?.focus()
          }}
        />
      )}
    </LoanList>
  )
  // in the column of the list it belongs to
  const below = <div ref={payBack} className="stack pay-back-place"><PayBack key={picked?.loan.id} state={picked} onTouch={() => setChosen(picked!.loan.id)} /></div>
  const history = <LoanHistory rows={rows} onMore={setRows} />
  return (
    <>
      <header className="page-head">
        <div>
          <h1>{t('Borrow and lend')}</h1>
          <p>
            {open.length
              ? t('{people}, {amounts}', { people: people === 1 ? t('1 person') : t('{count} people', { count: people }), amounts: open.length === 1 ? t('1 open amount') : t('{count} open amounts', { count: open.length }) })
              : t('Everything is settled')}
          </p>
        </div>
      </header>
      <Cards className="loans-page">
        <div className="stack" style={{ '--span': 6 }}>
          {list('lent', toUser)}
          {picked?.loan.direction === 'borrowed' ? history : below}
        </div>
        <div className="stack" style={{ '--span': 6 }}>
          {list('borrowed', byUser)}
          {picked?.loan.direction === 'borrowed' ? below : history}
        </div>
      </Cards>
    </>
  )
}
