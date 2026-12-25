import type { Change } from '../changes'
import { NOTE_LENGTH } from '../ledger/entries'
import { msg, refuseIf, RuleError } from '../errors'
import { isShare, loanEntryName, loanStates, PERSON_LENGTH, REASON_LENGTH, repayKind, startKind } from '../ledger/loans'
import { bahtOf } from '../money'
import type { Day, Ledger, Loan, Transaction } from '../types'
import { activeAccount, edit, find, GONE, insert } from './find'
import { pastDay, read } from './read'

const stateOf = (ledger: Ledger, id: number) => {
  const loan = find(ledger, 'loans', id)
  return loanStates(ledger).find((state) => state.loan.id === loan.id)!
}
const accountIn = (ledger: Ledger, input: { accountId: number }, opened: Transaction) => {
  const id = read(input).id('accountId')
  return id === opened.account_id ? id : activeAccount(ledger, id, 'accountId').id
}

const dueOnIn = (input: { dueOn?: Day | null }, day: Day) => {
  const due_on = read(input).optionalDay('dueOn')
  refuseIf(due_on !== null && due_on < day, msg('This is before the day of the loan. Choose a later one.'), {}, 'dueOn')
  return due_on
}
/** `reason` and `dueOn` can be left empty. */
export type LoanInput = { person: string; reason: string; amount: string; accountId: number; dueOn?: Day | null }

/** Money lent to a friend, or borrowed from one. It moves money, and is neither spending nor income. */
export function addLoan(ledger: Ledger, input: LoanInput & { direction: Loan['direction']; day: Day }, today: Day): Change[] {
  const form = read(input)
  const happened_on = pastDay(input, today)
  const loan: Omit<Loan, 'id'> = {
    direction: form.oneOf('direction', ['lent', 'borrowed']),
    person: form.text('person', PERSON_LENGTH),
    reason: form.optionalText('reason', REASON_LENGTH),
    due_on: dueOnIn(input, happened_on),
    subscription_id: null,
    subscription_due_on: null,
  }
  const kind = startKind(loan)
  const entry = { happened_on, name: loanEntryName(loan, kind), kind, amount: form.amount('amount'), account_id: activeAccount(ledger, form.id('accountId'), 'accountId').id }
  return [
    { op: 'insert', table: 'loans', rows: [loan], ref: 'loan' },
    { op: 'insert', table: 'transactions', rows: [entry], refs: { loan_id: 'loan' } },
  ]
}
/** Changes a loan together with the entry that started it. Without a `dueOn` its date stays, and without a `note` the note. */
export function editLoan(ledger: Ledger, input: LoanInput & { opened: Loan; start: Transaction; note?: string }): Change[] {
  const { opened, start } = input
  const { total, left, start: now } = stateOf(ledger, opened?.id)
  if (!now || now.id !== start?.id) throw new RuleError(GONE)
  const form = read(input)
  const amount = form.amount('amount')
  refuseIf(amount < total - left, msg('{amount} of this is already paid back, so it cannot be less than that.'), { amount: bahtOf(total - left) }, 'amount')
  const entry = edit('transactions', start, { amount, account_id: accountIn(ledger, input, start), ...form.changedText('note', NOTE_LENGTH) })
  const date = input.dueOn === undefined ? {} : { due_on: dueOnIn(input, start.happened_on) }
  // whose share of a subscription it is was decided there
  if (isShare(opened)) return [entry, ...(input.dueOn === undefined ? [] : [edit('loans', opened, date)])]

  const loan = { person: form.text('person', PERSON_LENGTH), reason: form.optionalText('reason', REASON_LENGTH) }
  const names = (['loan_in', 'loan_out'] as const).map((kind): Change => ({ op: 'update', table: 'transactions', match: { loan_id: opened.id, kind }, set: { name: loanEntryName({ ...opened, ...loan }, kind) } }))
  return [entry, edit('loans', opened, { ...loan, ...date }), ...(loan.person === opened.person ? [] : names)]
}
/** Pays back all of a loan or a part of it, in either direction. */
export function repayLoan(ledger: Ledger, input: { id: number; amount: string; accountId: number; day: Day }, today: Day): Change[] {
  const { loan, left, start } = stateOf(ledger, input.id)
  refuseIf(left <= 0, msg('This is already paid back.'))
  const amount = read(input).amount('amount')
  refuseIf(amount > left, msg('Only {amount} is left. Enter {amount} or less.'), { amount: bahtOf(left) }, 'amount')
  const happened_on = pastDay(input, today)
  refuseIf(start !== undefined && happened_on < start.happened_on, msg('This is before the day of the loan. Choose a later one.'), {}, 'day')
  const kind = repayKind(loan)
  const account_id = activeAccount(ledger, read(input).id('accountId'), 'accountId').id
  return [insert('transactions', { happened_on, name: loanEntryName(loan, kind), kind, amount, account_id, loan_id: loan.id })]
}
export function editRepayment(ledger: Ledger, input: { opened: Transaction; amount: string; accountId: number; note?: string }): Change[] {
  const { opened } = input
  const state = stateOf(ledger, find(ledger, 'transactions', opened?.id).loan_id!)
  const now = state.repayments.find((entry) => entry.id === opened.id)
  if (!now) throw new RuleError(GONE)
  const most = state.left + now.amount
  const form = read(input)
  const amount = form.amount('amount')
  refuseIf(amount > most, msg('Only {amount} was left to pay back.'), { amount: bahtOf(most) }, 'amount')
  return [edit('transactions', opened, { amount, account_id: accountIn(ledger, input, opened), ...form.changedText('note', NOTE_LENGTH) })]
}
