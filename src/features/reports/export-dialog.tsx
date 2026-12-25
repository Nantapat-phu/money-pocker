'use client'

import { useState } from 'react'
import { msg } from '@/domain/errors'
import { periodNamed, periodOf } from '@/domain/periods'
import { everyDay, rangeProblem, reportOf, type Range } from '@/domain/reports/report'
import { statementOf, usedCategories } from '@/domain/reports/statement'
import { baht, countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { saveFile } from '@/lib/save-file'
import { DatePicker } from '@/ui/controls/date-picker'
import { Dialog } from '@/ui/controls/dialog'
import { FieldGroup, FormError } from '@/ui/controls/field'
import { Icon } from '@/ui/icon'
import { MonthPicker } from '@/ui/controls/month-picker'
import { Segmented } from '@/ui/controls/segmented'
import { useEntryName } from '../entries/use-entry-name'
import { useSite } from '../site/site-provider'
import './export-dialog.css'

type FileKind = 'statement' | 'report' | 'excel'
type Span = 'month' | 'days' | 'all'

/** Which days and which categories, and then the kind of file. The file is made on this device. */
export function ExportDialog({ range: first, onClose }: { range: Range; onClose: () => void }) {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const entryName = useEntryName()
  const startDay = ledger.profile.month_start_day
  const everything = everyDay(ledger, today)
  const [span, setSpan] = useState<Span>(() => (first.start === everything.start && first.end === today ? 'all' : 'month'))
  const [month, setMonth] = useState(() => periodOf(first.end, startDay).month)
  const [days, setDays] = useState(first)
  const [chosen, setChosen] = useState<number[] | null>(null)
  const [making, setMaking] = useState<FileKind | null>(null)
  const [hasFailed, setFailed] = useState(false)

  const period = periodNamed(month, startDay)
  const range = { month: { start: period.start, end: period.end < today ? period.end : today }, days, all: everything }[span]
  const used = rangeProblem(ledger, range) ? [] : usedCategories(ledger, range)
  // other days can have none of the chosen categories, and then the largest one is chosen again
  const isInUse = (id: number) => used.some((u) => u.category.id === id)
  const picked = !chosen || !used.length ? null : !chosen.length || chosen.some(isInUse) ? chosen : [used[0]!.category.id]
  const statement = statementOf(ledger, range, picked)
  const { rows, moneyIn, moneyOut } = statement
  const problem = rangeProblem(ledger, range) ?? (rows.length ? null : msg('Choose at least one category.'))
  const count = rows.length === 1 ? t('1 entry') : t('{count} entries', { count: countOf(rows.length) })
  const toggle = (id: number) => setChosen(used.map((u) => u.category.id).filter((c) => picked!.includes(c) !== (c === id)))

  // the two libraries are large, so they come only when a file is asked for
  const words = { t, tName, dates, entryName }
  const accounts = new Map(ledger.accounts.map((a) => [a.id, tName(a.name)]))
  const title = span === 'month' ? dates.monthYear(month) : t('{from} to {to}', { from: dates.longYear(range.start), to: dates.longYear(range.end) })
  const makers: Record<FileKind, () => Promise<Blob>> = {
    statement: async () => (await import('./make-pdf')).makeStatement(statement, accounts, title, today, words),
    report: async () => (await import('./make-pdf')).makePdf(reportOf(ledger, range), today, words),
    excel: async () => {
      const { entryCells, makeExcel } = await import('./excel')
      return makeExcel(entryCells(ledger, range, words, picked), 'Money Pocker')
    },
  }
  const download = async (kind: FileKind, close: () => void) => {
    setMaking(kind)
    setFailed(false)
    try {
      saveFile(await makers[kind](), `money-pocker-${range.start}-to-${range.end}.${kind === 'excel' ? 'xlsx' : 'pdf'}`)
      close()
    } catch (error) {
      console.error(error)
      setFailed(true)
    } finally {
      setMaking(null)
    }
  }
  const day = (label: string, part: keyof Range) => (
    <FieldGroup label={label}>{() => <DatePicker label={label} value={days[part]} onChange={(day) => setDays({ ...days, [part]: day })} today={today} max={today} weekStart={ledger.profile.week_start_day} />}</FieldGroup>
  )
  const choice = (kind: FileKind, name: string, about: string, close: () => void) => (
    <button type="button" className="export-choice" disabled={Boolean(problem || making)} onClick={() => download(kind, close)}>
      <span className="main"><b>{name}</b><small className="sub">{making === kind ? t('Making the file…') : about}</small></span>
      <Icon name="download" />
    </button>
  )
  return (
    <Dialog title={t('Export')} onClose={onClose}>
      {(close) => (
        <>
          <div className="export-part">
            <Segmented label={t('Which days')} value={span} onChange={setSpan} options={[{ value: 'month', label: t('One month') }, { value: 'days', label: t('Choose days') }, { value: 'all', label: t('Everything') }]} />
            <div className={`export-span is-${span}`}>
              {span === 'month' && <MonthPicker value={month} min={periodOf(everything.start, startDay).month} max={periodOf(today, startDay).month} onChange={setMonth} />}
              {span === 'days' && <>{day(t('First day'), 'start')}{day(t('Last day'), 'end')}</>}
              {span === 'all' && <p>{title}</p>}
            </div>
          </div>
          <div className="export-part">
                <Segmented label={t('What goes in')} value={picked ? 'some' : 'all'} onChange={(what) => setChosen(what === 'all' ? null : used.slice(0, 1).map((u) => u.category.id))} options={[{ value: 'all', label: t('Every entry') }, { value: 'some', label: t('Some categories'), disabled: !used.length }]} />
                {picked && (
                  <div className="export-categories" role="group" aria-label={t('Categories')}>
                    {used.map(({ category, total }) => (
                      <button key={category.id} type="button" aria-pressed={picked.includes(category.id)} onClick={() => toggle(category.id)}>
                        <span aria-hidden>{category.emoji}</span>{tName(category.name)}<small>{baht(total)}</small>
                      </button>
                    ))}
                  </div>
                )}
          </div>
          <p className={problem ? 'export-sum hint is-warning' : 'export-sum'} role="status">
            {problem ? t(problem) : <><b>{count}</b>{moneyIn > 0 && <span>{t('In {amount}', { amount: baht(moneyIn) })}</span>}{moneyOut > 0 && <span>{t('Out {amount}', { amount: baht(moneyOut) })}</span>}</>}
          </p>
          <div className="export-choices" role="group" aria-label={t('Choose a format')}>
            {choice('statement', t('Statement, PDF'), picked ? t('Line by line, with a total for each category') : t('Line by line, with the balance after each entry'), close)}
            {choice('report', t('Summary, PDF'), picked ? t('One page, always with every category') : t('A one-page report to read or print'), close)}
            {choice('excel', 'Excel', t('The same entries, ready for your own sums'), close)}
          </div>
          <FormError>{hasFailed ? t('The file could not be made. Check your connection and try again.') : undefined}</FormError>
          <div className="form-end"><button type="button" className="button" onClick={close}>{t('Cancel')}</button></div>
        </>
      )}
    </Dialog>
  )
}
