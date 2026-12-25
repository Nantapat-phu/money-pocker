'use client'

import { useState } from 'react'
import { visibleOf } from '@/domain/ledger/categories'
import { MOST_LOG_AGAIN } from '@/domain/ledger/entries'
import { bahtTyped, typedAmount } from '@/domain/money'
import type { QuickItem } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { RowButton } from '@/ui/controls/row-opener'
import { FormError } from '@/ui/controls/field'
import { Icon } from '@/ui/icon'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import type { EntryForm } from './use-entry-form'

type Item = { key: number; name: string; categoryId: number; amount: string }
const byPosition = (items: QuickItem[]) => items.toSorted((a, b) => a.position - b.position)

/** Things that are bought often. Use fills in the form. */
export function LogAgain({ onUse }: { onUse: (form: Partial<EntryForm>) => void }) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem, clear } = useSave()
  /** The list while it is being changed. */
  const [draft, setDraft] = useState<Item[] | null>(null)
  const [opened, setOpened] = useState<QuickItem[]>([])
  const items = byPosition(ledger.quick_items)
  const categoryOf = (id: number) => ledger.categories.find((c) => c.id === id)!
  const hasHoles = draft?.some((item) => !item.name.trim() || !typedAmount(item.amount)) ?? false

  const edit = () => {
    setOpened(items)
    setDraft(items.map((item) => ({ key: item.position, name: item.name, categoryId: item.category_id, amount: bahtTyped(item.amount) })))
  }
  const change = (next: Item[]) => {
    clear()
    setDraft(next)
  }
  const finish = async () => {
    const input = draft!.map(({ name, categoryId, amount }) => ({ name, categoryId, amount }))
    if (await save('saveLogAgain', { opened, items: input })) setDraft(null)
  }
  const options = (current: number) => ledger.categories.filter((c) => c.id === current || visibleOf([c], 'expense').length).map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))

  return (
    <section className="card is-roomy log-again">
      <div className="row at-top">
        <div>
          <h2>{t('Log again')}</h2>
          {(draft || !items.length) && <p className="sub note">{draft ? t('Up to 5 things you buy often.') : t('Nothing here yet. Use Edit list to add what you buy often.')}</p>}
        </div>
        {draft ? (
          <button key="done" type="button" className="button" aria-label={t('Finish editing the list')} disabled={hasHoles || isSaving} onClick={finish}>{t('Done')}</button>
        ) : (
          <button key="edit" type="button" className="button" aria-label={t('Edit the Log again list')} onClick={edit}>{t('Edit list')}</button>
        )}
      </div>
      {!draft && (
        <ul className="lines">
          {items.map((item) => {
            const category = categoryOf(item.category_id)
            return (
              <li key={item.position} className="whole-row">
                <span className={cx('emoji-dot', category.necessity === 'want' && 'is-want')} aria-hidden>{category.emoji}</span>
                <span className="main"><b>{item.name}</b><small className="sub">{tName(category.name)}</small></span>
                <span className="amount">{bahtOf(item.amount)}</span>
                <RowButton label={t('Use {name}', { name: item.name })} onClick={() => onUse({ kind: 'expense', name: item.name, amount: bahtTyped(item.amount), ...(!category.is_hidden && { categoryId: category.id }) })} />
              </li>
            )
          })}
        </ul>
      )}
      {draft && (
        <>
          <ul className="log-again-rows">
            {draft.map((item) => {
              const set = (part: Partial<Item>) => change(draft.map((other) => (other.key === item.key ? { ...other, ...part } : other)))
              return (
                <li key={item.key}>
                  <input className="field-box" aria-label={t('Item name')} value={item.name} maxLength={80} autoFocus={!item.name} onChange={(e) => set({ name: e.target.value })} />
                  <Picker label={t('Category')} value={item.categoryId} options={options(item.categoryId)} onChange={(categoryId) => set({ categoryId })} />
                  <input className="field-box" aria-label={t('Amount in baht')} value={item.amount} maxLength={20} inputMode="decimal" onChange={(e) => set({ amount: e.target.value })} />
                  <button type="button" className="round-button is-plain" aria-label={item.name ? t('Remove {name}', { name: item.name }) : t('Remove item')} onClick={() => change(draft.filter((other) => other.key !== item.key))}><Icon name="close" /></button>
                </li>
              )
            })}
          </ul>
          <FormError>{problem()}</FormError>
          <div className="row">
            <button type="button" className="button" disabled={draft.length >= MOST_LOG_AGAIN} onClick={() => change([...draft, { key: Math.max(0, ...draft.map((item) => item.key)) + 1, name: '', categoryId: visibleOf(ledger.categories, 'expense')[0]!.id, amount: '' }])}>
              <Icon name="plus" />{t('Add item')}
            </button>
            <span className="sub note" aria-live="polite">{hasHoles && t('Every item needs a name and an amount.')}</span>
          </div>
        </>
      )}
    </section>
  )
}
