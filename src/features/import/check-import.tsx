'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { outlook } from '@/domain/forecast'
import { entriesIn, totalBalance, totalOf } from '@/domain/ledger'
import { baht } from '@/domain/money'
import type { ImportBatch } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/cards'
import { Dialog } from '@/ui/dialog'
import { FormError } from '@/ui/field'
import { RollingNumber } from '@/ui/rolling-number'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { ImportLine } from './import-line'
import { Paged } from './paged'
import { RealBalances } from './real-balances'

type Props = { batch: ImportBatch; /** Entries whose category was only a guess. */ unsure: Set<number>; onUndone: () => void; onMore: () => void }

/** What came in, to be ticked by the user. It counts already. */
export function CheckImport({ batch, unsure, onUndone, onMore }: Props) {
  const { t, tName, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const [isUndoing, setUndoing] = useState(false)
  const [moved, setMoved] = useState<ReadonlySet<number>>(new Set())
  const isAdjusted = ledger.transactions.some((e) => e.import_batch_id === batch.id && e.kind === 'adjustment')
  const entries = useMemo(
    () => ledger.transactions.filter((e) => e.import_batch_id === batch.id && e.kind !== 'adjustment').sort((a, b) => Number(unsure.has(b.id)) - Number(unsure.has(a.id)) || b.happened_on.localeCompare(a.happened_on) || a.id - b.id),
    [ledger.transactions, batch.id, unsure],
  )
  const now = useMemo(() => outlook(ledger, today), [ledger, today])
  const income = useMemo(() => totalOf(entriesIn(ledger.transactions, now.period), 'income'), [ledger.transactions, now.period])
  const checked = entries.filter((e) => !e.to_check).length
  const isDone = checked === entries.length
  const month = dates.month(now.period.month)
  const undo = <button type="button" className="button" disabled={isSaving} onClick={() => setUndoing(true)}>{t('Undo the import')}</button>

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
            <p className="sub">{t('Tick an entry when it is right. To change an amount, open it in Transactions.')}</p>
          </div>
          <button type="button" className="button" disabled={isDone || isSaving} onClick={() => save('tickAllImported', { id: batch.id })}>{t('Tick all')}</button>
        </div>
        <FormError>{problem()}</FormError>
        <Paged items={entries}>
          {(entry) => (
            <ImportLine
              key={entry.id}
              name={entry.name}
              kind={entry.kind as 'income' | 'expense' | 'transfer'}
              amount={entry.amount}
              categoryId={entry.category_id}
              onCategory={async (categoryId) => (await save('moveImported', { opened: entry, categoryId })) && setMoved((now) => new Set(now).add(entry.id))}
              isUnsure={entry.to_check && unsure.has(entry.id) && !moved.has(entry.id)}
              about={`${dates.shortYear(entry.happened_on)}, ${tName(ledger.accounts.find((a) => a.id === entry.account_id)!.name)}`}
              tick={<input className="check" type="checkbox" aria-label={t('I checked {name}', { name: entry.name })} checked={!entry.to_check} onChange={(e) => save('tickImported', { id: entry.id, isRight: e.target.checked })} />}
            />
          )}
        </Paged>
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
        <section className="card import-next">
          <h2>{t('What next')}</h2>
          <Link className="button" href={`${base}/transactions`}>{t('See them in Transactions')}</Link>
          <button type="button" className="button" onClick={onMore}>{t('Import another file')}</button>
          {isDone && undo}
        </section>
      </div>
      {isUndoing && (
        <Dialog title={t('Undo the import?')} onClose={() => setUndoing(false)}>
          {(close) => (
            <>
              <p className="sub">{entries.length === 1 ? t('The entry from {file} is deleted, also if you changed it.', { file: batch.file_name }) : t('All {count} entries from {file} are deleted, also the ones you changed.', { count: countOf(entries.length), file: batch.file_name })} {isAdjusted && `${t('The balances you put right here go back too.')} `}{t('Everything else stays.')}</p>
              <FormError>{problem()}</FormError>
              <div className="form-end">
                <button type="button" className="button" onClick={close} autoFocus>{t('Cancel')}</button>
                <button type="button" className="button is-danger" disabled={isSaving} onClick={async () => (await save('undoImport', { id: batch.id })) && onUndone()}>{t('Undo the import')}</button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </Cards>
  )
}
