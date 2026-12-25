'use client'

import Link from 'next/link'
import { movesOf } from '@/domain/ledger/accounts'
import { entriesIn } from '@/domain/ledger/ledger'
import { periodOf } from '@/domain/periods'
import type { Account } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { useEntryName } from '../entries/use-entry-name'
import { isReady } from '../site/pages'
import { useSite } from '../site/site-provider'

const SHOWN = 5

/** The last entries of one account this month, the newest first. */
export function LatestEntries({ account }: { account: Account }) {
  const { t, tName, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const entryName = useEntryName()
  const { start } = periodOf(today, ledger.profile.month_start_day)
  const moves = movesOf(entriesIn(ledger.transactions, { start, end: today }), account.id)
    .toSorted((a, b) => b.entry.happened_on.localeCompare(a.entry.happened_on) || b.entry.id - a.entry.id)
    .slice(0, SHOWN)
  const accountName = (id: number) => tName(ledger.accounts.find((a) => a.id === id)!.name)

  return (
    <section className="card latest-entries">
      <div className="row">
        <h2>{t('Latest entries')}</h2>
        {isReady('transactions') && <Link href={`${base}/transactions?account=${account.id}`}>{t('All transactions')}</Link>}
      </div>
      {moves.length ? (
        <ul className="lines">
          {moves.map(({ entry, amount }) => (
            <li key={entry.id}>
              <span className="sub day">{dates.short(entry.happened_on)}</span>
              <span className="main">{entry.to_account_id === account.id ? t('From {account}', { account: accountName(entry.account_id) }) : entryName(entry)}</span>
              <span className={cx('amount', amount > 0 && 'is-in')}>{amount > 0 && '+'}{bahtOf(amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sub">
          {movesOf(ledger.transactions, account.id).length ? t('Nothing entered here this month yet.') : t('Nothing entered here yet. Choose this account when you log something.')}
        </p>
      )}
    </section>
  )
}
