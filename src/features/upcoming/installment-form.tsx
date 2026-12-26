'use client'

import { useState, type FormEvent } from 'react'
import { bahtTyped, typedAmount } from '@/domain/money'
import { PLAN_NAME_LENGTH } from '@/domain/calendar/plans'
import { nextOn, paymentsMade } from '@/domain/calendar/schedule'
import type { Installment } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Field, FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CategoryField, FormEnd, PaidFromField } from './plan-fields'
import { RemovePlan } from './remove-plan'
import { firstCategory, usePaidFrom } from './use-plan-form'

export function InstallmentForm({ plan, onDone, onRemove }: { plan?: Installment; onDone: () => void; /** Given by a window, which has the title and the edges and asks in its own place. */ onRemove?: () => void }) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const [opened] = useState(plan)
  const [openedPaid] = useState(plan ? paymentsMade(plan, ledger) : 0)
  const [name, setName] = useState(plan?.name ?? '')
  const [form, setForm] = useState({ amount: plan ? bahtTyped(plan.payment_amount) : '', count: String(plan?.payment_count ?? ''), paid: String(openedPaid), dueDay: String(plan?.due_day ?? '') })
  const paidFrom = usePaidFrom(plan)
  const [categoryId, setCategoryId] = useState(plan?.category_id ?? firstCategory(ledger, 'Installments', ledger.installments))
  const isInWindow = onRemove !== undefined
  const [isRemoving, setRemoving] = useState(false)
  const [amount, left, day] = [typedAmount(form.amount), Number(form.count) - Number(form.paid), Number(form.dueDay)]
  const total = amount * Number(form.count)

  const box = (field: 'count' | 'paid' | 'dueDay') => ({
    value: form[field],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value.replace(/\D/g, '').slice(0, 2) }),
    inputMode: 'numeric' as const,
    error: wrong(field),
  })
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const input = { ...form, name, accountId: paidFrom.accountId, categoryId: categoryId! }
    if (opened ? await save('editInstallment', { ...input, opened, openedPaid }) : await save('addInstallment', input)) onDone()
  }
  return (
    <form className={cx(!isInWindow && 'form')} onSubmit={submit} noValidate>
      {!isInWindow && <h3>{opened ? t('Edit {name}', { name: opened.name }) : t('New installment')}</h3>}
      <div className="form-grid">
        <Field label={t('Name')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Phone')} maxLength={PLAN_NAME_LENGTH} error={wrong('name')} autoFocus />
        <Field label={t('Each payment, baht')} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" maxLength={20} error={wrong('amount')} />
        <Field label={t('Number of payments')} {...box('count')} />
        <Field label={t('Already paid')} {...box('paid')} />
        <Field label={t('Day of the month')} {...box('dueDay')} />
        <PaidFromField paidFrom={paidFrom} wrong={wrong} />
        <CategoryField value={categoryId} onChange={setCategoryId} wrong={wrong} />
      </div>
      <p className="form-note sub note" aria-live="polite">
        {amount > 0 && left > 0 ? t('{total} in total, {left} left to pay.', { total: bahtOf(total), left: bahtOf(amount * left) }) : t('Up to 60 payments.')}
        {!opened && day >= 1 && day <= 31 && ` ${t('The next one is on {date}.', { date: dates.long(nextOn(day, today)) })}`}
      </p>
      <FormError>{problem('name', 'amount', 'count', 'paid', 'dueDay', 'accountId', 'categoryId')}</FormError>
      <FormEnd remove={opened && { label: isInWindow ? t('Remove') : t('Remove installment'), onClick: onRemove ?? (() => setRemoving(true)) }} onCancel={onDone} isSaving={isSaving}>{isInWindow ? t('Save changes') : t('Save installment')}</FormEnd>
      {opened && isRemoving && <RemovePlan command="removeInstallment" plan={opened} onClose={() => setRemoving(false)} onRemoved={onDone} />}
    </form>
  )
}
