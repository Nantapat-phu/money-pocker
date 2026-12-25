'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useEffectEvent, type FormEvent, type Ref } from 'react'
import { activeAccounts } from '@/domain/ledger/accounts'
import { addDays } from '@/domain/dates'
import { NAME_LENGTH } from '@/domain/ledger/entries'
import type { Effect } from '@/domain/ledger/entry-effect'
import { msg } from '@/domain/errors'
import { typedAmount } from '@/domain/money'
import type { Day } from '@/domain/types'
import { timesUsual, usualAmount } from '@/domain/ledger/usual-amount'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { DatePicker } from '@/ui/controls/date-picker'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { Picker } from '@/ui/controls/picker'
import { typedMark } from '@/ui/controls/row-opener'
import { Segmented } from '@/ui/controls/segmented'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CategoryGrid } from './category-grid'
import { NoteField } from './note-field'
import type { EntryFormState } from './use-entry-form'

type Props = { ref: Ref<HTMLFormElement>; entry: EntryFormState; effect: Effect }
const FIELDS = ['amount', 'name', 'categoryId', 'accountId', 'toAccountId', 'day', 'note']
const ACCOUNT_LABEL = { expense: msg('Paid from'), income: msg('Received in'), transfer: msg('Move from') }

export function EntryForm({ ref, entry, effect }: Props) {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, wrong, problem, clear: clearProblem } = useSave()
  const { form, opened, isDone } = entry
  const category = ledger.categories.find((c) => c.id === form.categoryId)
  const isKept = (id: number) => id === opened?.account_id || id === opened?.to_account_id
  const accounts = [...activeAccounts(ledger.accounts), ...ledger.accounts.filter((a) => a.removed_at && isKept(a.id))].map((a) => ({ value: a.id, label: tName(a.name) }))
  // while it is being filled in, only say what is wrong with something that was filled in
  const refused = (field: keyof typeof form) => {
    const { refusal } = effect
    return wrong(field) ?? (!isDone && refusal?.field === field && form[field] ? t(refusal.message, refusal.params) : undefined)
  }
  const used = (work: () => void) => {
    if (isSaving) return
    clearProblem()
    work()
  }
  const change = (changed: Partial<typeof form>) => used(() => entry.change(changed))

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isDone || effect.refusal || isSaving) return
    const coins = coinsFrom(event.currentTarget.querySelector('[type=submit]')!)
    if (!(await (opened ? save('editEntry', { ...form, opened }) : save('addEntry', form)))) return
    entry.finish()
    coins(12)
  }
  const markDay = async (day?: Day) => {
    if (await save('noSpendingToday', { day })) entry.markDay(!day || day === today ? t('Marked. You get no reminder tonight.') : t('Marked. {day} counts as a day without spending.', { day: dates.full(day) }))
  }
  // the reminder in the mail has this button too, as a link
  const none = useSearchParams().get('none')
  const onOpen = useEffectEvent(() => void (none && markDay(none)))
  useEffect(() => onOpen(), [])
  const startOver = () => used(entry.clear)
  const addAnother = (box: HTMLFormElement) => {
    startOver()
    box.querySelector('input')!.focus()
  }

  return (
    <form ref={ref} className="card is-roomy entry-form" {...typedMark(entry.isTyped)} style={{ '--span': 7 }} onSubmit={submit} noValidate>
      <Segmented
        label={t('Type')}
        value={form.kind}
        onChange={(kind) => used(() => entry.setKind(kind))}
        options={[{ value: 'expense', label: t('Expense') }, { value: 'income', label: t('Income') }, { value: 'transfer', label: t('Transfer') }]}
      />
      <div>
        <label className="field entry-amount">
          <span>{t('Amount in baht')}</span>
          <input inputMode="decimal" autoComplete="off" maxLength={20} value={form.amount} onChange={(e) => change({ amount: e.target.value })} aria-describedby="amount-hint" aria-invalid={Boolean(refused('amount'))} />
        </label>
        <AmountHint entry={entry} category={category && tName(category.name)} error={refused('amount')} />
      </div>
      <div>
        <Field
          label={t('Item name')}
          value={form.name}
          maxLength={NAME_LENGTH}
          placeholder={form.kind === 'transfer' ? t('Transfer') : category && tName(category.name)}
          error={wrong('name')}
          onChange={(e) => change({ name: e.target.value })}
        />
        {form.kind !== 'transfer' && <CategoryHint entry={entry} category={category && tName(category.name)} />}
      </div>
      {form.kind !== 'transfer' && <CategoryGrid kind={form.kind} value={form.categoryId} opened={opened} error={refused('categoryId')} onChange={(id) => used(() => entry.pickCategory(id))} />}
      <div className="entry-details">
        <FieldGroup label={t(ACCOUNT_LABEL[form.kind])} error={refused('accountId')}>
          {(errorId) => <Picker label={t(ACCOUNT_LABEL[form.kind])} errorId={errorId} options={accounts} value={form.accountId} onChange={(accountId) => change({ accountId })} />}
        </FieldGroup>
        {form.kind === 'transfer' && (
          <FieldGroup label={t('Move to')} error={refused('toAccountId')}>
            {(errorId) => <Picker label={t('Move to')} errorId={errorId} options={accounts} value={form.toAccountId} onChange={(toAccountId) => change({ toAccountId })} />}
          </FieldGroup>
        )}
        <FieldGroup label={t('Date')} error={refused('day')}>
          {(errorId) => (
            <DatePicker
              label={t('Date')}
              errorId={errorId}
              value={form.day}
              today={today}
              max={today}
              weekStart={ledger.profile.week_start_day}
              onChange={(day) => change({ day })}
              quick={[{ label: t('Today'), day: today }, { label: t('Yesterday'), day: addDays(today, -1) }, { label: t('2 days ago'), day: addDays(today, -2) }]}
            />
          )}
        </FieldGroup>
        <NoteField className="is-wide" value={form.note} onChange={(note) => change({ note })} error={wrong('note')} />
      </div>
      {form.kind !== 'transfer' && <p className="sub note">{t('Category guesses and amount checks learn from your entries. They get more accurate after about 3 months.')}</p>}
      <FormError>{problem(...FIELDS)}</FormError>
      <div className="entry-buttons">
        {opened ? (
          <button type="button" className="button" onClick={startOver}>{t('Stop editing')}</button>
        ) : (
          <button type="button" className="button" disabled={isSaving} onClick={() => markDay()}>{t('No spending today')}</button>
        )}
        {isDone ? (
          // the second press of a double click on Save lands here
          <button key="again" type="button" className="button is-primary" autoFocus onClick={(e) => e.detail < 2 && addAnother(e.currentTarget.form!)}>{t('Add another')}</button>
        ) : (
          <button key="save" type="submit" className="button is-primary" disabled={isSaving || effect.refusal !== null}>{opened ? t('Save changes') : t('Save transaction')}</button>
        )}
      </div>
    </form>
  )
}

/** What this category usually costs, or that this amount is far above it. It never stops anybody from saving. */
function AmountHint({ entry: { form, opened }, category, error }: { entry: EntryFormState; category?: string; error?: string }) {
  const { t } = useI18n()
  const { ledger } = useSite()
  const usual = form.kind === 'expense' && form.categoryId ? usualAmount(ledger.transactions.filter((e) => e.id !== opened?.id), form.categoryId) : null
  const times = error ? null : timesUsual(typedAmount(form.amount), usual)
  const text = error
    ? error
    : form.kind !== 'expense' || !category
      ? ''
      : times
        ? t('About {times} times your usual {amount}. Check for an extra 0.', { times, amount: baht(usual!) })
        : usual
          ? t('You usually spend about {amount} a time on {category}.', { amount: baht(usual), category })
          : t('Not enough {category} entries yet to tell when an amount looks wrong.', { category })
  return <p id="amount-hint" className={cx('hint', Boolean(error || times) && 'is-warning')} aria-live="polite">{text}</p>
}

function CategoryHint({ entry: { form, guessedFrom }, category }: { entry: EntryFormState; category?: string }) {
  const { t } = useI18n()
  const text = !category
    ? form.name.trim() ? t('No match for this name. Choose a category below.') : t('Type a name and the category is chosen for you.')
    : guessedFrom === 'past' ? t('{category}, the same as last time. Press another one to change it.', { category })
    : guessedFrom === 'words' ? t('{category}, chosen from the name. Press another one to change it.', { category })
    : t('You chose {category} yourself, so it stays.', { category }) // prettier-ignore
  return <p className={cx('hint', guessedFrom && 'is-good')} aria-live="polite">{text}</p>
}
