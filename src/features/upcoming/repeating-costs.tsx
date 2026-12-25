'use client'

import { useState } from 'react'
import { nameKey, repeatingCosts, type RepeatingCost } from '@/domain/calendar/repeats'
import { bahtTyped } from '@/domain/money'
import { PLAN_NAME_LENGTH } from '@/domain/calendar/plans'
import { mainAccount } from '@/domain/ledger/accounts'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/controls/field'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

/** What was decided about a cost while this page is open, so it can still be taken back. `bill` is empty for a cost that is not regular. */
type Decided = { cost: RepeatingCost; bill?: number }

/** Costs that came every month so far. Nothing goes on the calendar until the user agrees. */
export function RepeatingCosts() {
  const { t, tName } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const [decided, setDecided] = useState<Decided[]>([])
  const still = decided.filter(({ cost, bill }) => (bill === undefined ? ledger.dismissed_suggestions.some((d) => d.name_key === nameKey(cost.name)) : ledger.bills.some((b) => b.id === bill)))
  const isDecided = (cost: RepeatingCost) => still.some((d) => nameKey(d.cost.name) === nameKey(cost.name))
  const costs = [...repeatingCosts(ledger, today).filter((cost) => !isDecided(cost)), ...still.map((d) => d.cost)].sort((a, b) => b.amount - a.amount || a.entry.id - b.entry.id)

  const add = async (cost: RepeatingCost) => {
    const account = ledger.accounts.find((a) => a.id === cost.entry.account_id && !a.removed_at) ?? mainAccount(ledger.accounts)!
    const saved = await save('addBill', { name: cost.name.trim().slice(0, PLAN_NAME_LENGTH), amount: bahtTyped(cost.amount), dueDay: cost.day, accountId: account.id, categoryId: cost.entry.category_id!, lastEntry: cost.entry.id })
    if (saved) setDecided([...still, { cost, bill: saved.bills.at(-1)!.id }])
  }
  const dismiss = async (cost: RepeatingCost) => {
    if (await save('dismissSuggestion', { name: cost.name })) setDecided([...still, { cost }])
  }
  const undo = ({ cost, bill }: Decided) => (bill === undefined ? save('restoreSuggestion', { name: cost.name }) : save('removeBill', { id: bill }))

  return (
    <section className="card repeating-costs">
      <h2>{t('Costs that repeat')}</h2>
      <p className="sub note">{t('Found in your entries. Add one to see it on the calendar and get a reminder.')}</p>
      <ul className="lines">
        {costs.map((cost) => {
          const done = still.find((d) => nameKey(d.cost.name) === nameKey(cost.name))
          const name = tName(cost.name)
          const category = ledger.categories.find((c) => c.id === cost.entry.category_id)
          return (
            <li key={nameKey(cost.name)}>
              <span className={cx('emoji-dot', category?.necessity === 'want' && 'is-want')} aria-hidden>{category?.emoji}</span>
              <span className="main">
                <b>{name}</b>
                <small className="sub" aria-live="polite">
                  {!done ? t('Around day {day}, {count} months in a row.', { day: cost.day, count: cost.months }) : done.bill === undefined ? t('Marked as not regular.') : t('On your calendar, every month on day {day}.', { day: cost.day })}
                </small>
              </span>
              <span className="amount">{bahtOf(cost.amount)}</span>
              <span className="repeat-buttons">
                {done ? (
                  <button type="button" className="button" disabled={isSaving} aria-label={t('Undo {name}', { name })} onClick={() => undo(done)}>{t('Undo')}</button>
                ) : (
                  <>
                    <button type="button" className="button" disabled={isSaving} aria-label={t('{name} is not a regular cost', { name })} onClick={() => dismiss(cost)}>{t('Not a regular cost')}</button>
                    <button type="button" className="button is-primary" disabled={isSaving} aria-label={t('Add to calendar: {name}', { name })} onClick={() => add(cost)}>{t('Add to calendar')}</button>
                  </>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      <FormError>{problem()}</FormError>
      <p className="sub note card-total">{costs.length ? t('It needs the same name, a similar amount and a similar day for at least 3 months. More months make it more exact.') : t('Nothing yet. It needs at least 3 months of entries.')}</p>
    </section>
  )
}
