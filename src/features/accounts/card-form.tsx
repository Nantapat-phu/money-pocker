'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { activeAccounts, holdsMoney, mainAccount } from '@/domain/ledger/accounts'
import type { Card } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Field, FieldGroup, FormError } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { CardFace } from './card-deck'
import { COLOUR_NAMES } from './words'

const BILL = 'bill'
type Props = { card?: Card; onDone: () => void; onAdded?: (account: number) => void; /** More to press next to Cancel and Save. */ children?: ReactNode }

/** A card that pays from an account, or a credit card with a monthly bill. Never asks for more than the last four digits. */
export function CardForm({ card, onDone, onAdded, children }: Props) {
  const { t, tName } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  const accounts = activeAccounts(ledger.accounts).filter(holdsMoney)
  const [name, setName] = useState(card?.name ?? '')
  const [last4, setLast4] = useState(card?.last4 ?? '')
  const [paysFrom, setPaysFrom] = useState<number | typeof BILL>(card?.account_id ?? mainAccount(accounts)!.id)
  const [colour, setColour] = useState<Card['colour']>(card?.colour ?? 'black')
  const [billDay, setBillDay] = useState('')
  const isCredit = paysFrom === BILL
  const account = accounts.find((a) => a.id === paysFrom)
  const fact = isCredit
    ? { label: t('Pay by'), value: billDay ? t('Day {day}', { day: billDay }) : t('Monthly bill') }
    : { label: t('Pays from'), value: account ? tName(account.name) : '' }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const saved = isCredit
      ? await save('addCreditCard', { name, last4, billDay })
      : card
        ? await save('editCard', { opened: card, name, last4, colour, accountId: paysFrom })
        : await save('addCard', { name, last4, colour, accountId: paysFrom })
    if (!saved) return
    onAdded?.(isCredit ? saved.accounts.at(-1)!.id : paysFrom)
    onDone()
  }
  return (
    <form className="card-form" onSubmit={submit} noValidate>
      <div>
        <div className="card-preview"><CardFace card={{ name: name.trim() || t('Card name'), last4, colour: isCredit ? 'orange' : colour, fact }} /></div>
        {!isCredit && (
          <fieldset className="card-colours">
            <legend className="sub note">{t('Colour')}</legend>
            {(Object.keys(COLOUR_NAMES) as Card['colour'][]).map((c) => (
              <button key={c} type="button" className={`is-${c}`} aria-label={t(COLOUR_NAMES[c])} aria-pressed={c === colour} onClick={() => setColour(c)} />
            ))}
          </fieldset>
        )}
      </div>
      <div className="card-fields">
        <Field label={t('Card name')} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} error={wrong('name')} autoFocus />
        <Field label={t('Last 4 digits')} value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" error={wrong('last4')} />
        {isCredit && <Field label={t('Bill due on day')} value={billDay} onChange={(e) => setBillDay(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="5" inputMode="numeric" error={wrong('billDay')} />}
        <FieldGroup className="is-wide" label={t('Pays from')} error={wrong('accountId')}>
          {(errorId) => (
            <Picker<number | typeof BILL>
              label={t('Pays from')}
              errorId={errorId}
              value={paysFrom}
              onChange={setPaysFrom}
              options={[...accounts.map((a) => ({ value: a.id, label: tName(a.name) })), ...(card ? [] : [{ value: BILL, label: t('Monthly bill, credit card') } as const])]}
            />
          )}
        </FieldGroup>
      </div>
      <div className="is-wide">
        <p className="sub">{t('We never ask for the full number, expiry date or CVV.')}</p>
        <FormError>{problem('name', 'last4', 'billDay', 'accountId')}</FormError>
        <div className="form-end">
          {children}
          <button type="button" className="button" onClick={onDone}>{t('Cancel')}</button>
          <button className="button is-primary" disabled={isSaving}>{card ? t('Save changes') : t('Save card')}</button>
        </div>
      </div>
    </form>
  )
}
