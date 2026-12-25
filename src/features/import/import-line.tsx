import type { ReactNode } from 'react'
import type { Category, Satang } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'

type Props = {
  name: string
  kind: Category['kind'] | 'transfer'
  amount: Satang
  /** Nothing for an entry that was changed to a transfer. */
  categoryId: number | null
  onCategory: (id: number) => unknown
  /** Its category is being changed somewhere else. */
  isFixed?: boolean
  isUnsure: boolean
  about: string
  /** What the user wrote about it. */
  note?: string | null
  /** Before the picture. */
  tick?: ReactNode
  /** Under the text. */
  notes?: string[]
  /** After the amount. */
  end?: ReactNode
}
/** One entry of a file, with a category that can be changed. */
export function ImportLine({ name, kind, amount, categoryId, onCategory, isFixed, isUnsure, about, note, tick, notes = [], end }: Props) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const category = ledger.categories.find((c) => c.id === categoryId)
  const choices = ledger.categories.filter((c) => c.kind === kind && (!c.is_hidden || c.id === categoryId))
  return (
    <li className={cx('import-line', Boolean(tick) && 'has-tick', Boolean(end) && 'has-end')}>
      {tick}
      <span className={cx('emoji-dot', category?.necessity === 'want' && 'is-want')} aria-hidden>{category?.emoji ?? '💸'}</span>
      <span className="main">
        <span className="about">
          <b>{name}</b> {isUnsure && <span className="pill is-near">{t('Not sure')}</span>}
          <small className="sub">{about}</small>
          {notes.map((said) => <small key={said} className="import-note">{said}</small>)}
        </span>
        {note && <small className="import-memo">{note}</small>}
      </span>
      {categoryId !== null && <Picker label={t('Category for {name}', { name })} value={categoryId} disabled={isFixed} onChange={onCategory} options={choices.map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))} />}
      <span className={cx('amount', kind === 'income' && 'is-in')}>{kind === 'income' && '+'}{bahtOf(amount)}</span>
      {end}
    </li>
  )
}
