'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { outlook } from '@/domain/insights/forecast'
import { entriesOf } from '@/domain/import/history'
import { entriesIn, totalBalance, totalOf } from '@/domain/ledger/ledger'
import { baht } from '@/domain/money'
import type { ImportBatch } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { FormError } from '@/ui/controls/field'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { ImportNext } from './import-next'
import { ImportedEntries } from './imported-entries'
import { RealBalances } from './real-balances'
import { UndoImport } from './undo-import'

type Props = { batch: ImportBatch; /** Entries whose category was only a guess. */ unsure: Set<number>; onUndone: () => void; onMore: () => void }

/** What came in, to be ticked by the user. It counts already. */
export function CheckImport({ batch, unsure, onUndone, onMore }: Props) {
  const { t, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const entries = useMemo(
    () => entriesOf(ledger.transactions, batch.id).sort((a, b) => Number(unsure.has(b.id)) - Number(unsure.has(a.id))),
    [ledger.transactions, batch.id, unsure],
  )
  const now = useMemo(() => outlook(ledger, today), [ledger, today])
  const income = useMemo(() => totalOf(entriesIn(ledger.transactions, now.period), 'income'), [ledger.transactions, now.period])
  const checked = entries.filter((e) => !e.to_check).length
  const isDone = checked === entries.length
  const month = dates.month(now.period.month)
  const undo = <UndoImport batch={batch} count={entries.length} onUndone={onUndone} />

  return (
    <Cards>
      {isDone ? (
        <section className="import-banner is-done" role="status">
          <div className="main"><h2>{t('Every entry is checked')}</h2><p>{t('Overview, limits and the forecast already count them.')}</p></div>
          <Link className="button is-primary" href={`${base}/overview`}>{t('Go to Overview')}</Link>
        </section>
      ) : (
        <section className="import-banner" role="alert">
          <span className="import-icon" aria-hidden>!</span>
          <div className="main">
            <h2>{entries.length === 1 ? t('Imported 1 entry. Please check it yourself.') : t('Imported {count} entries. Please check them yourself.', { count: countOf(entries.length) })}</h2>
            <p>{t('Dates, amounts and categories were filled in automatically and can be wrong. Go through the list once before you trust the numbers.')}</p>
          </div>
          {undo}
        </section>
      )}
      <section className="card is-roomy" style={{ '--span': 8 }}>
        <div className="row at-top">
          <div>
            <h2 className="import-title" aria-live="polite">{t('{done} of {count} checked', { done: countOf(checked), count: countOf(entries.length) })}</h2>
            <p className="sub">{t('Tick an entry when it is right. Press Edit to change the rest.')}</p>
          </div>
          <button type="button" className="button" disabled={isDone || isSaving} onClick={() => save('tickAllImported', { id: batch.id })}>{t('Tick all')}</button>
        </div>
        <FormError>{problem()}</FormError>
        <ImportedEntries entries={entries} unsure={unsure} hasTicks />
      </section>
      <div className="stack" style={{ '--span': 4 }}>
        <section className="card is-roomy is-dark import-after">
          <h2>{t('Updated for you')}</h2>
          <p className="sub">{t('Spending in {month}', { month })}</p>
          <p className="huge"><RollingNumber value={now.spent} format={baht} /></p>
          <dl>
            <div className="row"><dt className="sub">{t('Income in {month}', { month })}</dt><dd>{baht(income)}</dd></div>
            <div className="row"><dt className="sub">{t('Forecast saving')}</dt><dd>{baht(now.saving)}</dd></div>
            <div className="row"><dt className="sub">{t('Balance')}</dt><dd>{baht(totalBalance(ledger))}</dd></div>
          </dl>
        </section>
        <RealBalances batchId={batch.id} entries={entries} />
        <ImportNext onMore={onMore}>{isDone && undo}</ImportNext>
      </div>
    </Cards>
  )
}
