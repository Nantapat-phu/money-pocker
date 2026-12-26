'use client'

import { useState } from 'react'
import type { Due } from '@/domain/calendar/schedule'
import type { Bill, Installment, Ledger, Subscription } from '@/domain/types'
import { useI18n } from '@/i18n/provider'
import { Dialog } from '@/ui/controls/dialog'
import { BillDialog } from './bill-dialog'
import { InstallmentForm } from './installment-form'
import { RemovePlan } from './remove-plan'
import { SubscriptionForm } from './subscription-form'

/** What a day on the calendar comes from, when it can be changed here. */
export type PlanDue = { kind: 'subscription'; plan: Subscription } | { kind: 'installment'; plan: Installment } | { kind: 'bill'; plan: Bill }

export function planOf({ kind, id }: Due, ledger: Ledger): PlanDue | undefined {
  const find = <P extends { id: number }>(plans: P[]) => plans.find((plan) => plan.id === id)
  if (kind === 'subscription') {
    const plan = find(ledger.subscriptions)
    return plan && { kind, plan }
  }
  if (kind === 'installment') {
    const plan = find(ledger.installments)
    return plan && { kind, plan }
  }
  if (kind === 'bill') {
    const plan = find(ledger.bills)
    return plan && { kind, plan }
  }
}

/** Changes a plan from the day it is due on, in the same form as in its own card. */
export function PlanDialog({ due, onClose }: { due: PlanDue; onClose: () => void }) {
  const { t } = useI18n()
  const [isRemoving, setRemoving] = useState(false)
  const ask = () => setRemoving(true)
  if (due.kind === 'bill') return <BillDialog bill={due.plan} onClose={onClose} />
  return (
    <>
      <Dialog title={t('Edit {name}', { name: due.plan.name })} isAway={isRemoving} onClose={onClose}>
        {(close) => (due.kind === 'subscription' ? <SubscriptionForm plan={due.plan} onDone={close} onRemove={ask} /> : <InstallmentForm plan={due.plan} onDone={close} onRemove={ask} />)}
      </Dialog>
      {isRemoving && <RemovePlan command={due.kind === 'subscription' ? 'removeSubscription' : 'removeInstallment'} plan={due.plan} onClose={() => setRemoving(false)} onRemoved={onClose} />}
    </>
  )
}
