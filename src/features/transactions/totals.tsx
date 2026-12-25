'use client'

import type { EntryFilter, EntryList } from '@/domain/ledger/entry-list'
import type { Day } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { rangeText } from '@/i18n/range-text'
import { cx } from '@/ui/cx'
import { countText } from './words'

type Props = { list: EntryList; filter: EntryFilter; onChange: (filter: Partial<EntryFilter>) => void }
const width = (part: number, most: number) => (part ? `${Math.max(1, (part / most) * 100)}%` : 0)

/** What the entries in the list add up to. */
export function ListTotal({ list, filter, days }: Omit<Props, 'onChange'> & { days: { start: Day; end: Day } }) {
  const { t, tName, dates } = useI18n()
  const { kind, week, weeks, isFiltered } = list
  const category = list.categories.find((c) => c.category.id === filter.categoryId)?.category
  const entries = countText(t, list.entries.length)
  return (
    <section className="card is-dark list-total" aria-live="polite">
      <h2>{kind === 'income' ? t('Received') : kind === 'transfer' ? t('Moved between accounts') : category ? t('Spent on {category}', { category: tName(category.name) }) : t('Spent')}</h2>
      <div className="huge">{baht(list.total)}</div>
      <p className="sub">
        {week
          ? t('{entries} in week {number}, {days}.', { entries, number: weeks.indexOf(week) + 1, days: rangeText(t, dates, week) })
          : kind === 'transfer'
            ? t('{entries}. Transfers are not counted as spending.', { entries })
            : isFiltered
              ? t('{entries} with these filters.', { entries })
              : t('{entries} from {days}, with loans and transfers left out of the total.', { entries, days: rangeText(t, dates, days, true) })}
      </p>
    </section>
  )
}

export function WeekTotals({ list: { weeks, week, kind }, onChange }: Omit<Props, 'filter'>) {
  const { t, dates } = useI18n()
  const most = Math.max(1, ...weeks.map((w) => w.total))
  const highest = weeks.findIndex((w) => w.total === most)
  return (
    <section className="card list-weeks">
      <h2>{kind === 'income' ? t('Income by week') : kind === 'transfer' ? t('Transfers by week') : t('Spending by week')}</h2>
      <p className="sub note">{highest >= 0 && weeks.length > 1 ? t('Week {number} is the highest. Choose one to see its entries.', { number: highest + 1 }) : t('Choose one to see only its entries.')}</p>
      <div role="group" aria-label={t('Weeks')} className="total-rows">
        {weeks.map((w, i) => (
          <button key={w.start} type="button" aria-pressed={w === week} onClick={() => onChange({ week: w === week ? null : w.start })}>
            <span className="row"><span><b>{t('Week {number}', { number: i + 1 })}</b> <span className="sub note">({rangeText(t, dates, w)})</span></span><b>{baht(w.total)}</b></span>
            <span className="total-bar" aria-hidden style={{ width: width(w.total, most) }}><i className="is-want" style={{ width: `${(w.want / (w.total || 1)) * 100}%` }} /><i /></span>
          </button>
        ))}
      </div>
      {kind === 'expense' && <p className="legend sub note"><span><i className="dot is-want" />{t('Wants')}</span><span><i className="dot" />{t('Needs')}</span></p>}
    </section>
  )
}

export function CategoryTotals({ list: { categories }, filter, onChange }: Props) {
  const { t, tName } = useI18n()
  const most = Math.max(1, ...categories.map((c) => c.total))
  if (!categories.length) return null
  return (
    <section className="card list-categories">
      <h2>{t('By category')}</h2>
      <p className="sub note">{t('Choose one to see only its entries.')}</p>
      <div className="total-rows">
        {categories.map(({ category, total }) => (
          <button key={category.id} type="button" aria-pressed={category.id === filter.categoryId} onClick={() => onChange({ categoryId: category.id === filter.categoryId ? null : category.id })}>
            <span className="row"><span className="picker-text"><span className="emoji" aria-hidden>{category.emoji}</span><span>{tName(category.name)}</span></span><b>{baht(total)}</b></span>
            <span className="total-bar" aria-hidden style={{ width: width(total, most) }}><i className={cx(category.necessity === 'want' && 'is-want')} /></span>
          </button>
        ))}
      </div>
    </section>
  )
}
