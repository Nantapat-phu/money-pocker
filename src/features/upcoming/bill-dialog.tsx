'use client'

import { useState, type FormEvent } from 'react'
import { bahtTyped } from '@/domain/money'
import { PLAN_NAME_LENGTH } from '@/domain/calendar/plans'
import type { Bill } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { Field, FormError } from '@/ui/controls/field'
import { useSave } from '../site/use-save'
import { CategoryField, FormEnd, PaidFromField } from './plan-fields'
import { RemovePlan } from './remove-plan'
import { usePaidFrom } from './use-plan-form'

/** Changes a cost that comes every month, or takes it off the calendar. */
export function BillDialog({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { t } = useI18n()
  const { save, isSaving, wrong, problem } = useSave()
  const [opened] = useState(bill)
  const [form, setForm] = useState({ name: bill.name, amount: bahtTyped(bill.amount), dueDay: String(bill.due_day) })
  const [categoryId, setCategoryId] = useState<number | null>(bill.category_id)
  const paidFrom = usePaidFrom(bill)
  const [isRemoving, setRemoving] = useState(false)
  return (
    <>
      <Dialog title={t('Edit {name}', { name: opened.name })} isAway={isRemoving} onClose={onClose}>
        {(close) => (
          <form
            noValidate
            onSubmit={async (event: FormEvent) => {
              event.preventDefault()
              if (await save('editBill', { ...form, opened, accountId: paidFrom.accountId, categoryId: categoryId! })) close()
            }}
          >
            <div className="form-grid">
              <Field label={t('Name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={PLAN_NAME_LENGTH} error={wrong('name')} autoFocus />
              <Field label={t('Usual amount, baht')} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" maxLength={20} error={wrong('amount')} />
              <Field label={t('Day of the month')} value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value.replace(/\D/g, '').slice(0, 2) })} inputMode="numeric" error={wrong('dueDay')} />
              <PaidFromField paidFrom={paidFrom} wrong={wrong} />
              <CategoryField value={categoryId} onChange={setCategoryId} wrong={wrong} />
            </div>
            <FormError>{problem('name', 'amount', 'dueDay', 'accountId', 'categoryId')}</FormError>
            <FormEnd remove={{ label: t('Remove'), onClick: () => setRemoving(true) }} onCancel={close} isSaving={isSaving}>{t('Save changes')}</FormEnd>
          </form>
        )}
      </Dialog>
      {isRemoving && <RemovePlan command="removeBill" plan={opened} onClose={() => setRemoving(false)} onRemoved={onClose} />}
    </>
  )
}
