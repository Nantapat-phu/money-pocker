import type { Change } from '../changes'
import { ENTRY_KINDS, isPlainEntry, MOST_LOG_AGAIN, NAME_LENGTH, NOTE_LENGTH, TRANSFER } from '../ledger/entries'
import { msg, refuseIf } from '../errors'
import { loanStates } from '../ledger/loans'
import { undoRound } from '../calendar/rounds'
import type { Day, Ledger, QuickItem, Transaction } from '../types'
import { activeAccount, edit, find, GONE, insert, remove, spentOn } from './find'
import { pastDay, read } from './read'

export type EntryInput = {
  kind: string
  amount: string
  name: string
  categoryId?: number | null
  accountId: number
  /** Only for a transfer. */
  toAccountId?: number | null
  day: Day
  note: string
}

/** Reads the form. An entry that is there already may stay on an account that was removed, or in a category that was hidden. */
function entryIn(ledger: Ledger, input: EntryInput, today: Day, opened?: Transaction) {
  const form = read(input)
  const kind = form.oneOf('kind', ENTRY_KINDS)
  const amount = form.amount('amount')
  const happened_on = pastDay(input, today)

  const accountIn = (field: 'accountId' | 'toAccountId') => {
    const id = form.id(field)
    const isKept = opened !== undefined && (id === opened.account_id || id === opened.to_account_id)
    return isKept ? find(ledger, 'accounts', id).id : activeAccount(ledger, id, field).id
  }
  const account_id = accountIn('accountId')
  const to_account_id = kind === 'transfer' ? accountIn('toAccountId') : null
  refuseIf(to_account_id === account_id, msg('Choose two different accounts.'), {}, 'toAccountId')

  const category = kind === 'transfer' ? null : ledger.categories.find((c) => c.id === input.categoryId && c.kind === kind && (!c.is_hidden || c.id === opened?.category_id))
  refuseIf(category === undefined, msg('Choose a category.'), {}, 'categoryId')
  return {
    kind, amount, happened_on, account_id, to_account_id,
    category_id: category?.id ?? null,
    name: form.optionalText('name', NAME_LENGTH) ?? category?.name ?? TRANSFER,
    note: form.optionalText('note', NOTE_LENGTH),
  } // prettier-ignore
}
const unmarkDay = (ledger: Ledger, { kind, happened_on }: { kind: string; happened_on: Day }) => (kind === 'expense' ? spentOn(ledger, happened_on) : [])

export function addEntry(ledger: Ledger, input: EntryInput & { /** Counts now, and waits to be looked at. */ toCheck?: boolean }, today: Day): Change[] {
  const entry = entryIn(ledger, input, today)
  return [insert('transactions', { ...entry, to_check: input.toCheck === true }), ...unmarkDay(ledger, entry)]
}

export function editEntry(ledger: Ledger, input: EntryInput & { opened: Transaction }, today: Day): Change[] {
  const { opened } = input
  refuseIf(!isPlainEntry(find(ledger, 'transactions', opened?.id)), msg('This entry cannot be changed here.'))
  const entry = entryIn(ledger, input, today, opened)
  refuseIf(opened.subscription_id !== null && entry.kind !== 'expense', msg('This pays for a subscription, so it stays an expense. You can delete it instead.'))
  // what is no longer an expense no longer pays for a plan
  const unlinked = entry.kind === 'expense' ? {} : { subscription_id: null, installment_id: null, bill_id: null, due_on: null }
  // it can be ticked while it is being changed, so that is not compared with what was opened
  const checked: Change = { op: 'update', table: 'transactions', match: { id: opened.id, to_check: true }, set: { to_check: false } }
  return [edit('transactions', opened, { ...entry, ...unlinked }), checked, ...unmarkDay(ledger, entry)]
}
export function deleteEntry(ledger: Ledger, input: { id: number }): Change[] {
  const entry = find(ledger, 'transactions', input.id)
  // a loan does not exist without the entry that started it, and takes its repayments with it
  if (entry.subscription_id !== null && entry.due_on) return undoRound(ledger, entry.subscription_id, entry.due_on)
  const started = loanStates(ledger).find(({ start }) => start?.id === entry.id)
  return [started ? remove('loans', started.loan.id) : remove('transactions', entry.id)]
}
/** What a counted balance was off by. It keeps its direction. */
export function editAdjustment(ledger: Ledger, input: { opened: Transaction; name: string; amount: string; accountId: number; note?: string }): Change[] {
  const { opened } = input
  refuseIf(find(ledger, 'transactions', opened?.id).kind !== 'adjustment', msg('This entry cannot be changed here.'))
  const form = read(input)
  const accountId = form.id('accountId')
  const amount = form.amount('amount')
  return [
    edit('transactions', opened, {
      name: form.optionalText('name', NAME_LENGTH) ?? opened.name,
      amount: opened.amount < 0 ? -amount : amount,
      account_id: accountId === opened.account_id ? accountId : activeAccount(ledger, accountId, 'accountId').id,
      ...form.changedText('note', NOTE_LENGTH),
    }),
  ]
}
export function markCorrect(ledger: Ledger, input: { id: number }): Change[] {
  const entry = find(ledger, 'transactions', input.id)
  refuseIf(!entry.to_check, GONE)
  return [edit('transactions', entry, { to_check: false })]
}

/** The button is about today. The link in the reminder names its own day, because it can be opened the next morning. */
export function noSpendingToday(ledger: Ledger, input: { day?: Day }, today: Day): Change[] {
  const day = input.day === undefined ? today : pastDay({ day: input.day }, today)
  const count = ledger.transactions.filter((t) => t.kind === 'expense' && t.happened_on === day).length
  refuseIf(count > 0 && day !== today, msg('That day has entries already, so it is not a no-spending day.'))
  refuseIf(count === 1, msg('Today already has 1 entry, so it is not a no-spending day.'))
  refuseIf(count > 1, msg('Today already has {count} entries, so it is not a no-spending day.'), { count })
  return ledger.no_spend_days.some((d) => d.day === day) ? [] : [insert('no_spend_days', { day })]
}

/** Saves the whole Log again list in the order it is in. */
export function saveLogAgain(ledger: Ledger, input: { /** The list as it was when changing it began. */ opened: QuickItem[]; items: { name: string; categoryId: number; amount: string }[] }): Change[] {
  const isSame = (now: QuickItem) => input.opened.some((was) => was.position === now.position && was.name === now.name && was.category_id === now.category_id && was.amount === now.amount)
  refuseIf(input.opened.length !== ledger.quick_items.length || !ledger.quick_items.every(isSame), GONE)
  const rows = read(input).list('items', MOST_LOG_AGAIN, (item, index) => {
    const { name, amount, categoryId } = item as (typeof input.items)[number]
    refuseIf(!String(name ?? '').trim() || !Number(String(amount ?? '').replaceAll(',', '')), msg('Every item needs a name and an amount.'))
    const category = ledger.categories.find((c) => c.id === categoryId && c.kind === 'expense')
    refuseIf(!category, msg('Choose a category.'))
    return { position: index + 1, name: read(item).text('name', 80), category_id: category!.id, amount: read(item).amount('amount') }
  })
  const removed = ledger.quick_items.map(({ position }): Change => ({ op: 'delete', table: 'quick_items', match: { position }, count: 1 }))
  return rows.length ? [...removed, insert('quick_items', ...rows)] : removed
}
