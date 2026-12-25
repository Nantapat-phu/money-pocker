'use client'

import { Fragment, useState } from 'react'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { EditEntry } from '../transactions/edit-entry'
import { ImportLine } from './import-line'
import { Paged } from './paged'

type Props = {
  entries: Transaction[]
  /** Entries whose category was only a guess. */
  unsure?: Set<number>
  /** Each entry can be ticked as right. */
  hasTicks?: boolean
}

/** The entries of a file that came in. Each can be changed right here. */
export function ImportedEntries({ entries, unsure, hasTicks }: Props) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const { save, problem } = useSave()
  const [moved, setMoved] = useState<ReadonlySet<number>>(new Set())
  const [openId, setOpenId] = useState<number | null>(null)
  const [deleted, setDeleted] = useState<string | null>(null)
  const press = (id: number) => {
    setDeleted(null)
    setOpenId(id === openId ? null : id)
  }
  // saving takes a moment, and another entry can be open by then
  const close = (id: number) => setOpenId((now) => (now === id ? null : now))

  return (
    <>
      <FormError>{problem()}</FormError>
      {deleted && <p className="hint is-good" role="status">{t('{name} was deleted.', { name: deleted })}</p>}
      <Paged items={entries}>
        {(entry) => (
          <Fragment key={entry.id}>
            <ImportLine
              name={entry.name}
              kind={entry.kind as 'income' | 'expense' | 'transfer'}
              amount={entry.amount}
              note={entry.note}
              categoryId={entry.category_id}
              onCategory={async (categoryId) => (await save('moveImported', { opened: entry, categoryId })) && setMoved((now) => new Set(now).add(entry.id))}
              isFixed={entry.id === openId}
              isUnsure={entry.to_check && unsure?.has(entry.id) === true && !moved.has(entry.id)}
              about={`${dates.shortYear(entry.happened_on)}, ${tName(ledger.accounts.find((a) => a.id === entry.account_id)!.name)}`}
              tick={hasTicks && <input className="check" type="checkbox" aria-label={t('I checked {name}', { name: entry.name })} checked={!entry.to_check} onChange={(e) => save('tickImported', { id: entry.id, isRight: e.target.checked })} />}
              end={<button type="button" id={`edit-${entry.id}`} className="button" aria-expanded={entry.id === openId} aria-label={t('Edit {name}', { name: entry.name })} onClick={() => press(entry.id)}>{t('Edit')}</button>}
            />
            {entry.id === openId && (
              <li className="import-edit">
                <EditEntry entry={entry} onClose={() => close(entry.id)} onDeleted={(name) => {
                  close(entry.id)
                  setDeleted(name)
                }} />
              </li>
            )}
          </Fragment>
        )}
      </Paged>
    </>
  )
}
