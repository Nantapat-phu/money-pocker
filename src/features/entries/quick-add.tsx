'use client'

import { useMemo, useRef, useState, type FormEvent } from 'react'
import { visibleOf } from '@/domain/ledger/categories'
import { NAME_LENGTH } from '@/domain/ledger/entries'
import { msg } from '@/domain/errors'
import { bahtTyped } from '@/domain/money'
import { readLine } from '@/domain/reading/read-line'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { Dialog } from '@/ui/controls/dialog'
import { FieldGroup, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { useNameModel } from './use-name-model'

const NOTHING = '–'

/** One line of text becomes an entry. What was understood is shown before it is added. */
export function QuickAdd({ onClose }: { onClose: () => void }) {
  const { t, tName, dates } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem, clear } = useSave()
  const model = useNameModel()
  const [text, setText] = useState('')
  /** It belongs to one name: the next line is about something else. */
  const [picked, setPicked] = useState<{ id: number; name: string } | null>(null)
  const [added, setAdded] = useState<{ name: string; amount: number } | null>(null)
  const box = useRef<HTMLInputElement>(null)

  const line = useMemo(() => readLine(text, ledger, today, model), [text, ledger, today, model])
  const isEmpty = !text.trim()
  const choices = visibleOf(ledger.categories, line.kind)
  const categoryId = choices.find((c) => c.id === picked?.id && line.name === picked.name)?.id ?? line.categoryId
  const isReady = !isEmpty && !line.problem && categoryId !== null
  const isWrong = !isEmpty && !isReady && Boolean(line.name) && Boolean(line.amount || !line.day)

  const type = (value: string) => {
    setText(value)
    setAdded(null)
    clear()
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isReady || isSaving) return
    const { kind, name, accountId } = line
    const amount = line.amount!
    const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
    if (!(await save('addEntry', { kind, name, amount: bahtTyped(amount), categoryId, accountId, day: line.day!, note: '', toCheck: true }))) return
    coins(12)
    // the next line may have been typed in the meantime
    setText((now) => (now === text ? '' : now))
    setPicked(null)
    setAdded({ name, amount })
    box.current?.focus()
  }
  const message = added
    ? t('Added {name}, {amount}. Fix the details whenever you like.', { name: added.name, amount: bahtOf(added.amount) })
    : isEmpty
      ? t('Type it in one line. On a phone you can speak it with the microphone on the keyboard.')
      : line.problem
        ? t(line.problem.message, line.problem.params)
        : isReady
          ? t('Read as shown below. Press Add or Enter.')
          : t('This name has no match. Choose a category, then press Add.')
  const account = ledger.accounts.find((a) => a.id === line.accountId)!

  return (
    <Dialog title={t('Quick add')} onClose={onClose}>
      {(close) => (
        <form className="quick-add" onSubmit={submit} noValidate>
          <label className="field">
            <span>{t('What, how much, when, from where')}</span>
            <input ref={box} className="field-box" value={text} maxLength={NAME_LENGTH + 60} autoComplete="off" autoFocus placeholder={t('coffee 65 yesterday KBank')} aria-describedby="quick-hint" onChange={(e) => type(e.target.value)} />
          </label>
          <p id="quick-hint" className={cx('hint', (added || isReady) && 'is-good', isWrong && 'is-warning')} aria-live="polite">{message}</p>
          <dl>
            <div><dt>{t('Item name')}</dt><dd>{line.name || NOTHING}</dd></div>
            <div><dt>{t('Amount')}</dt><dd>{line.amount ? bahtOf(line.amount) : NOTHING}</dd></div>
            <div><dt>{t(line.kind === 'income' ? msg('Received in') : msg('Paid from'))}</dt><dd>{isEmpty ? NOTHING : tName(account.name)}</dd></div>
            <div><dt>{t('Date')}</dt><dd>{!isEmpty && line.day ? dates.short(line.day) : NOTHING}</dd></div>
          </dl>
          <FieldGroup label={t('Category')}>
            {() => <Picker label={t('Category')} value={categoryId} onChange={(id) => setPicked({ id, name: line.name })} disabled={isEmpty} options={choices.map((c) => ({ value: c.id, label: tName(c.name), emoji: c.emoji }))} />}
          </FieldGroup>
          <FormError>{problem()}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close}>{added ? t('Done') : t('Close')}</button>
            <button className="button is-primary" disabled={!isReady || isSaving}>{t('Add')}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
