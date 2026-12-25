import type { Change } from '../changes'
import { msg, refuseIf } from '../errors'
import { loanStates } from '../ledger/loans'
import type { Day, Ledger } from '../types'

/** The due date of the last payment of a subscription. */
export const lastRound = ({ transactions, loans }: Pick<Ledger, 'transactions' | 'loans'>, id: number): Day | null =>
  [...transactions.filter((e) => e.subscription_id === id).map((e) => e.due_on), ...loans.filter((l) => l.subscription_id === id).map((l) => l.subscription_due_on)]
    .filter((day) => day !== null).sort().at(-1) ?? null // prettier-ignore

/** Takes back one payment of a subscription: the user's own share, what friends owe for it, and the next due date when it was the last one. */
export function undoRound(ledger: Ledger, id: number, dueOn: Day): Change[] {
  const entries = ledger.transactions.filter((e) => e.subscription_id === id)
  const shares = loanStates(ledger).filter(({ loan }) => loan.subscription_id === id)
  const inRound = shares.filter(({ loan }) => loan.subscription_due_on === dueOn)
  const repaid = inRound.find(({ repayments }) => repayments.length > 0)
  refuseIf(Boolean(repaid), msg('{person} already paid back a share of this. Delete that repayment first.'), { person: repaid?.loan.person ?? '' })

  const isLast = (lastRound(ledger, id) ?? dueOn) <= dueOn
  const plan = ledger.subscriptions.find((s) => s.id === id)
  return [
    ...entries.filter((e) => e.due_on === dueOn).map((e): Change => ({ op: 'delete', table: 'transactions', match: { id: e.id }, count: 1 })),
    ...inRound.map(({ loan }): Change => ({ op: 'delete', table: 'loans', match: { id: loan.id }, count: 1 })),
    ...(isLast && plan ? [{ op: 'update', table: 'subscriptions', match: { id, next_due_on: plan.next_due_on }, set: { next_due_on: dueOn }, count: 1 } satisfies Change] : []),
  ]
}
