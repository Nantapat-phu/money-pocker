'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { entriesIn, spendingByCategory } from '@/domain/ledger/ledger'
import { limitIn } from '@/domain/insights/limits'
import { periodOf } from '@/domain/periods'
import type { Category, Transaction } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { How } from '@/ui/controls/how'
import { useSite } from '../site/site-provider'

type Props = { kind: Category['kind']; value: number | null; opened: Transaction | null; onChange: (id: number) => void; error?: string }

/** The categories as tiles that also say what is left of each limit this month. */
export function CategoryGrid({ kind, value, opened, onChange, error }: Props) {
  const { t, tName } = useI18n()
  const { base, ledger, today } = useSite()
  const month = periodOf(today, ledger.profile.month_start_day)
  const spent = useMemo(() => spendingByCategory(entriesIn(ledger.transactions, month)), [ledger.transactions, month.start]) // eslint-disable-line react-hooks/exhaustive-deps
  const isOffered = (c: Category) => c.kind === kind && (!c.is_hidden || c.id === opened?.category_id)
  const offered = ledger.categories.filter(isOffered)
  const tiles = kind === 'income' ? offered : [...offered.filter((c) => c.necessity === 'need'), ...offered.filter((c) => c.necessity === 'want')]

  const state = ({ id }: Category) => {
    if (kind === 'income') return t('Income')
    const [used, limit] = [spent.get(id) ?? 0, limitIn(ledger.spending_limits, id, month.month)]
    if (!limit) return t('{amount} spent', { amount: baht(used) })
    return used > limit ? t('{amount} over', { amount: baht(used - limit) }) : t('{amount} left', { amount: baht(limit - used) })
  }
  return (
    <fieldset className="category-choice" aria-labelledby="category-title">
      <legend>
        <span id="category-title">{t('Category')}</span>
        <How of={t('Category')} label={t('How the category is guessed')}><p>{t('It is guessed from the name and from your earlier entries. Guesses and amount checks get more accurate after about 3 months.')}</p></How>
      </legend>
      <Link className="note" href={`${base}/settings`}>{t('Edit categories')}</Link>
      <div className="category-tiles">
        {tiles.map((category) => (
          <button key={category.id} type="button" aria-pressed={category.id === value} onClick={() => onChange(category.id)}>
            <span><span className="emoji" aria-hidden>{category.emoji}</span><b>{tName(category.name)}</b></span>
            <small>
              {category.necessity && <i className={cx('dot', category.necessity === 'want' && 'is-want')} />}
              {category.necessity && <span className="sr-only">{category.necessity === 'want' ? t('Want') : t('Need')}, </span>}
              {state(category)}
            </small>
          </button>
        ))}
      </div>
      {error && <p className="form-error">{error}</p>}
      {kind === 'expense' && (
        <p className="legend note sub"><span><i className="dot" />{t('Need, you have to pay it')}</span><span><i className="dot is-want" />{t('Want, it can wait')}</span></p>
      )}
    </fieldset>
  )
}
