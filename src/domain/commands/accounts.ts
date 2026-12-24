import { holdsMoney, mainAccount } from '../accounts'
import type { Change } from '../changes'
import { msg, refuseIf, RuleError } from '../errors'
import { accountBalances } from '../ledger'
import { baht } from '../money'
import type { Account, Card, Day, Ledger, Satang } from '../types'
import { activeAccount, edit, find, insert, remove } from './find'
import { read } from './read'

const DIGITS = /^\d{4}$/

const balanceOf = (ledger: Ledger, id: number): Satang => accountBalances(ledger).get(id) ?? 0

function freeName(ledger: Ledger, input: object, except?: number) {
  const name = read(input).text('name', 40, msg('Enter a name.'))
  const isTaken = ledger.accounts.some((a) => !a.removed_at && a.id !== except && a.name.toLowerCase() === name.toLowerCase())
  refuseIf(isTaken, msg('You already have an account with this name.'), {}, 'name')
  return name
}
function last4In(input: { last4: string }) {
  const digits = String(input.last4 ?? '').trim()
  refuseIf(!DIGITS.test(digits), msg('Enter the last 4 digits only.'), {}, 'last4')
  return digits
}
const billDayIn = (input: object) => read(input).whole('billDay', 1, 31, msg('Enter the day of the month your card bill is due, from 1 to 31.'))
const bankIn = (input: object) => read(input).optionalText('bank', 40)

export type NewAccount = { name: string; kind: string; bank: string; balance: string }
export const addAccount = (ledger: Ledger, input: NewAccount): Change[] => {
  const kind = read(input).oneOf('kind', ['bank', 'e_wallet', 'cash'])
  const balance = String(input.balance ?? '').trim() ? read(input).amount('balance', { allowZero: true }) : 0
  return [insert('accounts', { name: freeName(ledger, input), kind, bank_name: kind === 'cash' ? null : bankIn(input), opening_balance: balance })]
}
export const addCreditCard = (ledger: Ledger, input: { name: string; last4: string; billDay: number | string }): Change[] => [
  insert('accounts', { name: freeName(ledger, input), kind: 'credit_card', last4: last4In(input), bill_day: billDayIn(input) }),
]

type EditedAccount = { opened: Account; name: string; bank: string; last4: string; billDay: number | string | null }
export function editAccount(ledger: Ledger, input: EditedAccount): Change[] {
  const { kind, id } = activeAccount(ledger, input.opened?.id)
  return [
    edit('accounts', input.opened, {
      name: freeName(ledger, input, id),
      bank_name: kind === 'cash' ? null : bankIn(input),
      ...(kind === 'credit_card' && { last4: last4In(input), bill_day: billDayIn(input) }),
    }),
  ]
}
export function makeMain(ledger: Ledger, input: { id: number }): Change[] {
  const account = activeAccount(ledger, input.id)
  refuseIf(!holdsMoney(account), msg('A credit card cannot be the main account.'))
  const main = ledger.accounts.filter((a) => a.is_main)
  return [...main.map((a) => edit('accounts', a, { is_main: false })), edit('accounts', account, { is_main: true })]
}

/** Records the difference between what the site says and what is really there. For a credit card the real number is what is owed. */
export function adjustBalance(ledger: Ledger, input: { id: number; balance: string }, today: Day): Change[] {
  const account = activeAccount(ledger, input.id)
  const typed = read(input).amount('balance', { allowZero: true, allowNegative: true })
  const difference = (holdsMoney(account) ? typed : -typed) - balanceOf(ledger, account.id)
  refuseIf(difference === 0, msg('It already matches.'), {}, 'balance')
  return [insert('transactions', { happened_on: today, name: msg('Balance adjustment'), kind: 'adjustment', amount: difference, account_id: account.id })]
}

const PAID_FROM = ['subscriptions', 'installments', 'bills'] as const
/** Hides the account. Its entries stay, and what was paid from it is paid from the main account from now on. */
export function removeAccount(ledger: Ledger, input: { id: number }, today: Day): Change[] {
  const account = activeAccount(ledger, input.id)
  refuseIf(account.is_main, msg('This is your main account. Choose another main account first.'))
  const balance = balanceOf(ledger, account.id)
  if (balance !== 0 && !holdsMoney(account)) throw new RuleError(msg('You still owe {amount} on it. Pay it, or adjust the balance to 0.'), { amount: baht(-balance) })
  refuseIf(balance !== 0, msg('There is still {amount} in it. Transfer it to another account, or adjust the balance to 0.'), { amount: baht(balance) })
  const main = mainAccount(ledger.accounts)!.id
  return [
    edit('accounts', account, { removed_at: `${today}T12:00:00+07:00` }),
    ...PAID_FROM.flatMap((table) => ledger[table].filter((plan) => plan.account_id === account.id).map((plan) => edit(table, plan, { account_id: main }))),
  ]
}
export function bringBack(ledger: Ledger, input: { id: number; name: string }): Change[] {
  const account = find(ledger, 'accounts', input.id)
  refuseIf(!account.removed_at, msg('This account is in use already.'))
  return [edit('accounts', account, { removed_at: null, name: freeName(ledger, input) })]
}

export type CardInput = { name: string; last4: string; colour: string; accountId: number }
function cardIn(ledger: Ledger, input: CardInput) {
  const account = activeAccount(ledger, read(input).id('accountId'), 'accountId')
  refuseIf(!holdsMoney(account), msg('Choose the account this card takes money from.'), {}, 'accountId')
  return { name: read(input).text('name', 40, msg('Enter a name.')), last4: last4In(input), colour: read(input).oneOf('colour', ['black', 'orange', 'grey', 'light']), account_id: account.id }
}
export const addCard = (ledger: Ledger, input: CardInput): Change[] => [insert('cards', cardIn(ledger, input))]
export const editCard = (ledger: Ledger, input: CardInput & { opened: Card }): Change[] => {
  find(ledger, 'cards', input.opened?.id)
  return [edit('cards', input.opened, cardIn(ledger, input))]
}
export const removeCard = (ledger: Ledger, input: { id: number }): Change[] => [remove('cards', find(ledger, 'cards', input.id).id)]

/** Paying the bill moves money. What was bought by card was counted on the day it was bought. */
export function payCreditCard(ledger: Ledger, input: { id: number }, today: Day): Change[] {
  const card = activeAccount(ledger, input.id)
  const owed = -balanceOf(ledger, card.id)
  refuseIf(holdsMoney(card) || owed <= 0, msg('Nothing to pay.'))
  return [insert('transactions', { happened_on: today, name: msg('Credit card payment'), kind: 'transfer', amount: owed, account_id: mainAccount(ledger.accounts)!.id, to_account_id: card.id })]
}
export function undoCardPayment(ledger: Ledger, input: { id: number }): Change[] {
  const entry = find(ledger, 'transactions', input.id)
  refuseIf(ledger.accounts.find((a) => a.id === entry.to_account_id)?.kind !== 'credit_card', msg('Nothing to undo.'))
  return [remove('transactions', entry.id)]
}
