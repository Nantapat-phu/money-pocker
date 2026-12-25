import type { Change } from '../changes'
import { msg, refuseIf } from '../errors'
import { loanEntryName, PERSON_LENGTH } from '../ledger/loans'
import { MOST_FRIENDS, membersOf, nextDueAfter, shareName } from '../calendar/plans'
import { lastRound, undoRound } from '../calendar/rounds'
import { splitPrice } from '../calendar/shares'
import type { Day, Ledger, Loan, Satang, Subscription, SubscriptionMember } from '../types'
import { edit, find, GONE, insert, remove } from './find'
import { ALREADY_PAID, expense, PAY_IN_ORDER, paymentIn, planIn, type PayInput, type PlanInput } from './plan-form'
import { read } from './read'

/** `share` left empty is an equal split. */
export type SubscriptionInput = PlanInput & { price: string; nextDueOn: Day; members: { person: string; share: string }[] }

function subscriptionIn(ledger: Ledger, input: SubscriptionInput, kept?: Subscription) {
  const form = read(input)
  const plan = planIn(ledger, input, kept)
  const price = form.amount('price')
  const next_due_on = form.day('nextDueOn')
  const members = form.list('members', MOST_FRIENDS, (member) => ({ person: read(member).text('person', PERSON_LENGTH), share_amount: read(member).optionalAmount('share') }))
  const twice = members.find((m, i) => members.slice(0, i).some((other) => other.person.toLowerCase() === m.person.toLowerCase()))
  refuseIf(Boolean(twice), msg('{person} is in there twice.'), { person: twice?.person ?? '' }, 'members')
  splitPrice(price, members)
  return { values: { ...plan, price, next_due_on }, members }
}

export function addSubscription(ledger: Ledger, input: SubscriptionInput): Change[] {
  const { values, members } = subscriptionIn(ledger, input)
  return [
    { op: 'insert', table: 'subscriptions', rows: [values], ref: 'plan' },
    ...(members.length ? [{ op: 'insert', table: 'subscription_members', rows: members, refs: { subscription_id: 'plan' } } satisfies Change] : []),
  ]
}
export function editSubscription(ledger: Ledger, input: SubscriptionInput & { opened: Subscription; openedMembers: SubscriptionMember[] }): Change[] {
  const { opened, openedMembers } = input
  const { id } = find(ledger, 'subscriptions', opened?.id)
  // the new price is only checked with the shares in the form, so those have to be the saved ones
  const seen = (members: SubscriptionMember[]) => JSON.stringify(members.map((m) => [m.id, m.person, m.share_amount]).sort())
  refuseIf(seen(openedMembers) !== seen(membersOf(id, ledger)), GONE)
  const { values, members } = subscriptionIn(ledger, input, opened)
  const isPaid = (day: Day | null) => day !== null && day >= values.next_due_on
  const paid = ledger.transactions.some((t) => t.subscription_id === id && isPaid(t.due_on)) || ledger.loans.some((l) => l.subscription_id === id && isPaid(l.subscription_due_on))
  refuseIf(paid, msg('The payment of this date is already made. Choose a later one.'), {}, 'nextDueOn')

  const before = (person: string) => openedMembers.find((m) => m.person === person)
  const added = members.filter((m) => !before(m.person))
  return [
    edit('subscriptions', opened, values),
    ...openedMembers.filter((old) => !members.some((m) => m.person === old.person)).map((old) => remove('subscription_members', old.id)),
    ...members.flatMap((m) => {
      const old = before(m.person)
      return old && old.share_amount !== m.share_amount ? [edit('subscription_members', old, { share_amount: m.share_amount })] : []
    }),
    ...(added.length ? [insert('subscription_members', ...added.map((m) => ({ ...m, subscription_id: id })))] : []),
  ]
}
/** What was paid stays, and so does what friends owe. */
export const removeSubscription = (ledger: Ledger, input: { id: number }): Change[] => [remove('subscriptions', find(ledger, 'subscriptions', input.id).id)]

/** The user pays all of it. Their own share is spending, and each friend owes the rest. `share` is the own share they saw. */
export function paySubscription(ledger: Ledger, input: PayInput & { share: Satang }, today: Day): Change[] {
  const plan = find(ledger, 'subscriptions', input.id)
  const { dueOn } = input
  refuseIf(dueOn < plan.next_due_on, ALREADY_PAID)
  refuseIf(dueOn > plan.next_due_on, PAY_IN_ORDER)
  const { friends, own } = splitPrice(plan.price, membersOf(plan.id, ledger))
  refuseIf(own !== input.share, GONE)
  const payment = paymentIn(ledger, input, today)
  return [
    edit('subscriptions', plan, { next_due_on: nextDueAfter(payment.happened_on, dueOn) }),
    ...(own ? expense(ledger, { ...payment, name: friends.length ? shareName(plan.name) : plan.name, amount: own, category_id: plan.category_id, subscription_id: plan.id, due_on: dueOn }) : []),
    ...friends.filter((f) => f.share).flatMap(({ person, share }, i): Change[] => {
      const loan: Omit<Loan, 'id'> = { direction: 'lent', person, reason: plan.name, due_on: null, subscription_id: plan.id, subscription_due_on: dueOn }
      return [
        { op: 'insert', table: 'loans', rows: [loan], ref: `loan ${i}` },
        { op: 'insert', table: 'transactions', rows: [{ ...payment, name: loanEntryName(loan, 'loan_out'), kind: 'loan_out', amount: share }], refs: { loan_id: `loan ${i}` } },
      ]
    }),
  ]
}
export const undoSubscriptionPayment = (ledger: Ledger, input: { id: number; dueOn: Day }): Change[] => {
  const { id } = find(ledger, 'subscriptions', input.id)
  const [dueOn, last] = [read(input).day('dueOn'), lastRound(ledger, id)]
  refuseIf(!last || dueOn > last, GONE)
  // the next date only moves back by one round, so an older month would be left without a payment and without a date
  refuseIf(dueOn < last!, msg('Only the last payment can be taken back here. You can delete this one in Transactions.'))
  return undoRound(ledger, id, dueOn)
}
