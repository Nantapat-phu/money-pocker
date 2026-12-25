'use client'

import { useState } from 'react'
import { addMonths, dayIn } from '@/domain/dates'
import { paymentsLeft, paymentsMade } from '@/domain/calendar/schedule'
import type { Installment } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { cx } from '@/ui/cx'
import { HowTitle } from '@/ui/controls/how'
import { Icon } from '@/ui/icon'
import { useSite } from '../site/site-provider'
import { InstallmentForm } from './installment-form'

/** What is bought in parts, with a block for every payment. */
export function InstallmentsCard() {
  const { t } = useI18n()
  const { ledger } = useSite()
  const [open, setOpen] = useState<number | 'new' | null>(null)
  const plans = ledger.installments
  return (
    <section className="card installments">
      <div className="row">
        <HowTitle title={t('Installments')}><p>{t('What is left is the number of payments still to make, times the amount of each.')}</p></HowTitle>
        <button type="button" className="button" aria-expanded={open === 'new'} onClick={() => setOpen(open === 'new' ? null : 'new')}><Icon name="plus" />{t('Add installment')}</button>
      </div>
      {open === 'new' && <InstallmentForm onDone={() => setOpen(null)} />}
      {plans.map((plan) => (open === plan.id ? <InstallmentForm key={plan.id} plan={plan} onDone={() => setOpen(null)} /> : <Payments key={plan.id} plan={plan} onEdit={() => setOpen(plan.id)} />))}
      {!plans.length && open !== 'new' && <p className="sub">{t('Add something you pay for in parts, and see when it ends.')}</p>}
    </section>
  )
}

function Payments({ plan, onEdit }: { plan: Installment; onEdit: () => void }) {
  const { t, dates } = useI18n()
  const { ledger } = useSite()
  const [made, left, count] = [paymentsMade(plan, ledger), paymentsLeft(plan, ledger), plan.payment_count]
  const last = dayIn(addMonths(plan.first_month, count - plan.paid_before - 1), plan.due_day)
  const numbers = { made, count, amount: bahtOf(plan.payment_amount) }
  return (
    <div className="installment">
      <div className="row">
        <div><h3>{plan.name}</h3><p className="big">{left > 0 ? t('{amount} left', { amount: bahtOf(left * plan.payment_amount) }) : t('Finished')}</p></div>
        <button type="button" className="button" aria-label={t('Edit {name}', { name: plan.name })} onClick={onEdit}>{t('Edit')}</button>
      </div>
      <div className={cx('payment-blocks', count > 24 && 'is-many')} style={{ '--count': count }} aria-hidden>
        {Array.from({ length: count }, (_, i) => <i key={i} className={cx(i < made && 'is-paid', i === made && 'is-next')} />)}
      </div>
      <p className="sub">{left > 0 ? t('{made} of {count} paid at {amount} each. The last one is on {date}.', { ...numbers, date: dates.longYear(last) }) : t('All {count} payments of {amount} are made.', numbers)}</p>
    </div>
  )
}
