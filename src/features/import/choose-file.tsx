'use client'

import { useState, type ReactNode } from 'react'
import { msg, RuleError } from '@/domain/errors'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/controls/field'
import { Icon } from '@/ui/icon'
import { useSite } from '../site/site-provider'
import type { OpenedFile } from './import-page'
import { readFile } from './read-file'

export function ChooseFile({ isUndone, onOpen, children }: { isUndone?: boolean; onOpen: (file: OpenedFile) => void; children?: ReactNode }) {
  const { t } = useI18n()
  const [problem, setProblem] = useState<RuleError | null>(null)
  const [isReading, setReading] = useState(false)
  const [isOver, setOver] = useState(false)

  const open = async (file: File | undefined) => {
    setOver(false)
    if (!file || isReading) return
    setReading(true)
    setProblem(null)
    try {
      onOpen({ name: file.name, sheets: await readFile(file) })
    } catch (error) {
      setProblem(error instanceof RuleError ? error : new RuleError(msg('Something went wrong. Please try again.')))
      setReading(false)
    }
  }
  const needs = [
    [t('Date'), t('Such as 22/11/2026 or 22 Nov 2026')],
    [t('Item name'), t('What you paid for')],
    [t('Amount'), t('One column, or money in and money out apart')],
    [t('Category, account and note'), t('Only if you have them. We guess the first two.')],
  ]
  return (
    <Cards>
      <section className="card is-roomy" style={{ '--span': 8 }}>
        {isUndone && <p className="hint is-good import-undone" role="status">{t('The import was undone. Your entries are back to how they were.')}</p>}
        <div
          className={cx('drop-zone', isOver && 'is-over')}
          onDragOver={(e) => {
            e.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            void open(e.dataTransfer.files[0])
          }}
        >
          <span className="import-icon" aria-hidden><Icon name="upload" /></span>
          <h2>{t('Import from Excel or CSV')}</h2>
          <p className="sub">{t('Drop a file here, up to 5 MB.')}</p>
          <label className="button is-primary">
            {isReading ? t('Opening the file…') : t('Choose a file')}
            <input
              className="sr-only"
              type="file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={isReading}
              onChange={(e) => {
                const file = e.target.files?.[0]
                // the same file can be chosen again
                e.target.value = ''
                void open(file)
              }}
            />
          </label>
          <FormError>{problem ? t(problem.message, problem.params) : undefined}</FormError>
        </div>
        <p className="sub import-promise">{t('You see every row before anything is saved. The file stays on your device.')}</p>
      </section>
      <section className="card is-roomy" style={{ '--span': 4 }}>
        <h2>{t('What the file needs')}</h2>
        <ul className="lines import-needs">
          {needs.map(([name, text]) => <li key={name}><span className="main"><b>{name}</b><small className="sub">{text}</small></span></li>)}
        </ul>
        <Template />
      </section>
      {children}
    </Cards>
  )
}

/** A file with the right columns and one example, in the language of the page. */
function Template() {
  const { t, tName } = useI18n()
  const { ledger, today } = useSite()
  const category = ledger.categories.find((c) => c.name === 'Drinks' && !c.is_hidden) ?? ledger.categories.find((c) => c.kind === 'expense' && !c.is_hidden)
  const account = ledger.accounts.find((a) => a.kind === 'cash' && !a.removed_at) ?? ledger.accounts.find((a) => a.is_main)!
  const rows = [
    [t('Date'), t('Item name'), t('Amount'), t('Category'), t('Paid from')],
    [today.split('-').reverse().join('/'), t('Coffee'), '-60', category ? tName(category.name) : '', tName(account.name)],
  ]
  // the mark in front tells Excel that these are Thai letters
  const csv = `\ufeff${rows.map((row) => row.map((cell) => (/[",\n]/.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell)).join(',')).join('\r\n')}`
  return <a className="button import-template" download="money-pocker-template.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}>{t('Download a template')}</a>
}
