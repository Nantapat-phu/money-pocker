'use client'

import { useState } from 'react'
import { holdsMoney, mainAccount } from '@/domain/accounts'
import { loanStates } from '@/domain/loans'
import { bahtTyped, sum } from '@/domain/money'
import { membersOf, sharedPlanOf, splitOf } from '@/domain/plans'
import { lastRound } from '@/domain/rounds'
import { ownShare } from '@/domain/schedule'
import type { Subscription } from '@/domain/types'
import { bahtOf } from '@/i18n/format'
import { useI18n } from '@/i18n/provider'
import { FormError } from '@/ui/field'
import { Icon } from '@/ui/icon'
import { throwCoinsFrom } from '@/ui/motion'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { SubscriptionForm } from './subscription-form'

/** Every subscription, who shares it, and who still has to pay for the last round. */
export function SubscriptionsCard() {
  const { t, dates } = useI18n()
  const { ledger } = useSite()
  const [open, setOpen] = useState<number | 'new' | null>(null)
  const plans = ledger.subscriptions
  return (
    <section className="card subscriptions" style={{ '--span': 7 }}>
      <div className="row">
        <h2>{t('Subscriptions')}</h2>
        <button type="button" className="button" aria-expanded={open === 'new'} onClick={() => setOpen(open === 'new' ? null : 'new')}><Icon name="plus" />{t('Add subscription')}</button>
      </div>
      {open === 'new' && <SubscriptionForm onDone={() => setOpen(null)} />}
      {plans.length ? (
        <ul className="lines">
          {plans.map((plan) => {
            const friends = membersOf(plan.id, ledger).length
            const about = { price: bahtOf(plan.price), date: dates.short(plan.next_due_on), count: friends + 1 }
            if (open === plan.id) return <li key={plan.id} className="is-open"><SubscriptionForm plan={plan} onDone={() => setOpen(null)} /></li>
            return (
              <li key={plan.id}>
                <span className="main"><b>{plan.name}</b><small className="sub">{friends ? t('{price} on {date}, split in {count}', about) : t('{price} on {date}, only you', about)}</small></span>
                {friends > 0 && <FriendShares plan={plan} />}
                <span className="amount">{bahtOf(ownShare(plan, ledger))}</span>
                <button type="button" className="button" aria-label={t('Edit {name}', { name: plan.name })} onClick={() => setOpen(plan.id)}>{t('Edit')}</button>
              </li>
            )
          })}
        </ul>
      ) : (
        open !== 'new' && <p className="sub">{t('Add what you pay for every month, and who shares it with you.')}</p>
      )}
      {plans.length > 0 && <p className="row card-total"><span className="sub">{t('Your share each month')}</span><b>{bahtOf(sum(plans, (plan) => ownShare(plan, ledger)))}</b></p>}
    </section>
  )
}

/** Who paid for the last round. Pressing a friend who owes records the money, pressing again the same day takes it back. */
function FriendShares({ plan }: { plan: Subscription }) {
  const { t } = useI18n()
  const { ledger, today } = useSite()
  const { save, isSaving, problem } = useSave()
  const shares = loanStates(ledger).filter(({ loan }) => loan.subscription_id === plan.id)
  const round = lastRound(ledger, plan.id)
  const own = ledger.transactions.find((e) => e.subscription_id === plan.id && e.due_on === round)
  // they paid their part themselves when only the user's share was paid and nobody owes anything
  const paidThemselves = own !== undefined && sharedPlanOf(own.name) !== null && !shares.some((s) => s.loan.subscription_due_on === round)
  // friends do not pay into a credit card
  const account = ledger.accounts.find((a) => a.id === plan.account_id && !a.removed_at && holdsMoney(a)) ?? mainAccount(ledger.accounts)!

  return (
    <span className="friend-shares">
      {splitOf(plan, ledger).friends.map(({ id, person, share }) => {
        const state = shares.find(({ loan }) => loan.person === person && loan.subscription_due_on === round)
        if (state && state.left > 0)
          return (
            <button key={id} type="button" className="pill is-near" disabled={isSaving} aria-label={t('{person} owes {amount}. Mark as paid', { person, amount: bahtOf(state.left) })} onClick={async (e) => {
              const button = e.currentTarget
              if (await save('repayLoan', { id: state.loan.id, amount: bahtTyped(state.left), accountId: account.id, day: today })) throwCoinsFrom(button, 8)
            }}>{t('{person} owes {amount}', { person, amount: bahtOf(state.left) })}</button>
          ) // prettier-ignore
        const last = state?.repayments.at(-1)
        if (last?.happened_on === today)
          return <button key={id} type="button" className="pill is-good" disabled={isSaving} aria-label={t('{person} paid. Undo', { person })} onClick={() => save('deleteEntry', { id: last.id })}>{t('{person} paid', { person })}</button>
        if (state || paidThemselves) return <span key={id} className="pill is-good">{t('{person} paid', { person })}</span>
        return <span key={id} className="pill">{t('{person}, {amount}', { person, amount: bahtOf(share) })}</span>
      })}
      <FormError>{problem()}</FormError>
    </span>
  )
}
