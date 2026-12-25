'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { activeAccounts } from '@/domain/ledger/accounts'
import { accountBalances } from '@/domain/ledger/ledger'
import { loanStates, owedTotals } from '@/domain/ledger/loans'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { useSite } from '../site/site-provider'

/** Where the balance is, and what is lent and borrowed. */
export function MoneyCard() {
  const { t, tName } = useI18n()
  const { base, ledger } = useSite()
  const balances = useMemo(() => accountBalances(ledger), [ledger])
  const accounts = activeAccounts(ledger.accounts)
  const { toUser, byUser } = useMemo(() => owedTotals(loanStates(ledger)), [ledger])
  return (
    <section className="card money-card">
      <div className="row"><HowTitle title={t('My money')}><p>{t('What an account started with, plus what came in, minus what went out.')}</p></HowTitle><Link href={`${base}/accounts`}>{t('Accounts')}</Link></div>
      <ul className="lines" style={{ flexGrow: accounts.length }}>
        {accounts.map((account) => {
          const balance = balances.get(account.id)!
          return <li key={account.id}><span className="main">{tName(account.name)}</span><span className={cx('amount', balance < 0 && 'is-out')}>{baht(balance)}</span></li>
        })}
      </ul>
      <div className="row money-loans"><h2>{t('Borrow and lend')}</h2><Link href={`${base}/loans`}>{t('See all')}</Link></div>
      {toUser || byUser ? (
        <ul className="lines" style={{ flexGrow: 2 }}>
          <li><span className="main">{t('Friends owe you')}</span><span className={cx('amount', toUser > 0 && 'is-in')}>{toUser > 0 && '+'}{baht(toUser)}</span></li>
          <li><span className="main">{t('You owe')}</span><span className="amount">{baht(-byUser)}</span></li>
        </ul>
      ) : (
        <p className="sub">{t('Nobody owes anybody.')}</p>
      )}
    </section>
  )
}
