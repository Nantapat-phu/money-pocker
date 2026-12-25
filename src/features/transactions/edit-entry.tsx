'use client'

import Link from 'next/link'
import { useState } from 'react'
import { NAME_LENGTH } from '@/domain/ledger/entries'
import { isShare, loanStates, PERSON_LENGTH, REASON_LENGTH } from '@/domain/ledger/loans'
import { bahtTyped, typedAmount } from '@/domain/money'
import type { Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n, useNameBox } from '@/i18n/provider'
import { Field, FieldGroup } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { AccountField } from '../accounts/account-field'
import { NoteField } from '../entries/note-field'
import { useSite } from '../site/site-provider'
import { LineForm } from './line-form'

type Props = { entry: Transaction; onClose: () => void; onDeleted: (name: string) => void }

/** Changes an entry right in the list. What can be changed depends on what it is. */
export function EditEntry(props: Props) {
  const { ledger } = useSite()
  const loan = loanStates(ledger).find((state) => state.loan.id === props.entry.loan_id)
  // what was opened stays the same while it is being changed, so a change from another device is noticed
  const [entry] = useState(props.entry)
  const [state] = useState(loan)
  if (state?.start?.id === entry.id) return <EditLoan {...props} entry={entry} state={state} />
  if (state) return <EditRepayment {...props} entry={entry} state={state} />
  return entry.kind === 'adjustment' ? <EditAdjustment {...props} entry={entry} /> : <EditPlain {...props} entry={entry} />
}

const AmountField = ({ value, onChange }: { value: string; onChange: (amount: string) => void }) => {
  const { t } = useI18n()
  return <Field label={t('Amount in baht')} inputMode="decimal" maxLength={20} value={value} onChange={(e) => onChange(e.target.value)} />
}

function EditPlain({ entry, ...rest }: Props) {
  const { t, tName } = useI18n()
  const { base, ledger } = useSite()
  const name = useNameBox(entry.name)
  const [form, setForm] = useState({ amount: bahtTyped(entry.amount), categoryId: entry.category_id, accountId: entry.account_id, toAccountId: entry.to_account_id, note: entry.note ?? '' })
  const change = (changed: Partial<typeof form>) => setForm({ ...form, ...changed })
  const isChanged = name.value !== entry.name || form.amount !== bahtTyped(entry.amount) || form.categoryId !== entry.category_id || form.accountId !== entry.account_id || form.toAccountId !== entry.to_account_id || form.note !== (entry.note ?? '')
  const isTransfer = entry.kind === 'transfer'
  const categories = ledger.categories.filter((c) => c.kind === entry.kind && (!c.is_hidden || c.id === entry.category_id))
  return (
    <LineForm
      {...rest}
      entry={entry}
      command="editEntry"
      input={{ ...form, opened: entry, kind: entry.kind, name: name.value, day: entry.happened_on }}
      title={isTransfer ? t('Edit this transfer') : t('Edit this entry')}
      message={isTransfer ? t('Both account balances change. It is not counted as spending.') : t('Your balance and every page follow.')}
      more={isChanged ? t('Save this first to change the date or type.') : <Link href={`${base}/add?edit=${entry.id}`}>{t('Change the date or type')}</Link>}
      deleteLabel={t('Delete entry')}
    >
      <Field label={t('Item name')} value={name.text} maxLength={NAME_LENGTH} onChange={(e) => name.setText(e.target.value)} />
      {!isTransfer && (
        <FieldGroup label={t('Category')}>
          {() => <Picker label={t('Category')} value={form.categoryId} onChange={(categoryId) => change({ categoryId })} options={categories.map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))} />}
        </FieldGroup>
      )}
      <AmountField value={form.amount} onChange={(amount) => change({ amount })} />
      <AccountField keepsFirst label={isTransfer ? t('Move from') : entry.kind === 'income' ? t('Received in') : t('Paid from')} value={form.accountId} onChange={(accountId) => change({ accountId })} />
      {isTransfer && <AccountField keepsFirst label={t('Move to')} value={form.toAccountId!} onChange={(toAccountId) => change({ toAccountId })} />}
      <NoteField className="is-whole" value={form.note} onChange={(note) => change({ note })} />
    </LineForm>
  )
}

function EditAdjustment({ entry, ...rest }: Props) {
  const { t } = useI18n()
  const name = useNameBox(entry.name)
  const [amount, setAmount] = useState(bahtTyped(Math.abs(entry.amount)))
  const [accountId, setAccountId] = useState(entry.account_id)
  const [note, setNote] = useState(entry.note ?? '')
  return (
    <LineForm {...rest} entry={entry} command="editAdjustment" input={{ opened: entry, name: name.value, amount, accountId, note }} title={t('Edit this entry')} message={t('Your balance changes. It is not counted as income or spending.')} deleteLabel={t('Delete entry')}>
      <Field label={t('Item name')} value={name.text} maxLength={NAME_LENGTH} onChange={(e) => name.setText(e.target.value)} />
      <AmountField value={amount} onChange={setAmount} />
      <AccountField keepsFirst label={t('Account')} value={accountId} onChange={setAccountId} />
      <NoteField className="is-whole" value={note} onChange={setNote} />
    </LineForm>
  )
}

type LoanProps = Props & { state: ReturnType<typeof loanStates>[number] }

function EditLoan({ entry, state: { loan, total, left, repayments }, ...rest }: LoanProps) {
  const { t } = useI18n()
  const [form, setForm] = useState({ person: loan.person, reason: loan.reason ?? '', amount: bahtTyped(entry.amount), accountId: entry.account_id, note: entry.note ?? '' })
  const change = (changed: Partial<typeof form>) => setForm({ ...form, ...changed })
  const isLent = loan.direction === 'lent'
  return (
    <LineForm
      {...rest}
      entry={entry}
      command="editLoan"
      input={{ ...form, opened: loan, start: entry }}
      title={isLent ? t('Edit money you lent') : t('Edit money you borrowed')}
      message={t('Borrow and lend changes too. {amount} will be left to pay back.', { amount: bahtOf(Math.max(0, typedAmount(form.amount) - (total - left))) })}
      deleteLabel={repayments.length ? t('Delete loan and its repayments') : t('Delete entry')}
    >
      {!isShare(loan) && (
        <>
          <Field label={t('Name')} value={form.person} maxLength={PERSON_LENGTH} onChange={(e) => change({ person: e.target.value })} />
          <Field label={t('What for')} value={form.reason} maxLength={REASON_LENGTH} onChange={(e) => change({ reason: e.target.value })} />
        </>
      )}
      <AmountField value={form.amount} onChange={(amount) => change({ amount })} />
      <AccountField keepsFirst label={isLent ? t('Paid from') : t('Received in')} value={form.accountId} onChange={(accountId) => change({ accountId })} />
      <NoteField className="is-whole" value={form.note} onChange={(note) => change({ note })} />
    </LineForm>
  )
}

function EditRepayment({ entry, state: { loan, left }, ...rest }: LoanProps) {
  const { t } = useI18n()
  const [amount, setAmount] = useState(bahtTyped(entry.amount))
  const [accountId, setAccountId] = useState(entry.account_id)
  const [note, setNote] = useState(entry.note ?? '')
  return (
    <LineForm
      {...rest}
      entry={entry}
      command="editRepayment"
      input={{ opened: entry, amount, accountId, note }}
      title={t('Edit this repayment')}
      message={t('Borrow and lend changes too. {amount} will be left to pay back.', { amount: bahtOf(Math.max(0, left + entry.amount - typedAmount(amount))) })}
      deleteLabel={t('Delete entry')}
    >
      <AmountField value={amount} onChange={setAmount} />
      <AccountField keepsFirst label={loan.direction === 'lent' ? t('Received in') : t('Paid from')} value={accountId} onChange={setAccountId} />
      <NoteField className="is-whole" value={note} onChange={setNote} />
    </LineForm>
  )
}
