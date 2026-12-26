'use client'

import { AnimatePresence } from 'motion/react'
import type { EntryList } from '@/domain/ledger/entry-list'
import { sum } from '@/domain/money'
import type { Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowButton } from '@/ui/controls/row-opener'
import { useEntryAbout } from '../entries/use-entry-about'
import { useSite } from '../site/site-provider'
import { ClosingPart } from './closing-part'
import { EditEntry } from './edit-entry'

type Props = {
  list: EntryList
  /** The part of the list on this page. */
  shown: Transaction[]
  openId: number | null
  onOpen: (id: number) => void
  onClose: (id: number) => void
  onDeleted: (name: string) => void
}

/** The entries by day, each with what was spent that day. */
export function EntryDays({ list, shown, openId, onOpen, onClose, onDeleted }: Props) {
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
  return (
    <AnimatePresence initial={false}>
      {[...Map.groupBy(shown, (entry) => entry.happened_on)].map(([day, entries]) => (
        <ClosingPart key={day} as="section" entries={entries} className="card entry-day">
          <div className="row"><h2>{day === today ? t('Today, {date}', { date: dates.long(day) }) : dates.full(day)}</h2><span className="sub note">{totalText(day)}</span></div>
          <ul>
            <AnimatePresence initial={false}>
              {entries.map((entry) => (
                <ClosingPart key={entry.id} as="li" entries={[entry]}>
                  <EntryLine entry={entry} isOpen={entry.id === openId} onPress={() => (entry.id === openId ? onClose(entry.id) : onOpen(entry.id))} />
                  {entry.id === openId && <EditEntry entry={entry} onDeleted={onDeleted} onClose={() => onClose(entry.id)} />}
                </ClosingPart>
              ))}
            </AnimatePresence>
          </ul>
        </ClosingPart>
      ))}
    </AnimatePresence>
  )
}

function EntryLine({ entry, isOpen, onPress }: { entry: Transaction; isOpen: boolean; onPress: () => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { name, emoji, isWant, about, amount, isIn } = useEntryAbout()(entry)
  const accountName = (id: number | null) => tName(ledger.accounts.find((a) => a.id === id)?.name ?? '')
  return (
    <div className="entry-line whole-row">
      <span className={cx('emoji-dot', isWant && 'is-want')} aria-hidden>{emoji}</span>
      <span className="main"><b>{name}</b><small className="sub">{about}</small></span>
      {entry.note && <span className="entry-note">{entry.note}</span>}
      <span className="account sub note">{entry.kind === 'transfer' ? t('{from} to {to}', { from: accountName(entry.account_id), to: accountName(entry.to_account_id) }) : accountName(entry.account_id)}</span>
      <span className={cx('amount', isIn && 'is-in')}>{amount}</span>
      <RowButton id={`edit-${entry.id}`} aria-expanded={isOpen} label={t('Edit {name}', { name })} onClick={onPress} />
    </div>
  )
}
