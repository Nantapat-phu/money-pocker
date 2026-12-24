'use client'

import { change } from '@/domain/ledger'
import type { EntryList } from '@/domain/entry-list'
import { sum } from '@/domain/money'
import type { Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { useEntryName } from '../entries/use-entry-name'
import { useSite } from '../site/site-provider'
import { EditEntry } from './edit-entry'

type Props = {
  list: EntryList
  /** The part of the list on this page. */
  shown: Transaction[]
  openId: number | null
  onOpen: (id: number | null) => void
  onDeleted: (name: string) => void
}

/** The entries by day, each with what was spent that day. */
export function EntryDays({ list, shown, openId, onOpen, onDeleted }: Props) {
  const { t, dates } = useI18n()
  const { today } = useSite()
  // a day that goes on over the page still has its whole total
  const totals = Map.groupBy(list.entries.filter((entry) => entry.kind === list.kind), (entry) => entry.happened_on)
  const totalText = (day: string) => {
    const amount = bahtOf(sum(totals.get(day) ?? [], (entry) => entry.amount))
    if (list.kind === 'income') return t('{amount} received', { amount })
    if (list.kind === 'transfer') return t('{amount} moved', { amount })
    return totals.has(day) ? t('{amount} spent', { amount }) : t('No spending')
  }
  return [...Map.groupBy(shown, (entry) => entry.happened_on)].map(([day, entries]) => (
    <section key={day} className="card entry-day">
      <div className="row"><h2>{day === today ? t('Today, {date}', { date: dates.long(day) }) : dates.full(day)}</h2><span className="sub note">{totalText(day)}</span></div>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>
            <EntryLine entry={entry} isOpen={entry.id === openId} onOpen={onOpen} />
            {entry.id === openId && (
              <EditEntry
                entry={entry}
                onDeleted={onDeleted}
                onClose={() => {
                  onOpen(null)
                  document.getElementById(`edit-${entry.id}`)?.focus()
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  ))
}

function EntryLine({ entry, isOpen, onOpen }: { entry: Transaction; isOpen: boolean; onOpen: (id: number | null) => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const name = useEntryName()(entry)
  const category = ledger.categories.find((c) => c.id === entry.category_id)
  const accountName = (id: number | null) => tName(ledger.accounts.find((a) => a.id === id)?.name ?? '')
  const amount = change(entry)
  const about = category ? tName(category.name) : entry.kind === 'transfer' ? t('Transfer') : entry.kind === 'adjustment' ? t('Balance adjustment') : t('Borrow and lend')
  return (
    <div className="entry-line">
      <span className={cx('emoji-dot', category?.necessity === 'want' && 'is-want')} aria-hidden>{category?.emoji ?? OTHER_EMOJI[entry.kind]}</span>
      <span className="main"><b>{name}</b><small className="sub">{about}</small></span>
      <span className="account sub note">{entry.kind === 'transfer' ? t('{from} to {to}', { from: accountName(entry.account_id), to: accountName(entry.to_account_id) }) : accountName(entry.account_id)}</span>
      <span className={cx('amount', entry.kind === 'income' && 'is-in')}>{entry.kind === 'transfer' ? bahtOf(entry.amount) : `${amount > 0 ? '+' : ''}${bahtOf(amount)}`}</span>
      <button id={`edit-${entry.id}`} type="button" className="button" aria-expanded={isOpen} aria-label={t('Edit {name}', { name })} onClick={() => onOpen(isOpen ? null : entry.id)}>{t('Edit')}</button>
    </div>
  )
}
/** Entries without a category get a sign of their own. */
const OTHER_EMOJI: Partial<Record<Transaction['kind'], string>> = { transfer: '💸', loan_in: '🤝', loan_out: '🤝', adjustment: '⚖️' }
