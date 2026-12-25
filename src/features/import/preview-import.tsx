'use client'

import { useMemo, useState } from 'react'
import { applyChanges } from '@/domain/apply-changes'
import { importEntries } from '@/domain/commands/imports'
import { FIELDS, guessFields, hasMixedAmounts, hasPlainAmounts, missingFields, withField, type Field } from '@/domain/import/columns'
import { textOf } from '@/domain/import/cells'
import { MOST_BYTES, readRows, weightOf, type ImportRow } from '@/domain/import/rows'
import { accountBalances, entriesIn, lastBatch, totalOf } from '@/domain/ledger/ledger'
import { baht } from '@/domain/money'
import { periodOf } from '@/domain/periods'
import type { Category } from '@/domain/types'
import { countOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { FormError } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { Segmented } from '@/ui/controls/segmented'
import { AccountField } from '../accounts/account-field'
import { useNameModel } from '../entries/use-name-model'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CategoryGroups } from './category-groups'
import { ImportLine } from './import-line'
import type { OpenedFile } from './import-page'
import { Paged } from './paged'
import { MOST_ROWS, tooMany, TOO_MANY } from './read-file'

type Props = { file: OpenedFile; onCancel: () => void; onDone: (batchId: number, unsure: Set<number>) => void }

/** What is in the file, row by row, and what it would change. Nothing is saved until Import is pressed. */
export function PreviewImport({ file, onCancel, onDone }: Props) {
  const { t, tName, nameOf, dates } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const model = useNameModel()
  const [sheet, setSheet] = useState(0)
  const { table } = file.sheets[sheet]!
  const [fields, setFields] = useState(() => guessFields(table))
  const [plainKind, setPlainKind] = useState<Category['kind'] | null>(null)
  const [sentTo, setSentTo] = useState<Record<string, number>>({})
  const [categoryFor, setCategoryFor] = useState<Record<string, number>>({})
  const [firstCategories] = useState(ledger.categories)
  const [chosen, setChosen] = useState<Record<number, number>>({})

  // an account can be removed on another device while this is open
  const accountFor = useMemo(() => Object.fromEntries(Object.entries(sentTo).filter(([, id]) => ledger.accounts.some((a) => a.id === id && !a.removed_at))), [sentTo, ledger.accounts])
  const missing = missingFields(fields)
  const isTooLong = table.rows.length > MOST_ROWS
  // without a minus sign it is nearly always spending
  const mustSay = plainKind === null && hasMixedAmounts(table, fields)
  const rows = useMemo(() => (missingFields(fields).length || isTooLong || mustSay ? [] : readRows({ ledger, today, table, fields, plainKind: plainKind ?? 'expense', accountFor, categoryFor, firstCategories, chosen, nameOf, model })), [ledger, today, table, isTooLong, mustSay, fields, plainKind, accountFor, categoryFor, firstCategories, chosen, nameOf, model])
  const ready = useMemo(() => rows.filter((row) => !row.problem).sort((a, b) => Number(b.isUnsure) - Number(a.isUnsure)), [rows])
  const left = rows.filter((row) => row.problem)
  const input = useMemo(() => ({ fileName: file.name, lastBatchId: lastBatch(ledger), rows: ready.map((row) => ({ day: row.day!, name: row.name, amount: row.amount, kind: row.kind, categoryId: row.categoryId!, accountId: row.accountId, note: row.note })) }), [file.name, ledger, ready])
  const isTooHeavy = useMemo(() => weightOf(input.rows) > MOST_BYTES, [input.rows])
  const after = useMemo(() => (input.rows.length ? applyChanges(ledger, importEntries(ledger, input, today)) : ledger), [ledger, input, today])

  const changeColumns = (next: Field[]) => {
    setFields(next)
    setCategoryFor({})
    setChosen({})
  }
  const entries = (count: number) => (count === 1 ? t('1 entry') : t('{count} entries', { count: countOf(count) }))
  const load = async () => {
    const saved = await save('importEntries', input)
    if (!saved) return
    const batchId = saved.import_batches.at(-1)!.id
    const added = saved.transactions.filter((entry) => entry.import_batch_id === batchId).sort((a, b) => a.id - b.id)
    onDone(batchId, new Set(added.filter((_, i) => ready[i]?.isUnsure && chosen[ready[i]!.index] === undefined).map((entry) => entry.id)))
  }
  const accountNote = (row: ImportRow) => (row.unknownAccount ? [t('{name} is not one of your accounts, so this goes to {account}.', { name: row.unknownAccount, account: tName(ledger.accounts.find((a) => a.id === row.accountId)!.name) })] : [])

  return (
    <Cards className="import-preview">
      <section className="card is-roomy" style={{ '--span': 8 }}>
        {isTooLong ? (
          <p className="hint is-warning" role="alert">{t(TOO_MANY, tooMany(table))}</p>
        ) : missing.length > 0 ? (
          <>
            <h2 className="import-title">{t('Which column is it?')}</h2>
            <p className="hint is-warning" role="alert">
              {missing.length === 2 ? t('This file has no column for the date and none for the amount.') : missing[0] === 'day' ? t('This file has no column for the date.') : t('This file has no column for the amount.')}{' '}
              {t('Choose it in Your columns, or choose another file.')}
            </p>
          </>
        ) : (
          <>
            <h2 className="import-title" aria-live="polite">{mustSay ? t('Did this money come in or go out?') : t('{entries} ready to import', { entries: entries(ready.length) })}</h2>
            <p className="sub">{mustSay ? t('Only a few amounts in this file have a minus sign, so we cannot tell.') : t('Nothing is saved yet. We chose a category for each one, change any that looks wrong.')}</p>
            {hasPlainAmounts(table, fields) && (
              <div className="import-ask">
                <p>{t('Are the amounts without a minus sign spending or income?')}</p>
                <Segmented label={t('What the amounts are')} value={plainKind ?? (mustSay ? null : 'expense')} onChange={setPlainKind} options={[{ value: 'expense', label: t('Spending') }, { value: 'income', label: t('Income') }]} />
              </div>
            )}
            <CategoryGroups rows={ready} categoryFor={categoryFor} onChoose={(group, id) => setCategoryFor((now) => ({ ...now, [group]: id }))} />
            <Paged items={ready}>
              {(row) => (
                <ImportLine
                  key={row.index}
                  {...row}
                  categoryId={row.categoryId!}
                  isUnsure={row.isUnsure && chosen[row.index] === undefined}
                  onCategory={(id) => setChosen((now) => ({ ...now, [row.index]: id }))}
                  about={[dates.shortYear(row.day!), row.fileCategory ? t('In your file: {category}', { category: row.fileCategory }) : t('No category in your file')].join(', ')}
                  notes={[...row.notes.map((note) => t(note.message, note.params)), ...accountNote(row)]}
                />
              )}
            </Paged>
            {left.length > 0 && (
              <div className="import-left">
                <h3>{left.length === 1 ? t('1 row will be left out') : t('{count} rows will be left out', { count: countOf(left.length) })}</h3>
                <Paged items={left}>
                  {(row) => (
                    <li key={row.index}>
                      <span className="main"><b>{row.name || t('No name')}</b><small className="sub">{[row.day ? dates.shortYear(row.day) : row.typed.day, t(row.problem!.message, row.problem!.params)].filter(Boolean).join(', ')}</small></span>
                      <span className="amount">{row.typed.amount}</span>
                    </li>
                  )}
                </Paged>
              </div>
            )}
          </>
        )}
      </section>
      <div className="stack" style={{ '--span': 4 }}>
        <AfterImport before={ledger} after={after}>
          <FormError>{isTooHeavy ? t('The names and notes in this file are too long to save at once. Split it into smaller files.') : problem()}</FormError>
          <div className="import-actions">
            <button type="button" className="button" disabled={!ready.length || isTooHeavy || isSaving} onClick={load}>{isSaving ? t('Importing…') : t('Import {entries}', { entries: entries(ready.length) })}</button>
            <button type="button" className="button is-plain" disabled={isSaving} onClick={onCancel}>{t('Cancel')}</button>
          </div>
        </AfterImport>
        <Balances before={ledger} after={after} unknown={[...new Set(ready.flatMap((row) => (row.unknownAccount === null ? [] : [row.unknownAccount])))]} accountFor={accountFor} onChange={setSentTo} />
        <section className="card import-columns">
          <h2>{t('Your columns')}</h2>
          <p className="sub note">{t('Left is your file, right is where it goes.')}</p>
          {file.sheets.length > 1 && (
            <div>
              <b>{t('Sheet')}</b>
              <Picker label={t('Sheet')} value={sheet} options={file.sheets.map((s, value) => ({ value, label: s.name }))} onChange={(next) => {
                setSheet(next)
                setPlainKind(null)
                changeColumns(guessFields(file.sheets[next]!.table))
              }} />
            </div>
          )}
          {table.header.map((title, i) => {
            const name = title || t('Column {number}', { number: i + 1 })
            return (
              <div key={i}>
                <b>{name}{!title && <small className="sub">{textOf(table.rows[0]?.[i])}</small>}</b>
                <Picker label={name} value={fields[i]!} onChange={(field) => changeColumns(withField(fields, i, field))} options={FIELDS.map((value) => ({ value, label: fieldName(t, value) }))} />
              </div>
            )
          })}
        </section>
      </div>
    </Cards>
  )
}

function fieldName(t: ReturnType<typeof useI18n>['t'], field: Field) {
  switch (field) {
    case 'day': return t('Date')
    case 'name': return t('Item name')
    case 'category': return t('Category')
    case 'amount': return t('Amount')
    case 'moneyIn': return t('Money in')
    case 'moneyOut': return t('Money out')
    case 'kind': return t('Income or spending')
    case 'account': return t('Paid from')
    case 'note': return t('Note')
    case 'none': return t('Do not use')
  } // prettier-ignore
}

type BeforeAfter = { before: ReturnType<typeof useSite>['ledger']; after: ReturnType<typeof useSite>['ledger'] }

function AfterImport({ before, after, children }: BeforeAfter & { children: React.ReactNode }) {
  const { t, dates } = useI18n()
  const { today } = useSite()
  const period = periodOf(today, before.profile.month_start_day)
  const total = (ledger: BeforeAfter['after'], kind: 'income' | 'expense') => totalOf(entriesIn(ledger.transactions, period), kind)
  const income = total(after, 'income') - total(before, 'income')
  return (
    <section className="card is-roomy is-dark on-dark import-after">
      <h2>{t('After the import')}</h2>
      <p className="sub">{t('Spending in {month}', { month: dates.month(period.month) })}</p>
      <p className="huge"><RollingNumber value={total(after, 'expense')} format={baht} /></p>
      <p className="sub">{t('It is {amount} now.', { amount: baht(total(before, 'expense')) })} {income > 0 && t('Income goes up by {amount}.', { amount: baht(income) })}</p>
      {children}
    </section>
  )
}

/** Every account that changes, and where rows go whose account is not known. */
function Balances({ before, after, unknown, accountFor, onChange }: BeforeAfter & { unknown: string[]; accountFor: Record<string, number>; onChange: (accountFor: Record<string, number>) => void }) {
  const { t, tName } = useI18n()
  const [was, now] = [accountBalances(before), accountBalances(after)]
  const changed = before.accounts.filter(({ id }) => was.get(id) !== now.get(id))
  const main = before.accounts.find((a) => a.is_main)!.id
  if (!changed.length && !unknown.length) return null
  return (
    <section className="card">
      <h2>{t('Account balances')}</h2>
      <p className="sub note">{t('These entries change how much is in each account.')}</p>
      <ul className="lines import-balances">
        {changed.map(({ id, name }) => (
          <li key={id}>
            <span className="main">{tName(name)}</span>
            <span className="sub note">{t('Was {amount}', { amount: baht(was.get(id)!) })}</span>
            <span className="amount">{baht(now.get(id)!)}</span>
          </li>
        ))}
      </ul>
      {unknown.map((name) => <AccountField key={name} label={name ? t('{name} in your file goes to', { name }) : t('Rows without an account go to')} value={accountFor[name] ?? main} onChange={(id) => onChange({ ...accountFor, [name]: id })} />)}
    </section>
  )
}
