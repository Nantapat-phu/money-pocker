'use client'

import type { ReactNode } from 'react'
import { useI18n } from '@/i18n/provider'
import { FieldGroup } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { DatePicker } from '@/ui/controls/date-picker'
import type { Day } from '@/domain/types'
import { AccountField } from '../accounts/account-field'
import { useSite } from '../site/site-provider'
import type { useSave } from '../site/use-save'
import type { usePaidFrom } from './use-plan-form'

type Wrong = ReturnType<typeof useSave>['wrong']

export function PaidFromField({ paidFrom, label, wrong }: { paidFrom: ReturnType<typeof usePaidFrom>; label?: string; wrong: Wrong }) {
  const { t } = useI18n()
  return <AccountField label={label ?? t('Paid from')} value={paidFrom.accountId} onChange={paidFrom.setAccountId} error={wrong('accountId')} hint={paidFrom.hint} />
}
export function CategoryField({ value, onChange, wrong }: { value: number | null; onChange: (id: number | null) => void; wrong: Wrong }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const categories = ledger.categories.filter((c) => c.kind === 'expense' && (!c.is_hidden || c.id === value))
  return (
    <FieldGroup label={t('Category')} error={wrong('categoryId')}>
      {(errorId) => <Picker label={t('Category')} errorId={errorId} value={value} onChange={onChange} options={categories.map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))} />}
    </FieldGroup>
  )
}
export function DayField({ label, value, onChange, max, error }: { label: string; value: Day | null; onChange: (day: Day) => void; max?: Day; error?: string }) {
  const { ledger, today } = useSite()
  return (
    <FieldGroup label={label} error={error}>
      {(errorId) => <DatePicker label={label} errorId={errorId} value={value} onChange={onChange} today={today} max={max} weekStart={ledger.profile.week_start_day} />}
    </FieldGroup>
  )
}
/** The buttons under the form of a plan. */
export function FormEnd({ remove, onCancel, isSaving, children }: { remove?: { label: string; onClick: () => void }; onCancel: () => void; isSaving: boolean; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="form-end">
      {remove && <button type="button" className="button warns" onClick={remove.onClick} disabled={isSaving}>{remove.label}</button>}
      <button type="button" className="button" onClick={onCancel}>{t('Cancel')}</button>
      <button className="button is-primary" disabled={isSaving}>{children}</button>
    </div>
  )
}
