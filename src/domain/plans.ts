import { addMonths } from './dates'
import { fill, msg } from './errors'
import { splitPrice } from './shares'
import type { Day, Ledger, Subscription } from './types'

export const PLAN_NAME_LENGTH = 60
export const MOST_PAYMENTS = 60
export const MOST_FRIENDS = 9

/** Counted from the day it was really paid. A date that is paid early by a month or more has to move on too. */
export function nextDueAfter(paidOn: Day, dueOn: Day): Day {
  let months = 1
  while (addMonths(paidOn, months) <= dueOn) months++
  return addMonths(paidOn, months)
}

export const membersOf = (id: number, { subscription_members }: Pick<Ledger, 'subscription_members'>) => subscription_members.filter((m) => m.subscription_id === id)
export const splitOf = (plan: Subscription, ledger: Pick<Ledger, 'subscription_members'>) => splitPrice(plan.price, membersOf(plan.id, ledger))

/** The entry of a shared plan says that it is only a part of the price. */
export const SHARE_NAME = msg('{name}, your share')
export const shareName = (name: string) => fill(SHARE_NAME, { name })
export const sharedPlanOf = (entryName: string) => /^(.+), your share$/.exec(entryName)?.[1] ?? null
