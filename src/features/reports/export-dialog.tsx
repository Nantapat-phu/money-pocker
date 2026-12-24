'use client'

import { useState } from 'react'
import { entriesIn } from '@/domain/ledger'
import { rangeProblem, reportOf, type Range } from '@/domain/report'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { DatePicker } from '@/ui/date-picker'
import { Dialog } from '@/ui/dialog'
import { FieldGroup, FormError } from '@/ui/field'
import { Icon } from '@/ui/icon'
import { useEntryName } from '../entries/use-entry-name'
import { useSite } from '../site/site-provider'
import './export-dialog.css'

type Format = 'xlsx' | 'pdf'

/** Which days, and then the kind of file. The file is made on this device. */
export function ExportDialog({ range: first, onClose }: { range: Range; onClose: () => void }) {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const entryName = useEntryName()
  const [range, setRange] = useState(first)
  const [making, setMaking] = useState<Format | null>(null)
  const [hasFailed, setFailed] = useState(false)
  const problem = rangeProblem(ledger, range)
  const count = entriesIn(ledger.transactions, range).length
  const change = (part: Partial<Range>) => {
    setFailed(false)
    setRange({ ...range, ...part })
  }

  // the two libraries are large, so they come only when a file is asked for
  const makers: Record<Format, () => Promise<Blob>> = {
    xlsx: async () => {
      const { entryCells, makeExcel } = await import('./excel')
      return makeExcel(entryCells(ledger, range, { t, tName, entryName }), 'Money Pocker')
    },
    pdf: async () => {
      const { makePdf } = await import('./make-pdf')
      return makePdf(reportOf(ledger, range), today, { t, tName, dates })
    },
  }
  const download = async (format: Format, close: () => void) => {
    setMaking(format)
    setFailed(false)
    try {
      save(await makers[format](), `money-pocker-${range.start}-to-${range.end}.${format}`)
      close()
    } catch (error) {
      console.error(error)
      setFailed(true)
    } finally {
      setMaking(null)
    }
  }
  const day = (label: string, part: keyof Range) => (
    <FieldGroup label={label}>
      {() => <DatePicker label={label} value={range[part]} onChange={(day) => change({ [part]: day })} today={today} max={today} weekStart={ledger.profile.week_start_day} />}
    </FieldGroup>
  )
  const choice = (format: Format, name: string, about: string, close: () => void) => (
    <button type="button" className="export-choice" disabled={Boolean(problem || making)} onClick={() => download(format, close)}>
      <span className="main"><b>{name}</b><small className="sub">{making === format ? t('Making the file…') : about}</small></span>
      <Icon name="download" />
    </button>
  )
  return (
    <Dialog title={t('Export')} onClose={onClose}>
      {(close) => (
        <>
          <div className="export-days">
            {day(t('First day'), 'start')}
            {day(t('Last day'), 'end')}
          </div>
          <p className={problem ? 'hint is-warning' : 'hint'} role="status">{problem ? t(problem) : count === 1 ? t('1 entry') : t('{count} entries', { count: countOf(count) })}</p>
          <div className="export-choices" role="group" aria-label={t('Choose a format')}>
            {choice('xlsx', 'Excel', t('Every entry, ready for your own sums'), close)}
            {choice('pdf', 'PDF', t('A one-page report to read or print'), close)}
          </div>
          <FormError>{hasFailed ? t('The file could not be made. Check your connection and try again.') : undefined}</FormError>
          <div className="form-end"><button type="button" className="button" onClick={close}>{t('Cancel')}</button></div>
        </>
      )}
    </Dialog>
  )
}

function save(file: Blob, name: string) {
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name })
  link.click()
  // some browsers read it a moment after the press
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
