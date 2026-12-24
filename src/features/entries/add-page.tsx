'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { effectOf } from '@/domain/entry-effect'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'
import { EntryEffect } from './entry-effect'
import { EntryForm } from './entry-form'
import { LogAgain } from './log-again'
import { QuickAdd } from './quick-add'
import { ToCheck } from './to-check'
import { useEntryForm } from './use-entry-form'
import './add-page.css'

export function AddPage() {
  const { t } = useI18n()
  const { base, ledger, today } = useSite()
  const entry = useEntryForm()
  const [isQuickOpen, setQuickOpen] = useState(false)
  const card = useRef<HTMLFormElement>(null)
  // what was saved is in the numbers already
  const effect = effectOf(ledger, entry.isDone ? { ...entry.form, amount: '' } : entry.form, today, entry.opened ?? undefined)

  // on a phone the lists are far below the form
  const showForm = () => {
    if (card.current!.getBoundingClientRect().top < 0) card.current!.scrollIntoView({ block: 'start' })
  }
  return (
    <>
      <header className="page-head">
        <div><h1>{t('Add transaction')}</h1><p>{t('See what it does to your month before you save it.')}</p></div>
        <div className="page-tools">
          <button type="button" className="button is-primary" aria-haspopup="dialog" onClick={() => setQuickOpen(true)}>{t('Quick add')}</button>
          <Link className="button" href={`${base}/overview`}>{t('Cancel')}</Link>
        </div>
      </header>
      <div className="cards arrive add-page">
        <EntryForm ref={card} entry={entry} effect={effect} />
        <div className="stack" style={{ '--span': 5 }}>
          <EntryEffect form={entry.form} effect={effect} isDone={entry.isDone} dayNote={entry.dayNote} />
          <ToCheck
            opened={entry.opened}
            onEdit={(item) => {
              entry.open(item)
              showForm()
            }}
            onCorrect={(id) => entry.opened?.id === id && entry.clear()}
          />
          <LogAgain
            onUse={(item) => {
              entry.fill(item)
              showForm()
            }}
          />
        </div>
      </div>
      {isQuickOpen && <QuickAdd onClose={() => setQuickOpen(false)} />}
    </>
  )
}
