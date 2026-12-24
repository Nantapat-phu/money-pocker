'use client'

import { useState } from 'react'
import { mainAccount } from '@/domain/accounts'
import { lastRound } from '@/domain/rounds'
import type { Due } from '@/domain/schedule'
import type { Bill, Day, Satang } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { FormError } from '@/ui/field'
import { How } from '@/ui/how'
import { coinsFrom } from '@/ui/motion'
import { RollingNumber } from '@/ui/rolling-number'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { BillDialog } from './bill-dialog'
import { PayDialog } from './pay-dialog'
import { useDueText } from './use-due-text'

type Props = { day: Day; dues: Due[]; until: Day; toPay: Satang }

/** Everything on one day, with a button to pay it or to take the payment back. */
export function DayDues({ day, dues, until, toPay }: Props) {
  const { t, dates } = useI18n()
  const { ledger, today } = useSite()
  const [paying, setPaying] = useState<Due | null>(null)
  const [bill, setBill] = useState<Bill | null>(null)
  const total = t('Still to pay by {date}', { date: dates.short(until) })
  return (
    <>
    <section className="card is-dark day-dues">
      <h2 className="sub" aria-live="polite">{day === today ? t('Today, {date}', { date: dates.long(day) }) : dates.long(day)}</h2>
      <div>
        {dues.map((due) => (
          <OneDue key={`${due.kind} ${due.id} ${due.status} ${due.entry_id}`} due={due} onPay={() => setPaying(due)} onEdit={due.kind === 'bill' ? () => setBill(ledger.bills.find((b) => b.id === due.id)!) : undefined} />
        ))}
        {!dues.length && <p className="lead">{t('Nothing due. Choose a marked day to see what it is for.')}</p>}
      </div>
      <div className="row card-total">
        <span>{total}<How of={total}><p>{t('Everything until {date} that is not paid yet, also what is overdue. A shared subscription counts with your share only, and money that comes in is not taken off.', { date: dates.long(until) })}</p></How></span>
        <b><RollingNumber value={toPay} format={bahtOf} /></b>
      </div>
    </section>
      {paying && <PayDialog due={paying} onClose={() => setPaying(null)} />}
      {bill && <BillDialog bill={bill} onClose={() => setBill(null)} />}
    </>
  )
}

function OneDue({ due, onPay, onEdit }: { due: Due; onPay: () => void; onEdit?: () => void }) {
  const { t, dates } = useI18n()
  const { ledger } = useSite()
  const { save, isSaving, problem } = useSave()
  const { name, detail } = useDueText()(due)
  const { kind, id, day, amount, isIncome, status } = due
  const pay = async (button: HTMLElement) => {
    // the bill of a card is always all of it, from the main account
    if (kind !== 'card') return onPay()
    const coins = coinsFrom(button)
    if (await save('payCreditCard', { id, owed: amount!, from: mainAccount(ledger.accounts)!.id })) coins(12)
  }
  const undo = () => (kind === 'subscription' ? save('undoSubscriptionPayment', { id, dueOn: day }) : save('deleteEntry', { id: due.entry_id! }))
  const isPaid = status === 'paid'
  const isOlder = isPaid && kind === 'subscription' && day !== lastRound(ledger, id)
  return (
    <article>
      <h3>{name}</h3>
      {amount !== null && <p className="huge">{isIncome && '+'}{bahtOf(amount)}</p>}
      {status !== 'due' && kind !== 'payday' && <p><span className={status === 'overdue' ? 'pill is-near' : 'pill is-good'}>{status === 'overdue' ? t('Overdue') : isIncome ? t('Received') : t('Paid')}</span></p>}
      <FormError>{problem()}</FormError>
      {kind !== 'payday' && (
        <div>
          {isOlder ? (
            <p className="sub note">{t('To take this back, delete it in Transactions.')}</p>
          ) : isPaid ? (
            <button type="button" className="button" disabled={isSaving} aria-label={t('Undo payment: {name}', { name })} onClick={undo}>{t('Undo')}</button>
          ) : due.isNext ? (
            <button type="button" className="button" disabled={isSaving} aria-label={isIncome ? t('Mark as received: {name}', { name }) : t('Mark as paid: {name}', { name })} onClick={(e) => pay(e.currentTarget)}>{isIncome ? t('Mark as received') : t('Mark as paid')}</button>
          ) : (
            <p className="sub note">{t('There is an earlier one to pay first.')}</p>
          )}
          {onEdit && <button type="button" className="button is-ghost" aria-label={t('Edit {name}', { name })} onClick={onEdit}>{t('Edit')}</button>}
        </div>
      )}
      {detail && <p className="sub">{detail}</p>}
      <span className="sr-only">{dates.long(day)}</span>
    </article>
  )
}
