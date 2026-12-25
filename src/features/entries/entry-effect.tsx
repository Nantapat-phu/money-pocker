'use client'

import type { Effect } from '@/domain/ledger/entry-effect'
import { typedAmount } from '@/domain/money'
import type { Transaction } from '@/domain/types'
import { baht } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { useSite } from '../site/site-provider'
import type { EntryForm } from './use-entry-form'

type Props = { form: EntryForm; effect: Effect; opened: Transaction | null; isDone: boolean; /** Shown in place of everything else. */ dayNote: string | null }

/** What the entry does to the month, before and after it is saved. */
export function EntryEffect({ form, effect, opened, isDone, dayNote }: Props) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const { isThisMonth, limit, spent, spentBefore, balance, saving } = effect
  const category = tName(ledger.categories.find((c) => c.id === form.categoryId)?.name ?? '')
  const amount = typedAmount(form.amount)
  const isLimit = !dayNote && form.kind === 'expense' && Boolean(category) && isThisMonth && limit !== null
  const isOver = isLimit && spent > limit

  const about = () => {
    if (form.kind === 'transfer') {
      if (form.accountId === form.toAccountId) return t('Choose two different accounts.')
      if (isDone) return t('Saved.')
      if (opened?.kind === 'expense') return t('This becomes a transfer, so it no longer counts as spending.')
      if (opened?.kind === 'income') return t('This becomes a transfer, so it no longer counts as income.')
      return t('Moves money between your own accounts. Your balance stays the same.')
    }
    if (!isThisMonth) {
      if (isDone) return t('Saved.')
      const month = dates.month(effect.month)
      if (effect.wasThisMonth && opened?.kind !== 'transfer') return t('This moves from {now} to {month}.', { month, now: dates.month(effect.thisMonth) })
      return form.kind === 'income' ? t('This goes into {month}.', { month }) : t('This goes into {month}. {now} limits stay the same.', { month, now: dates.month(effect.thisMonth) })
    }
    if (form.kind === 'income') return isDone ? t('Saved.') : amount ? t(opened ? '{amount} counts as income this month.' : '{amount} more to use this month.', { amount: baht(amount) }) : t('Enter an amount to see what changes.')
    if (!category) return amount ? t('Choose a category to see what changes.') : t('Enter an amount to see what changes.')
    if (limit === null) return t(isDone ? 'Saved. {category} is at {amount} this month.' : '{category} will be at {amount} this month.', { category, amount: baht(spent) })
    if (isOver) return t(isDone ? 'Saved. {category} is {amount} over its limit.' : '{category} will be {amount} over its limit.', { category, amount: baht(spent - limit) })
    if (spent === limit) return t(isDone ? 'Saved. {category} has nothing left this month.' : '{category} will have nothing left this month.', { category })
    return t(isDone ? 'Saved. {category} has {amount} left this month.' : '{category} will have {amount} left this month.', { category, amount: baht(limit - spent) })
  }
  const part = (used: number) => Math.min(1, used / (limit ?? 1))

  return (
    <section className={cx('card is-roomy entry-effect', isOver ? 'is-orange' : 'is-dark')}>
      <HowTitle title={dayNote ? t('Saved') : isDone ? t('Now') : t('After you save')}>
        <p>{t('The numbers count this entry as if it is saved. Overview shows what the forecast is made of.')}</p>
      </HowTitle>
      <p className="effect-text" aria-live="polite">{dayNote ?? about()}</p>
      {isLimit && (
        <div className="effect-limit">
          <div className="effect-bar" aria-hidden><i style={{ '--part': part(spent) }} /><i style={{ '--part': part(isDone ? spent : spentBefore) }} /></div>
          <p className="row note"><span>{t('{amount} spent', { amount: baht(spent) })}</span><span>{t('Limit {amount}', { amount: baht(limit) })}</span></p>
        </div>
      )}
      <dl>
        <div><dt className="sub note">{t('Balance')}</dt><dd>{baht(balance)}</dd></div>
        <div><dt className="sub note">{t('Forecast saving')}</dt><dd>{baht(saving)}</dd></div>
      </dl>
    </section>
  )
}
