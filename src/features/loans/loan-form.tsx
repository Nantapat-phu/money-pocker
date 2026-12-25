'use client'

import { useRef, useState, type FormEvent } from 'react'
import { mainAccount } from '@/domain/ledger/accounts'
import { addDays, dayIn } from '@/domain/dates'
import { totalBalance } from '@/domain/ledger/ledger'
import { isShare, PERSON_LENGTH, REASON_LENGTH, type LoanState } from '@/domain/ledger/loans'
import { bahtTyped, typedAmount } from '@/domain/money'
import type { Day, Loan } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { DatePicker } from '@/ui/controls/date-picker'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { AccountField } from '../accounts/account-field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { DeleteEntry } from '../transactions/delete-entry'

type Props = { direction: Loan['direction']; /** The loan to change. Without it a new one is made. */ state?: LoanState; onDone: (id?: number) => void }

export function LoanForm({ direction, state, onDone }: Props) {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [opened] = useState(state)
  const [form, setForm] = useState({
    person: opened?.loan.person ?? '',
    reason: opened?.loan.reason ?? '',
    amount: opened ? bahtTyped(opened.total) : '',
    dueOn: opened?.loan.due_on ?? null,
    day: opened?.start!.happened_on ?? today,
    accountId: opened?.start!.account_id ?? mainAccount(ledger.accounts)!.id,
  })
  const box = useRef<HTMLFormElement>(null)
  const [isDeleting, setDeleting] = useState(false)
  const change = (changed: Partial<typeof form>) => setForm({ ...form, ...changed })
  const isLent = direction === 'lent'
  const isOwn = !opened || !isShare(opened.loan)
  const moved = typedAmount(form.amount)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    const saved = opened ? await save('editLoan', { ...form, opened: opened.loan, start: opened.start! }) : await save('addLoan', { ...form, direction })
    // another form can be open by the time this one is saved
    if (!saved || !box.current?.isConnected) return
    if (!opened) coins(12)
    onDone(opened ? opened.loan.id : saved.loans.at(-1)!.id)
  }
  const date = (label: string, value: Day | null, field: 'day' | 'dueOn', more: Partial<Parameters<typeof DatePicker>[0]>) => (
    <FieldGroup label={label} error={wrong(field)}>
      {(errorId) => <DatePicker label={label} errorId={errorId} value={value} onChange={(day) => change({ [field]: day })} today={today} weekStart={ledger.profile.week_start_day} {...more} />}
    </FieldGroup>
  )
  return (
    <form ref={box} className="loan-form" onSubmit={submit} noValidate>
      <h2>{opened ? (isLent ? t('Edit money you lent') : t('Edit money you borrowed')) : isLent ? t('Money you lent') : t('Money you borrowed')}</h2>
      <div className="form-grid">
        {isOwn && <Field label={t('Name')} value={form.person} onChange={(e) => change({ person: e.target.value })} placeholder={t('Mint')} maxLength={PERSON_LENGTH} error={wrong('person')} autoFocus />}
        <Field label={t('Amount in baht')} value={form.amount} onChange={(e) => change({ amount: e.target.value })} inputMode="decimal" maxLength={20} error={wrong('amount')} autoFocus={!isOwn} />
        {isOwn && <Field label={t('What for')} value={form.reason} onChange={(e) => change({ reason: e.target.value })} placeholder={t('Lunch')} maxLength={REASON_LENGTH} error={wrong('reason')} />}
        {!opened && date(isLent ? t('Lent on') : t('Borrowed on'), form.day, 'day', { max: today })}
        {date(t('Back by, optional'), form.dueOn, 'dueOn', {
          min: form.day,
          onClear: () => change({ dueOn: null }),
          quick: [{ label: t('In 7 days'), day: addDays(today, 7) }, { label: t('End of month'), day: dayIn(today, 31) }].filter(({ day }) => day >= form.day),
        })}
        <AccountField keepsFirst={Boolean(opened)} label={isLent ? t('Paid from') : t('Received in')} value={form.accountId} onChange={(accountId) => change({ accountId })} error={wrong('accountId')} />
      </div>
      <p className="form-note sub" aria-live="polite">
        {opened || !moved ? t('Loans change your balance. They are never counted as income or spending.') : t('This changes your balance to {amount}. It is not income or spending.', { amount: bahtOf(totalBalance(ledger) + (isLent ? -moved : moved)) })}
      </p>
      <FormError>{problem('person', 'amount', 'reason', 'day', 'dueOn', 'accountId')}</FormError>
      <div className="form-end">
        {opened && <button type="button" className="button warns" disabled={isSaving} onClick={() => setDeleting(true)}>{opened.repayments.length ? t('Delete loan and its repayments') : t('Delete loan')}</button>}
        <button type="button" className="button" onClick={() => onDone(opened?.loan.id)}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={isSaving}>{opened ? t('Save') : isLent ? t('Add money lent') : t('Add money borrowed')}</button>
      </div>
      {isDeleting && <DeleteEntry entry={opened!.start!} onClose={() => setDeleting(false)} onDeleted={() => onDone()} />}
    </form>
  )
}
