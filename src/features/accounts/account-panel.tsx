'use client'

import Link from 'next/link'
import { useState } from 'react'
import { accountDays, holdsMoney, isCardPayment, mainAccount, movesOf } from '@/domain/ledger/accounts'
import { accountBalances, entriesIn } from '@/domain/ledger/ledger'
import { sum } from '@/domain/money'
import { periodOf } from '@/domain/periods'
import type { Account } from '@/domain/types'
import { baht, bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { FormError } from '@/ui/controls/field'
import { Icon } from '@/ui/icon'
import { coinsFrom } from '@/ui/motion'
import { RollingNumber } from '@/ui/charts/rolling-number'
import { isReady } from '../site/pages'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { AdjustBalance } from './adjust-balance'
import { BalanceBars } from './balance-bars'
import { EditAccount } from './edit-account'
import { RemoveAccount } from './remove-account'

/** One account: what is in it, day by day, and what can be done with it. */
export function AccountPanel({ account }: { account: Account }) {
  const { t, tName, dates } = useI18n()
  const { base, ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const [open, setOpen] = useState<'edit' | 'adjust' | 'remove' | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const isCredit = !holdsMoney(account)
  const month = periodOf(today, ledger.profile.month_start_day)
  const days = accountDays(ledger, account.id, { start: month.start, end: today })
  const now = accountBalances(ledger).get(account.id)!
  const shown = days[picked ?? days.length - 1] ?? days.at(-1)!
  const close = () => setOpen(null)

  const payment = isCredit ? ledger.transactions.findLast((e) => e.to_account_id === account.id && e.happened_on === today && isCardPayment(e)) : undefined
  const main = mainAccount(ledger.accounts)!
  const pay = async (button: HTMLElement) => {
    setPicked(null)
    const coins = coinsFrom(button)
    if (await save('payCreditCard', { id: account.id, owed: -now, from: main.id })) coins(12)
  }

  return (
    <section className="card account-panel">
      <div className="row at-top">
        <div>
          <div className="account-name">
            <h2>{tName(account.name)}</h2>
            <button type="button" className="round-button is-plain" aria-label={t('Edit {name}', { name: tName(account.name) })} aria-haspopup="dialog" onClick={() => setOpen('edit')}><Icon name="edit" /></button>
          </div>
          <p className="big" aria-live="polite"><RollingNumber value={shown.balance} format={baht} /></p>
          <p className="sub note">{shown.day === today ? t('Today, {date}', { date: dates.long(shown.day) }) : dates.long(shown.day)}</p>
        </div>
        <div className="account-actions">
          {now < 0 && isCredit && (
            <button type="button" className="button" disabled={isSaving} onClick={(e) => pay(e.currentTarget)}>
              {t('Pay {amount} from {account}', { amount: bahtOf(-now), account: tName(main.name) })}
            </button>
          )}
          {now >= 0 && payment && <button type="button" className="button" disabled={isSaving} onClick={() => save('undoCardPayment', { id: payment.id })}>{t('Undo payment')}</button>}
          <button type="button" className="button" aria-expanded={open === 'adjust'} onClick={() => setOpen(open === 'adjust' ? null : 'adjust')}>{t('Adjust balance')}</button>
          {!isCredit && isReady('add') && <Link className="button" href={`${base}/add?kind=transfer&from=${account.id}`}>{t('Transfer money')}</Link>}
          <button type="button" className="button warns" aria-haspopup="dialog" onClick={() => setOpen('remove')}>{t('Remove account')}</button>
        </div>
      </div>
      <FormError>{problem()}</FormError>
      <div className="account-slot">
        {/* the chart keeps its place under the form, so nothing below moves */}
        <div inert={open === 'adjust'}>
          <BalanceBars days={days} picked={shown.day} onPick={setPicked} />
          <p className="sub"><About account={account} isPaid={now >= 0 && Boolean(payment)} /></p>
        </div>
        {open === 'adjust' && <AdjustBalance account={account} balance={now} onDone={() => { setPicked(null); close() }} />}
      </div>
      {open === 'edit' && <EditAccount account={account} onClose={close} />}
      {open === 'remove' && <RemoveAccount account={account} balance={now} onClose={close} />}
    </section>
  )
}

function About({ account, isPaid }: { account: Account; isPaid: boolean }) {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  if (isPaid) return t('Paid. This moved money between your accounts, so spending did not change.')
  if (!holdsMoney(account)) return t('What you buy by card counts as spending on the day you buy it, so paying the bill is only a transfer.')
  const month = periodOf(today, ledger.profile.month_start_day)
  const entries = entriesIn(ledger.transactions, { start: month.start, end: today })
  const came = sum(movesOf(entries, account.id), (m) => Math.max(0, m.amount))
  const went = sum(movesOf(entries, account.id), (m) => Math.max(0, -m.amount))
  return came || went ? t('{came} came in and {went} went out this month.', { came: baht(came), went: baht(went) }) : t('Nothing came in or went out this month.')
}
