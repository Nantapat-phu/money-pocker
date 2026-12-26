'use client'

import { AnimatePresence } from 'motion/react'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { isPlainEntry } from '@/domain/ledger/entries'
import type { Transaction } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowButton } from '@/ui/controls/row-opener'
import { Fold } from '@/ui/fold'
import { useSite } from '../site/site-provider'
import { useEntryAbout } from './use-entry-about'

const MOST = 20

/** What was added one by one, in the order it was added, whatever its date. Five fit, and the rest is read by scrolling. Pressing one opens it in the form. */
export function RecentlyAdded({ onOpen }: { onOpen: (entry: Transaction) => void }) {
  const { t, dates } = useI18n()
  const { base, ledger } = useSite()
  const aboutOf = useEntryAbout()
  const added = ledger.transactions
    .filter((entry) => isPlainEntry(entry) && entry.import_batch_id === null)
    .toSorted((a, b) => b.id - a.id)
    .slice(0, MOST)
  const list = useRef<HTMLUListElement>(null)
  const newest = added[0]?.id

  // what comes in is seen, also after reading further down
  useEffect(() => {
    list.current!.scrollTop = 0
  }, [newest])
  return (
    <section className="card is-roomy recently-added">
      <div className="row">
        <h2>{t('Recently added')}</h2>
        {added.length > 0 && <Link href={`${base}/transactions`}>{t('All transactions')}</Link>}
      </div>
      {!added.length && <p className="sub note">{t('What you add will show here.')}</p>}
      <ul ref={list} className="lines">
        <AnimatePresence initial={false}>
          {added.map((entry) => {
            const { name, emoji, isWant, about, account, amount, isIn } = aboutOf(entry)
            return (
              <Fold key={entry.id} as="li">
                <div className="whole-row">
                  <span className={cx('emoji-dot', isWant && 'is-want')} aria-hidden>{emoji}</span>
                  <span className="main"><b>{name}</b><small className="sub">{about !== name && `${about}, `}{dates.short(entry.happened_on)}, {account}</small></span>
                  <span className={cx('amount', isIn && 'is-in')}>{amount}</span>
                  <RowButton label={t('Open {name}', { name })} onClick={() => onOpen(entry)} />
                </div>
              </Fold>
            )
          })}
        </AnimatePresence>
      </ul>
    </section>
  )
}
