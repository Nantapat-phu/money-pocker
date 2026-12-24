'use client'

import { useState } from 'react'
import { limitIn } from '@/domain/limits'
import { periodOf } from '@/domain/periods'
import type { Category } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/field'
import { Icon } from '@/ui/icon'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CategoryForm } from './category-form'
import './categories.css'

/** The categories in their three groups, to add, change, hide and delete. */
export function CategoriesCard() {
  const { t } = useI18n()
  const { ledger: { categories } } = useSite() // prettier-ignore
  const [isListOpen, setListOpen] = useState(true)
  const [opened, setOpened] = useState<{ category: Category | null; nth: number } | null>(null)
  const [done, setDone] = useState('')
  const open = (category: Category | null) => {
    // a form that is opened again starts from what is saved now
    setOpened({ category, nth: (opened?.nth ?? 0) + 1 })
    setDone('')
  }
  const close = (message = '') => {
    setOpened(null)
    setDone(message)
  }
  const isAdding = opened !== null && !opened.category
  const of = (group: string) => categories.filter((c) => (c.necessity ?? 'income') === group)
  const count = { wants: of('want').length, needs: of('need').length, income: of('income').length }

  return (
    <section id="categories" className="card is-roomy categories">
      <div className="row">
        <div><h2>{t('Categories')}</h2><p className="sub">{t('What each one covers. Change anything and every page follows right away.')}</p></div>
        <div className="category-tools">
          <button type="button" className="button" aria-expanded={isListOpen} aria-controls="category-list" onClick={() => setListOpen(!isListOpen)}>{isListOpen ? t('Hide categories') : t('Show categories')}</button>
          <button type="button" className="button" aria-expanded={isAdding} onClick={() => (isAdding ? close() : open(null))}><Icon name="plus" />{t('Add category')}</button>
        </div>
      </div>
      {opened && <CategoryForm key={opened.nth} category={opened.category} onDone={close} />}
      <p role="status" className={cx(done && 'done-note')}>{done}</p>
      {isListOpen ? (
        <div id="category-list" className="category-columns">
          <Group title={t('Needs')} text={t('You have to pay it to get through the month.')} categories={of('need')} onEdit={open} />
          <Group title={t('Wants')} text={t('Nice to have. You could skip or delay it.')} categories={of('want')} onEdit={open} />
          <Group title={t('Income')} text={t('Money that comes in and is yours to keep.')} categories={of('income')} onEdit={open} />
        </div>
      ) : (
        <p className="sub">{t('{wants} wants, {needs} needs and {income} kinds of income', count)}</p>
      )}
    </section>
  )
}

function Group({ title, text, categories, onEdit }: { title: string; text: string; categories: Category[]; onEdit: (category: Category) => void }) {
  return (
    <div className="category-group">
      <div className="category-title"><h3>{title}</h3><p className="sub">{text}</p></div>
      <ul className="lines">{categories.map((category) => <CategoryLine key={category.id} category={category} onEdit={() => onEdit(category)} />)}</ul>
    </div>
  )
}

function CategoryLine({ category, onEdit }: { category: Category; onEdit: () => void }) {
  const { t, tName } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const { id, emoji, kind, is_hidden } = category
  const name = tName(category.name)
  const entries = ledger.transactions.filter((entry) => entry.category_id === id).length
  const limit = limitIn(ledger.spending_limits, id, periodOf(today, ledger.profile.month_start_day).month)
  const count = entries === 1 ? t('1 entry') : t('{count} entries', { count: entries })

  return (
    <li className={cx(is_hidden && 'is-hidden')}>
      <span className="category-emoji emoji" aria-hidden>{emoji}</span>
      <div className="category-name">
        <b>{name}</b>
        <small className="sub">{kind === 'income' ? count : limit ? t('{entries}, limit {limit}', { entries: count, limit: baht(limit) }) : t('{entries}, no limit', { entries: count })}</small>
      </div>
      <div className="main">
        {category.description ? tName(category.description) : <span className="sub">{t('No description yet.')}</span>}
        <FormError>{problem()}</FormError>
      </div>
      <div className="category-buttons">
        {is_hidden && <button type="button" className="button" disabled={isSaving} aria-label={t('Show {name} in forms again', { name })} onClick={() => save('hideCategory', { id, hide: false })}>{t('Show')}</button>}
        <button type="button" className="button" aria-label={t('Edit {name}', { name })} onClick={onEdit}>{t('Edit')}</button>
      </div>
    </li>
  )
}
