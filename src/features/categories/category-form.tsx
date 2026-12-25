'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isUsed } from '@/domain/ledger/categories'
import { bahtTyped } from '@/domain/money'
import { limitIn } from '@/domain/insights/limits'
import { periodOf } from '@/domain/periods'
import type { Category } from '@/domain/types'
import { useI18n, useNameBox } from '@/i18n/provider'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { Segmented } from '@/ui/controls/segmented'
import { useTyped } from '@/ui/controls/row-opener'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { EmojiField } from './emoji-field'
import './categories.css'

type Props = {
  /** null adds a new one. */
  category: Category | null
  /** What a new one starts with. It is then for spending or for income, and that cannot be changed. */
  start?: { name: string; kind: Category['kind'] }
  /** Gets the id of a new one. */
  onDone: (message?: string, id?: number) => void
}
const FIELDS = ['name', 'kind', 'limit', 'description', 'emoji']

export function CategoryForm({ category, start, onDone }: Props) {
  const { t, tName } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, wrong, problem, clear } = useSave()
  const [openedLimit] = useState(category && limitIn(ledger.spending_limits, category.id, periodOf(today, ledger.profile.month_start_day).month))
  const [emoji, setEmoji] = useState(category?.emoji ?? '🏷️')
  const name = useNameBox(category?.name ?? start?.name ?? '')
  const description = useNameBox(category?.description ?? '')
  const [kind, setKind] = useState<string>(category ? (category.necessity ?? 'income') : start?.kind === 'income' ? 'income' : 'want')
  const [limit, setLimit] = useState(openedLimit ? bahtTyped(openedLimit) : '')
  const [isRemoving, setRemoving] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const title = category ? tName(category.name) : ''

  // the form opens above a long list, which can be out of sight
  useEffect(() => {
    form.current?.scrollIntoView({ block: 'nearest' })
    // a window looks for this when it opens, and React leaves it out
    form.current?.querySelector('input')?.setAttribute('autofocus', '')
  }, [])

  const input = { emoji, name: name.value, description: description.value, kind, limit }
  const typed = useTyped(input)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const saved = category ? await save('editCategory', { ...input, opened: category, openedLimit }) : await save('addCategory', input)
    if (saved) onDone(t(category ? 'Saved {name}.' : 'Added {name}.', { name: name.text.trim() }), saved.categories.find((c) => (c.kind === 'income') === (kind === 'income') && c.name.toLowerCase() === input.name.trim().toLowerCase())?.id)
  }
  if (category && isRemoving) return <RemoveCategory category={category} onCancel={() => setRemoving(false)} onDone={onDone} />

  return (
    <form ref={form} className="form category-form" {...typed} onSubmit={submit} noValidate>
      {!start && <h3>{category ? t('Edit {name}', { name: title }) : t('New category')}</h3>}
      <div className="category-fields">
        <EmojiField value={emoji} onChange={setEmoji} />
        <Field label={t('Name')} value={name.text} onChange={(e) => name.setText(e.target.value)} placeholder={t('Pets')} maxLength={40} error={wrong('name')} autoFocus />
        {start?.kind !== 'income' && <FieldGroup label={t('Kind')} error={wrong('kind')}>
          {() => (
            <Segmented
              label={t('Kind')}
              value={kind}
              onChange={(value) => {
                setKind(value)
                clear()
              }}
              options={[['want', t('Want')], ['need', t('Need')], ...(start ? [] : [['income', t('Income')]])].map(([value, label]) => ({ value: value!, label: label!, disabled: category !== null && (category.kind === 'income') !== (value === 'income') }))}
            />
          )}
        </FieldGroup>}
        {kind !== 'income' && <Field label={t('Monthly limit, baht')} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder={t('No limit')} inputMode="decimal" error={wrong('limit')} />}
        <Field className="is-wide" label={t('What it is for, optional')} value={description.text} onChange={(e) => description.setText(e.target.value)} placeholder={start ? undefined : t('Cat food and vet visits')} maxLength={90} error={wrong('description')} />
      </div>
      <p className="form-note sub note">{kind === 'income' ? t('For money coming in. It has no limit.') : t('Leave the limit empty if you do not want one.')}</p>
      <FormError>{problem(...FIELDS)}</FormError>
      <div className="form-end">
        {category && (
          <div className="category-more">
            <button type="button" className="button warns" onClick={() => setRemoving(true)}>{t('Remove category')}</button>
            {!category.is_hidden && (
              <button type="button" className="button" disabled={isSaving} onClick={async () => (await save('hideCategory', { id: category.id, hide: true })) && onDone(t('{name} is hidden from forms. Its entries stay as they are.', { name: title }))}>
                {t('Hide from forms')}
              </button>
            )}
          </div>
        )}
        <button type="button" className="button" onClick={() => onDone()}>{t('Cancel')}</button>
        <button className="button is-primary" disabled={isSaving}>{t('Save category')}</button>
      </div>
    </form>
  )
}

/** Asks before a category goes, and where its entries should go. */
function RemoveCategory({ category, onCancel, onDone }: { category: Category; onCancel: () => void; onDone: Props['onDone'] }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const mates = ledger.categories.filter((c) => c.kind === category.kind && c.id !== category.id)
  const needsHome = isUsed(ledger, category.id)
  const [moveTo, setMoveTo] = useState<number | null>(null)
  const count = ledger.transactions.filter((entry) => entry.category_id === category.id).length
  const name = tName(category.name)

  const remove = async () => {
    if (!(await save('deleteCategory', { id: category.id, moveTo: needsHome ? moveTo : null }))) return
    const home = mates.find((c) => c.id === moveTo)
    onDone(needsHome && home ? t('Removed {name}. Everything in it moved to {home}.', { name, home: tName(home.name) }) : t('Removed {name}.', { name }))
  }
  return (
    <div className="form category-form">
      <h3>{t('Remove {name}?', { name })}</h3>
      {needsHome ? (
        <>
          <p className="sub note">
            {count ? t('{count} entries use this category. They stay in your history under the one you choose.', { count }) : t('A payment or a Log again item uses this category. It moves to the one you choose.')}
          </p>
          <FieldGroup className="category-home" label={t('Move its entries to')} error={wrong('moveTo')}>
            {(errorId) => <Picker label={t('Move its entries to')} errorId={errorId} value={moveTo} onChange={setMoveTo} options={mates.map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))} />}
          </FieldGroup>
        </>
      ) : (
        <p className="sub">{t('Nothing uses this category, so nothing else changes.')}</p>
      )}
      <FormError>{needsHome ? problem('moveTo') : problem()}</FormError>
      <div className="form-end">
        <button type="button" className="button" onClick={onCancel} autoFocus>{t('Cancel')}</button>
        <button type="button" className="button is-danger" disabled={isSaving} onClick={remove}>{needsHome ? t('Move and remove') : t('Remove category')}</button>
      </div>
    </div>
  )
}
