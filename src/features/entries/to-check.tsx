'use client'

import { AnimatePresence } from 'motion/react'
import type { Transaction } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { FormError } from '@/ui/controls/field'
import { Fold } from '@/ui/fold'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'

const SHOWN = 3
type Props = { opened: Transaction | null; onEdit: (entry: Transaction) => void; onCorrect: (id: number) => void }

/** Entries from Quick add, a few at a time, the newest first. The card is only there while something waits, or went wrong with the last one. Imported ones are checked on the import page. */
export function ToCheck({ opened, onEdit, onCorrect }: Props) {
  const { t, tName, dates } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const waiting = ledger.transactions.filter((e) => e.to_check && e.import_batch_id === null).toSorted((a, b) => b.id - a.id)
  const more = waiting.length - SHOWN

  return (
    <AnimatePresence initial={false}>
      {(waiting.length > 0 || problem()) && (
        <Fold as="div" className="to-check">
          <section className="card is-roomy">
            <h2>{t('To check later')}</h2>
            <p className="sub note">{t('Quick entries wait here. They already count in your totals.')}</p>
            <ul className="lines">
              <AnimatePresence initial={false}>
                {waiting.slice(0, SHOWN).map((entry) => {
                  const category = ledger.categories.find((c) => c.id === entry.category_id)!
                  const account = ledger.accounts.find((a) => a.id === entry.account_id)!
                  return (
                    <Fold key={entry.id} as="li">
                      <div className="row-to-check">
                        <span className={cx('emoji-dot', category.necessity === 'want' && 'is-want')} aria-hidden>{category.emoji}</span>
                        <span className="main">{entry.name}</span>
                        <span className={cx('amount', entry.kind === 'income' && 'is-in')}>{entry.kind === 'income' && '+'}{bahtOf(entry.amount)}</span>
                        <button type="button" className="button" aria-pressed={opened?.id === entry.id} aria-label={t('Edit {name}', { name: entry.name })} onClick={() => onEdit(entry)}>{t('Edit')}</button>
                        <button type="button" className="button" disabled={isSaving} aria-label={t('Correct: {name}', { name: entry.name })} onClick={async () => (await save('markCorrect', { id: entry.id })) && onCorrect(entry.id)}>{t('Correct')}</button>
                        <small className="sub">{tName(category.name)}, {dates.short(entry.happened_on)}, {tName(account.name)}</small>
                      </div>
                    </Fold>
                  )
                })}
              </AnimatePresence>
            </ul>
            <FormError>{problem()}</FormError>
            <p className="sub note" role="status">
              {waiting.length > 0 && (more > 0 ? t('{count} are waiting. {more} more will show here as you go.', { count: waiting.length, more }) : t('Edit opens the form with everything filled in.'))}
            </p>
          </section>
        </Fold>
      )}
    </AnimatePresence>
  )
}
