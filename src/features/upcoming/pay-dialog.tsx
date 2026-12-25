'use client'

import { useState, type SubmitEvent } from 'react'
import { bahtTyped, typedAmount } from '@/domain/money'
import { nextDueAfter, splitOf } from '@/domain/calendar/plans'
import { paymentsLeft, type Due } from '@/domain/calendar/schedule'
import type { Day } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { joinList } from '@/i18n/join'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { Field, FormError } from '@/ui/controls/field'
import { coinsFrom } from '@/ui/motion'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { DayField, PaidFromField } from './plan-fields'
import { useDueText } from './use-due-text'
import { usePaidFrom } from './use-plan-form'

const PLANS = { subscription: 'subscriptions', installment: 'installments', bill: 'bills' } as const

/** Asks when and from where something was paid, and says what that changes. Nothing is paid before it is confirmed. */
export function PayDialog({ due, onClose }: { due: Due; onClose: () => void }) {
  const { t, dates } = useI18n()
  const site = useSite()
  const { save, isSaving, wrong, problem } = useSave()
  // stays as it was opened, also when it is paid or removed on another device in the meantime
  const [{ ledger, today }] = useState(site)
  const [{ kind, id, day: dueOn, amount: asked, isIncome }] = useState(due)
  const dueText = useDueText()
  const [{ name }] = useState(() => dueText(due))
  const [day, setDay] = useState<Day>(today)
  const [amount, setAmount] = useState(bahtTyped(asked!))
  const plan = kind in PLANS ? ledger[PLANS[kind as keyof typeof PLANS]].find((p) => p.id === id) : undefined
  const paidFrom = usePaidFrom(plan)
  const canDiffer = kind === 'bill' || kind === 'loan'

  const pay = () => {
    const input = { id, dueOn, day, accountId: paidFrom.accountId }
    if (kind === 'subscription') return save('paySubscription', { ...input, share: asked! })
    if (kind === 'installment') return save('payInstallment', { ...input, amount: asked! })
    if (kind === 'bill') return save('payBill', { ...input, amount })
    return save('repayLoan', { ...input, amount })
  }
  const notes = () => {
    if (kind === 'loan') return typedAmount(amount) < asked! ? t('{amount} is left after this.', { amount: bahtOf(asked! - typedAmount(amount)) }) : t('Nothing is left after this.')
    if (kind === 'installment') {
      const left = paymentsLeft(ledger.installments.find((p) => p.id === id)!, ledger) - 1
      return left ? t('{count} payments and {amount} are left after this.', { count: left, amount: bahtOf(left * asked!) }) : t('This is the last one.')
    }
    if (kind !== 'subscription') return null
    const shared = ledger.subscriptions.find((s) => s.id === id)!
    const friends = splitOf(shared, ledger).friends.filter((f) => f.share)
    const owed = joinList(t, friends.map((f) => `${f.person} ${bahtOf(f.share)}`))
    return `${friends.length ? `${t('{price} leaves the account, and {share} of it is your spending.', { price: bahtOf(shared.price), share: bahtOf(asked!) })} ${t('This goes to Borrow and lend: {list}.', { list: owed })} ` : ''}${t('The next payment is on {date}.', { date: dates.long(nextDueAfter(day, dueOn)) })}`
  }
  return (
    <Dialog title={kind === 'loan' ? name : t('Pay {name}', { name })} onClose={onClose}>
      {(close) => (
        <form
          className="pay-form"
          noValidate
          onSubmit={async (event: SubmitEvent<HTMLFormElement>) => {
            event.preventDefault()
            const coins = coinsFrom(event.currentTarget.querySelector('.is-primary')!)
            if (!(await pay())) return
            coins(14)
            close()
          }}
        >
          <p className="sub">{t('Due on {date}', { date: dates.long(dueOn) })}</p>
          {!canDiffer && <p className="big">{bahtOf(asked!)}</p>}
          <div className="form-grid">
            {canDiffer && <Field label={t('Amount in baht')} value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" maxLength={20} error={wrong('amount')} autoFocus />}
            <DayField label={isIncome ? t('Received on') : t('Paid on')} value={day} onChange={setDay} max={today} error={wrong('day')} />
            <PaidFromField paidFrom={paidFrom} label={isIncome ? t('Received in') : t('Paid from')} wrong={wrong} />
          </div>
          <p className="form-note" aria-live="polite">{notes()}</p>
          <FormError>{problem('amount', 'day', 'accountId')}</FormError>
          <div className="form-end">
            <button type="button" className="button" onClick={close}>{t('Cancel')}</button>
            <button className="button is-primary" disabled={isSaving}>{isIncome ? t('Mark as received') : t('Mark as paid')}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
