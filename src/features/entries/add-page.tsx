'use client'

import { useSearchParams } from 'next/navigation'
import { useRef, useState } from 'react'
import { effectOf } from '@/domain/ledger/entry-effect'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { CancelLink } from '../site/cancel-link'
import { useSite } from '../site/site-provider'
import { EntryEffect } from './entry-effect'
import { EntryForm } from './entry-form'
import { LogAgain } from './log-again'
import { QuickAdd } from './quick-add'
import { RecentlyAdded } from './recently-added'
import { ToCheck } from './to-check'
import { useEntryForm } from './use-entry-form'
import './add-page.css'

/** A link such as Edit starts the form again, also when it is on the screen already. */
export const AddPage = () => <AddForm key={useSearchParams().toString()} />

function AddForm() {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const entry = useEntryForm()
  const [isQuickOpen, setQuickOpen] = useState(false)
  const card = useRef<HTMLFormElement>(null)
  // what was saved is in the numbers already
  const effect = effectOf(ledger, entry.isDone ? { ...entry.form, amount: '' } : entry.form, today, entry.opened ?? undefined)

  // on a phone the lists are far below the form
  const showForm = () => {
    if (card.current!.getBoundingClientRect().top < 0) card.current!.scrollIntoView({ block: 'start' })
  }
  const edit = (item: Transaction) => {
    entry.open(item)
    showForm()
  }
  return (
    <>
      <header className="page-head">
        <div><h1>{t('Add transaction')}</h1><p>{t('See what it does to your month before you save it.')}</p></div>
        <div className="page-tools">
          <button type="button" className="button is-primary" aria-haspopup="dialog" onClick={() => setQuickOpen(true)}>{t('Quick add')}</button>
          <CancelLink otherwise="overview" />
        </div>
      </header>
      <Cards className="add-page">
        <EntryForm ref={card} entry={entry} effect={effect} />
        <div className="stack" style={{ '--span': 5 }}>
          <EntryEffect form={entry.form} effect={effect} opened={entry.opened} isDone={entry.isDone} dayNote={entry.dayNote} />
          <RecentlyAdded onOpen={edit} />
          <ToCheck opened={entry.opened} onEdit={edit} onCorrect={entry.close} />
          <LogAgain
            onUse={(item) => {
              entry.fill(item)
              showForm()
            }}
          />
        </div>
      </Cards>
      {isQuickOpen && <QuickAdd onClose={() => setQuickOpen(false)} />}
    </>
  )
}
