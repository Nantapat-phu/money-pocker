'use client'

import { useState } from 'react'
import { accountBalances } from '@/domain/ledger/ledger'
import type { Account } from '@/domain/types'
import { todayInThailand } from '@/domain/dates'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { Field, FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { KIND_NAMES } from './words'

export function AccountHistory({ onClose }: { onClose: () => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const removed = ledger.accounts.filter((a) => a.removed_at)
  const [back, setBack] = useState<string | null>(null)

  return (
    <Dialog title={t('Account history')} onClose={onClose}>
      {(close) => (
        <>
          <p className="sub">{t('Accounts you removed are kept here with all their entries.')}</p>
          <ul className="lines account-history">
            {removed.map((account) => <RemovedAccount key={account.id} account={account} onBack={(name) => setBack(tName(name))} />)}
          </ul>
          <p className="sub" role="status">{back ? t('{name} is back in your accounts.', { name: back }) : !removed.length && t('No removed accounts yet.')}</p>
          <div className="form-end"><button type="button" className="button" onClick={close}>{t('Close')}</button></div>
        </>
      )}
    </Dialog>
  )
}

function RemovedAccount({ account, onBack }: { account: Account; onBack: (name: string) => void }) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [newName, setNewName] = useState<string | null>(null)
  const balance = accountBalances(ledger).get(account.id)!
  const isTaken = ledger.accounts.some((a) => !a.removed_at && a.name.toLowerCase() === account.name.toLowerCase())
  const bringBack = async (name: string) => (await save('bringBack', { id: account.id, name })) && onBack(name)

  return (
    <li>
      <div className="main">
        <b>{tName(account.name)}</b>
        <small className="sub">
          {t('{kind}. Removed {date}.', { kind: t(KIND_NAMES[account.kind]), date: dates.long(todayInThailand(new Date(account.removed_at!))) })}
          {balance !== 0 && ` ${t('{amount} in it.', { amount: bahtOf(balance) })}`}
        </small>
        {newName !== null && (
          <form noValidate onSubmit={(e) => { e.preventDefault(); void bringBack(newName) }}>
            <Field label={t('This name is in use. New name for the old account')} value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} error={wrong('name')} autoFocus />
          </form>
        )}
        <FormError>{newName === null ? problem() : problem('name')}</FormError>
      </div>
      <button
        type="button"
        className="button"
        aria-label={t('Bring back {name}', { name: tName(account.name) })}
        disabled={isSaving}
        onClick={() => (newName !== null ? bringBack(newName) : isTaken ? setNewName('') : bringBack(account.name))}
      >
        {t('Bring back')}
      </button>
    </li>
  )
}
