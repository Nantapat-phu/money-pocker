'use client'

import { useMemo, useRef, useState } from 'react'
import { loanStates, owedTotals, type LoanState } from '@/domain/loans'
import type { Loan } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/cards'
import { useSite } from '../site/site-provider'
import { LoanForm } from './loan-form'
import { LoanHistory } from './loan-history'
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
  const payBack = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement>(null)
  const open = states.filter((state) => state.left > 0)
  const picked = states.find((state) => state.loan.id === chosen) ?? open[0]
  const people = new Set(open.map(({ loan }) => loan.person.toLowerCase())).size
  const { toUser, byUser } = owedTotals(states)

  const pick = (id: number) => {
    setChosen(id)
    // on a phone the form is further down
    if (payBack.current!.getBoundingClientRect().top > window.innerHeight * 0.75) payBack.current!.scrollIntoView({ block: 'center' })
  }
  const list = (direction: Loan['direction'], total: number) => (
    <LoanList direction={direction} total={total} states={states.filter(({ loan }) => loan.direction === direction)} picked={picked?.loan.id} onPick={pick} isAdding={adding === direction} onAdd={(button) => {
        opener.current = button
        setAdding(adding === direction ? null : direction)
      }} />
  )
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
        {adding && (
          <section className="card is-roomy">
            <LoanForm
              key={adding}
              direction={adding}
              onDone={(id) => {
                setAdding(null)
                opener.current?.focus()
                if (id) setChosen(id)
              }}
            />
          </section>
        )}
        {list('lent', toUser)}
        {list('borrowed', byUser)}
        <div ref={payBack} style={{ '--span': 6 }} className="stack"><PayBack key={picked?.loan.id} state={picked} onTouch={() => setChosen(picked!.loan.id)} /></div>
        <LoanHistory />
      </Cards>
    </>
  )
}
