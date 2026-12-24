'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { useSite } from '../site/site-provider'
import { CheckImport } from './check-import'
import { ChooseFile } from './choose-file'
import { PreviewImport } from './preview-import'
import type { Sheet } from './read-file'
import './import-page.css'

export type OpenedFile = { name: string; sheets: Sheet[] }
type Step = { at: 'choose'; isUndone?: boolean } | { at: 'preview'; file: OpenedFile } | { at: 'check'; batchId: number; unsure: Set<number> }

/** Three steps: choose a file, look at what is in it, and check what came in. */
export function ImportPage() {
  const { t } = useI18n()
  const { base, ledger } = useSite()
  // a file that is not checked yet is where it goes on
  const [step, setStep] = useState<Step>(() => {
    const waiting = ledger.transactions.reduce((last, entry) => (entry.to_check ? Math.max(last, entry.import_batch_id ?? 0) : last), 0)
    return waiting ? { at: 'check', batchId: waiting, unsure: new Set() } : { at: 'choose' }
  })
  const title = useRef<HTMLHeadingElement>(null)
  const isFirst = useRef(true)
  useEffect(() => {
    if (isFirst.current) return void (isFirst.current = false)
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step.at])

  const batch = step.at === 'check' ? ledger.import_batches.find((b) => b.id === step.batchId) : undefined
  const choose = () => setStep({ at: 'choose' })
  return (
    <>
      <header className="page-head import-head">
        <div>
          <h1 ref={title} tabIndex={-1}>{t('Import data')}</h1>
          <p>{step.at === 'preview' ? t('{file}, {count} rows found', { file: step.file.name, count: countOf(step.file.sheets[0]!.table.rows.length) }) : batch ? t('From {file}', { file: batch.file_name }) : t('Move here without typing everything again')}</p>
        </div>
        {!batch && (
          <div className="page-tools">
            {step.at === 'preview' ? <button type="button" className="button" onClick={choose}>{t('Cancel')}</button> : <Link className="button" href={`${base}/transactions`}>{t('Cancel')}</Link>}
          </div>
        )}
      </header>
      {step.at === 'preview' ? (
        <PreviewImport file={step.file} onCancel={choose} onDone={(batchId, unsure) => setStep({ at: 'check', batchId, unsure })} />
      ) : step.at === 'check' && batch ? (
        <CheckImport batch={batch} unsure={step.unsure} onUndone={() => setStep({ at: 'choose', isUndone: true })} onMore={choose} />
      ) : (
        <ChooseFile isUndone={step.at === 'choose' && step.isUndone} onOpen={(file) => setStep({ at: 'preview', file })} />
      )}
    </>
  )
}
