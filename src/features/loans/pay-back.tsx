'use client'

import { useRef, useState, type FormEvent } from 'react'
import { mainAccount } from '@/domain/ledger/accounts'
import type { LoanState } from '@/domain/ledger/loans'
import { bahtTyped, typedAmount } from '@/domain/money'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { DatePicker } from '@/ui/controls/date-picker'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { AccountField } from '../accounts/account-field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { LoanForm } from './loan-form'
import { useLoanText } from './use-loan-text'

/** The loan that is chosen: records what is paid back, all of it or a part. */
export function PayBack({ state, onTouch }: { state?: LoanState; /** Keeps the loan in view, also when it is settled or goes elsewhere in the list. */ onTouch: () => void }) {
  const { t } = useI18n()
  const text = useLoanText()
  const title = useRef<HTMLHeadingElement>(null)
  // null until the form was open once, so that closing it gives the button its focus back
  const [isEditing, setEditing] = useState<boolean | null>(null)
  if (!state)
    return (
      <section className="card is-roomy pay-back">
        <h2>{t('Nothing to pay back')}</h2>
        <p className="sub">{t('Add money you lent or borrowed and it shows here.')}</p>
      </section>
    )
  const { loan } = state
  if (isEditing) return <section className="card is-roomy pay-back"><LoanForm direction={loan.direction} state={state} onDone={() => setEditing(false)} /></section>
  return (
    <section className="card is-roomy pay-back">
      <div className="row at-top">
        <span className={cx('initial', loan.direction === 'lent' ? 'is-lent' : 'is-borrowed')} aria-hidden>{[...loan.person][0]!.toUpperCase()}</span>
        <div>
          <h2 ref={title} tabIndex={-1}>{loan.direction === 'lent' ? t('{person} pays you back', { person: loan.person }) : t('You pay {person} back', { person: loan.person })}</h2>
          {text(state).detail && <p className="sub">{text(state).detail}</p>}
        </div>
        <button type="button" className="button" autoFocus={isEditing === false} aria-label={t('Edit the loan of {person}', { person: loan.person })} onClick={() => {
          onTouch()
          setEditing(true)
        }}>{t('Edit')}</button>
      </div>
      <Repayment state={state} onTouch={onTouch} onPaid={() => title.current?.focus()} />
    </section>
  )
}

function Repayment({ state: { loan, left, start }, onTouch, onPaid }: { state: LoanState; onTouch: () => void; onPaid: () => void }) {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [amount, setAmount] = useState(bahtTyped(left))
  const [day, setDay] = useState(today)
  const [accountId, setAccountId] = useState(mainAccount(ledger.accounts)!.id)
  const isLent = loan.direction === 'lent'
  const paid = typedAmount(amount)
  // the message stays, in case it was settled on another device while this was being paid
  if (left <= 0) return <><p className="says" aria-live="polite">{t('This one is settled.')}</p><FormError>{problem()}</FormError></>

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    onTouch()
    if (!(await save('repayLoan', { id: loan.id, amount, accountId, day }))) return
    coins(14)
    setAmount(bahtTyped(left - paid!))
    onPaid()
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="form-grid">
        <Field className="is-large" label={t('Amount in baht')} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" maxLength={20} error={wrong('amount')} />
        <AccountField label={isLent ? t('Received in') : t('Paid from')} value={accountId} onChange={setAccountId} error={wrong('accountId')} />
        <FieldGroup label={isLent ? t('Received on') : t('Paid on')} error={wrong('day')}>
          {(errorId) => <DatePicker label={isLent ? t('Received on') : t('Paid on')} errorId={errorId} value={day} onChange={setDay} today={today} min={start?.happened_on} max={today} weekStart={ledger.profile.week_start_day} />}
        </FieldGroup>
      </div>
      <p className="says" aria-live="polite">
        {!paid ? t('Enter how much was paid.')
          : paid > left ? t('That is more than the {amount} left. Enter {amount} or less.', { amount: bahtOf(left) })
          : paid === left ? t('This settles it. Nothing is left after this.')
          : t('{amount} will be left after this.', { amount: bahtOf(left - paid) })}
      </p>
      <FormError>{problem('amount', 'accountId', 'day')}</FormError>
      <div className="form-end">
        {paid !== left && <button type="button" className="button" onClick={(e) => {
          // this button goes away, so the focus moves to what it filled in
          e.currentTarget.form!.querySelector('input')!.focus()
          setAmount(bahtTyped(left))
        }}>{t('Use the full amount')}</button>}
        <button className="button is-primary" disabled={isSaving || !paid || paid > left}>{isLent ? t('Mark as received') : t('Mark as paid')}</button>
      </div>
    </form>
  )
}
