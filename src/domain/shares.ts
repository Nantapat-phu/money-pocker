import { msg, refuseIf } from './errors'
import { bahtOf, sum } from './money'
import type { Satang, SubscriptionMember } from './types'

/** Splits a price. Friends without a set share split the rest evenly with the user, who takes the odd satang. */
export function splitPrice<T extends Pick<SubscriptionMember, 'person' | 'share_amount'>>(price: Satang, members: T[]) {
  const set = sum(members, (m) => m.share_amount ?? 0)
  refuseIf(set > price, msg('The shares are {amount} above the price.'), { amount: bahtOf(set - price) })
  const equal = Math.floor((price - set) / (members.filter((m) => m.share_amount === null).length + 1))
  const friends = members.map((m) => ({ ...m, share: m.share_amount ?? equal }))
  return { friends, own: price - sum(friends, (f) => f.share) }
}
