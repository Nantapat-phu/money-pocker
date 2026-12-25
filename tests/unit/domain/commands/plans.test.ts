import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import * as bills from '@/domain/commands/bills'
import { deleteEntry } from '@/domain/commands/entries'
import * as installments from '@/domain/commands/installments'
import { repayLoan } from '@/domain/commands/loans'
import * as subscriptions from '@/domain/commands/subscriptions'
import { accountBalances, entriesIn, totalOf } from '@/domain/ledger/ledger'
import { loanStates, owedTotals } from '@/domain/ledger/loans'
import { nextInstallment, ownShare, paymentsLeft, unpaidUntil } from '@/domain/calendar/schedule'
import type { Ledger } from '@/domain/types'
import { ACCOUNT, B, CATEGORY, entry, november, refusal, TODAY } from '../../../support/november'

const nov = november()
const [MUSIC, VIDEO, CLOUD] = [1, 2, 3]
const balance = (ledger: Ledger, account: keyof typeof ACCOUNT = 'Everyday') => accountBalances(ledger).get(ACCOUNT[account])! / B
const spent = (ledger: Ledger, start = '2026-11-01', end = '2026-11-30') => totalOf(entriesIn(ledger.transactions, { start, end }), 'expense') / B
const plan = (ledger: Ledger, id: number) => ledger.subscriptions.find((s) => s.id === id)!
const owes = (ledger: Ledger, person: string) => loanStates(ledger).filter((s) => s.loan.person === person && s.left).map((s) => s.left / B)

const NEW = { name: 'Photo storage', price: '99', nextDueOn: '2026-11-28', accountId: ACCOUNT.Everyday, categoryId: CATEGORY.Subscriptions!, members: [] as { person: string; share: string }[] }
const with_ = (...members: [person: string, share?: string][]) => members.map(([person, share = '']) => ({ person, share }))
const addPlan = (changed: object = {}, ledger = nov) => applyChanges(ledger, subscriptions.addSubscription(ledger, { ...NEW, ...changed }))
const editPlan = (id: number, changed: object, ledger = nov) => {
  const opened = plan(ledger, id)
  const openedMembers = ledger.subscription_members.filter((m) => m.subscription_id === id)
  const form = { name: opened.name, price: String(opened.price / B), nextDueOn: opened.next_due_on, accountId: opened.account_id, categoryId: opened.category_id, members: openedMembers.map((m) => ({ person: m.person, share: '' })) }
  return applyChanges(ledger, subscriptions.editSubscription(ledger, { ...form, opened, openedMembers, ...changed }))
}
const pay = (ledger: Ledger, id: number, day: string, changed: object = {}) => {
  const { next_due_on: dueOn, account_id: accountId } = plan(ledger, id)
  return applyChanges(ledger, subscriptions.paySubscription(ledger, { id, dueOn, share: ownShare(plan(ledger, id), ledger), day, accountId, ...changed }, day))
}

describe('a subscription', () => {
  test('SUB-01 keeps its name, price, date and account', () => {
    expect(addPlan().subscriptions.at(-1)).toMatchObject({ name: 'Photo storage', price: 99 * B, next_due_on: '2026-11-28', account_id: ACCOUNT.Everyday })
  })
  test('SUB-02 needs a price and a name', () => {
    expect(refusal(() => addPlan({ price: '0' }))).toBe('Enter an amount above 0.')
    expect(refusal(() => addPlan({ name: ' ' }))).toBe('Enter a name.')
  })
  test('SUB-05 one person can have their own share', () => {
    const ledger = addPlan({ price: '400', members: with_(['Bank', '150'], ['Fah'], ['Jane']) })
    expect(ledger.subscription_members.filter((m) => m.subscription_id === 4).map((m) => [m.person, m.share_amount])).toEqual([['Bank', 150 * B], ['Fah', null], ['Jane', null]])
    expect(ownShare(ledger.subscriptions.at(-1)!, ledger)).toBe(8334)
  })
  test('SUB-06 friends cannot owe more than the price', () => {
    expect(refusal(() => addPlan({ price: '400', members: with_(['Bank', '300'], ['Fah', '150']) }))).toBe('The shares are {amount} above the price.')
    expect(refusal(() => editPlan(VIDEO, { price: '100', members: with_(['Mint', '219']) }))).toBe('The shares are {amount} above the price.')
  })
  test('SUB-08 the same person is there once', () => {
    expect(refusal(() => editPlan(VIDEO, { members: with_(['Mint'], ['mint']) }))).toBe('{person} is in there twice.')
  })
  test('SUB-14 a new price applies from the next payment', () => {
    const ledger = editPlan(VIDEO, { price: '500' })
    expect(ownShare(plan(ledger, VIDEO), ledger)).toBe(250 * B)
    expect(spent(ledger)).toBe(9_499)
  })
  test('SUB-15 removing a friend does not cancel what they owe', () => {
    const ledger = editPlan(VIDEO, { members: [] })
    expect(ownShare(plan(ledger, VIDEO), ledger)).toBe(438 * B)
    expect(owes(ledger, 'Mint')).toEqual([300, 219])
  })
  test('a friend who stays is the same row, with the new share', () => {
    const ledger = editPlan(MUSIC, { members: with_(['Bank', '100'], ['Jane'], ['June']) })
    expect(ledger.subscription_members.filter((m) => m.subscription_id === MUSIC).map((m) => [m.id, m.person, m.share_amount])).toEqual([[1, 'Bank', 100 * B], [3, 'Jane', null], [5, 'June', null]])
  })
  test('a date that is paid already cannot be the next one', () => {
    expect(refusal(() => editPlan(VIDEO, { nextDueOn: '2026-11-17' }))).toBe('The payment of this date is already made. Choose a later one.')
  })
  test('SUB-21 deleting it keeps the past', () => {
    const ledger = applyChanges(nov, subscriptions.removeSubscription(nov, { id: VIDEO }))
    expect([ledger.subscriptions.length, spent(ledger), owes(ledger, 'Mint')]).toEqual([2, 9_499, [300, 219]])
  })
})

describe('paying a subscription', () => {
  test('SUB-07 when friends pay it all there is no spending', () => {
    const shared = addPlan({ price: '400', nextDueOn: TODAY, members: with_(['Bank', '400']) })
    const paid = pay(shared, 4, TODAY)
    expect([balance(paid), owes(paid, 'Bank'), spent(paid), plan(paid, 4).next_due_on]).toEqual([balance(nov) - 400, [400], 9_499, '2026-12-22'])
    const back = applyChanges(paid, subscriptions.undoSubscriptionPayment(paid, { id: 4, dueOn: TODAY }))
    expect([balance(back), owes(back, 'Bank'), plan(back, 4).next_due_on]).toEqual([balance(nov), [], TODAY])
  })
  test('SUB-09 the own share is spending and each friend owes theirs', () => {
    const paid = pay(nov, MUSIC, '2026-12-12')
    expect(paid.transactions.filter((t) => t.happened_on === '2026-12-12').map((t) => [t.name, t.kind, t.amount / B])).toEqual([
      ['Music family, your share', 'expense', 60], ['Music family, paid for Bank', 'loan_out', 60], ['Music family, paid for Fah', 'loan_out', 60], ['Music family, paid for Jane', 'loan_out', 60],
    ]) // prettier-ignore
    expect([balance(paid), spent(paid, '2026-12-01', '2026-12-31')]).toEqual([balance(nov) - 240, 60])
    expect(['Bank', 'Fah', 'Jane'].map((person) => owes(paid, person))).toEqual([[60], [60], [60]])
  })
  test('LED-10 LED-11 only the own share is spending, and a friend paying back is not income', () => {
    const paid = pay(addPlan({ price: '400', nextDueOn: TODAY, members: with_(['Bank'], ['Fah'], ['Jane']) }), 4, TODAY)
    const owed = (ledger: Ledger) => (owedTotals(loanStates(ledger)).toUser - owedTotals(loanStates(nov)).toUser) / B
    const income = (ledger: Ledger) => totalOf(ledger.transactions, 'income') / B
    expect([balance(paid), spent(paid), owed(paid)]).toEqual([balance(nov) - 400, 9_599, 300])
    const bank = loanStates(paid).find((s) => s.loan.person === 'Bank' && s.loan.subscription_id === 4)!
    const back = applyChanges(paid, repayLoan(paid, { id: bank.loan.id, amount: '100', accountId: ACCOUNT.Everyday, day: TODAY }, TODAY))
    expect([balance(back), spent(back), owed(back), income(back)]).toEqual([balance(nov) - 300, 9_599, 200, income(nov)])
  })
  test('SUB-13 each round has its own shares', () => {
    const [round] = loanStates(nov).filter((s) => s.loan.subscription_id === VIDEO)
    const ticked = applyChanges(nov, repayLoan(nov, { id: round!.loan.id, amount: '219', accountId: ACCOUNT.Everyday, day: TODAY }, TODAY))
    const december = pay(ticked, VIDEO, '2026-12-17')
    expect(loanStates(december).filter((s) => s.loan.subscription_id === VIDEO).map((s) => [s.loan.subscription_due_on, s.left / B])).toEqual([['2026-11-17', 0], ['2026-12-17', 219]])
  })
  const nextAfter = (next_due_on: string, day: string) => {
    const ledger = { ...nov, subscriptions: nov.subscriptions.map((s) => (s.id === CLOUD ? { ...s, next_due_on } : s)) }
    return plan(pay(ledger, CLOUD, day), CLOUD).next_due_on
  }
  test('SUB-16 the next date is one month after the day it was paid', () => {
    expect([nextAfter('2026-11-12', '2026-11-14'), nextAfter('2026-11-12', '2026-11-10')]).toEqual(['2026-12-14', '2026-12-10'])
  })
  test('SUB-17 the end of a long month becomes the end of a short one', () => {
    expect([nextAfter('2027-01-31', '2027-01-31'), nextAfter('2028-01-31', '2028-01-31')]).toEqual(['2027-02-28', '2028-02-29'])
  })
  test('SUB-18 paying a month early still moves the date forward', () => {
    expect([nextAfter('2026-12-17', '2026-11-17'), nextAfter('2026-12-17', '2026-10-10')]).toEqual(['2027-01-17', '2027-01-10'])
  })
  test('SUB-23 more than a month late starts a new round', () => {
    expect([nextAfter('2026-11-12', '2026-12-14'), nextAfter('2026-11-12', '2026-11-14')]).toEqual(['2027-01-14', '2026-12-14'])
  })
  test('SUB-24 an old form does not save shares that no longer fit', () => {
    const opened = plan(nov, VIDEO)
    const openedMembers = nov.subscription_members.filter((m) => m.subscription_id === VIDEO)
    const shared = editPlan(VIDEO, { price: '500', members: with_(['Bob', '300']) })
    const other = { ...shared, subscriptions: nov.subscriptions }
    expect(refusal(() => editPlan(VIDEO, { price: '200', opened, openedMembers }, other))).toBe('This was changed or deleted somewhere else. Open it again to see it as it is now.')
    // shares above the price that are saved already can still be looked at
    expect(ownShare({ ...opened, price: 200 * B }, other)).toBe(0)
  })
  test('SUB-19 it can be taken back, SUB-20 but not after a friend has paid back', () => {
    const paid = pay(nov, MUSIC, '2026-12-12')
    const back = applyChanges(paid, subscriptions.undoSubscriptionPayment(paid, { id: MUSIC, dueOn: '2026-12-12' }))
    expect(back).toEqual(nov)
    const bank = loanStates(paid).find((s) => s.loan.person === 'Bank')!
    const repaid = applyChanges(paid, repayLoan(paid, { id: bank.loan.id, amount: '60', accountId: ACCOUNT.Everyday, day: '2026-12-12' }, '2026-12-12'))
    expect(refusal(() => subscriptions.undoSubscriptionPayment(repaid, { id: MUSIC, dueOn: '2026-12-12' }))).toBe('{person} already paid back a share of this. Delete that repayment first.')
  })
  test('only the last payment is taken back from the calendar, so no month is left empty', () => {
    const twice = pay(pay(nov, CLOUD, '2026-11-25'), CLOUD, '2026-12-25')
    expect(refusal(() => subscriptions.undoSubscriptionPayment(twice, { id: CLOUD, dueOn: '2026-11-25' }))).toBe('Only the last payment can be taken back here. You can delete this one in Transactions.')
    const once = applyChanges(twice, subscriptions.undoSubscriptionPayment(twice, { id: CLOUD, dueOn: '2026-12-25' }))
    expect(applyChanges(once, subscriptions.undoSubscriptionPayment(once, { id: CLOUD, dueOn: '2026-11-25' }))).toEqual(nov)
    expect(refusal(() => subscriptions.undoSubscriptionPayment(nov, { id: CLOUD, dueOn: '2026-11-25' }))).toMatch(/^This was changed/)
  })
  test('SUB-11 the same date is not paid twice', () => {
    const paid = pay(nov, MUSIC, '2026-12-12')
    expect(refusal(() => pay(paid, MUSIC, '2026-12-12', { dueOn: '2026-12-12' }))).toBe('This is already paid.')
  })
  test('not with a day to come, from a removed account, or for another amount than was shown', () => {
    const input = { id: CLOUD, dueOn: '2026-11-25', share: 35 * B, day: TODAY, accountId: ACCOUNT.Everyday }
    const refused = (changed: object, ledger = nov) => refusal(() => subscriptions.paySubscription(ledger, { ...input, ...changed }, TODAY))
    expect(refused({ day: '2026-11-23' })).toBe('This date is in the future. Choose today or a day before.')
    expect(refused({ share: 30 * B })).toMatch(/^This was changed/)
    const removed = { ...nov, accounts: nov.accounts.map((a) => (a.id === ACCOUNT.Wallet ? { ...a, removed_at: '2026-11-20T00:00:00Z' } : a)) }
    expect(refused({ accountId: ACCOUNT.Wallet }, removed)).toMatch(/^This account was removed/)
  })
  test('the day is not one without spending any more', () => {
    const ledger = { ...nov, no_spend_days: [{ day: '2026-12-12' }] }
    expect(pay(ledger, MUSIC, '2026-12-12').no_spend_days).toEqual([])
  })
})

const LAPTOP = nov.installments[0]!
const PHONE = { name: 'Tablet', amount: '1,500', count: '10', paid: '4', dueDay: '5', accountId: ACCOUNT.Everyday, categoryId: CATEGORY.Installments! }
const addOne = (changed: object = {}) => applyChanges(nov, installments.addInstallment(nov, { ...PHONE, ...changed }, TODAY))
const payOne = (ledger: Ledger, day: string, changed: object = {}) => {
  const input = { id: LAPTOP.id, dueOn: nextInstallment(LAPTOP, ledger)?.day ?? '2027-05-05', amount: LAPTOP.payment_amount, day, accountId: ACCOUNT.Everyday, ...changed }
  return applyChanges(ledger, installments.payInstallment(ledger, input, day))
}
describe('an installment', () => {
  test('INS-01 it knows what is left and when the next payment is', () => {
    const ledger = addOne()
    const tablet = ledger.installments.at(-1)!
    expect([paymentsLeft(tablet, ledger), nextInstallment(tablet, ledger)]).toEqual([6, { payment: 5, day: '2026-12-05' }])
    const later = addOne({ dueDay: '25' })
    expect(nextInstallment(later.installments.at(-1)!, later)!.day).toBe('2026-11-25')
  })
  test('INS-02 numbers outside the rules are refused', () => {
    expect([{ count: '0' }, { count: '61' }, { dueDay: '32' }].map((changed) => refusal(() => addOne(changed)))).toEqual(Array(3).fill('Use a whole number from {min} to {max}.'))
    expect(refusal(() => addOne({ amount: '0' }))).toBe('Enter an amount above 0.')
    expect(refusal(() => addOne({ paid: '10' }))).toBe('Already paid has to be less than the number of payments.')
  })
  test('INS-03 a payment lowers what is left and is one expense', () => {
    const paid = payOne(nov, '2026-12-05')
    expect([paymentsLeft(LAPTOP, paid), spent(paid, '2026-12-01', '2026-12-31')]).toEqual([5, 1_500])
    expect(paid.transactions.at(-1)).toMatchObject({ name: 'Laptop', category_id: CATEGORY.Installments, due_on: '2026-12-05' })
  })
  test('LED-07 it is spending one payment at a time', () => {
    const before = addOne({ paid: '0', dueDay: '30' })
    const tablet = before.installments.at(-1)!
    const paid = payOne(before, TODAY, { id: tablet.id, dueOn: nextInstallment(tablet, before)!.day })
    expect([spent(before), spent(paid)]).toEqual([9_499, 10_999])
  })
  test('INS-04 the same payment counts once, INS-05 and the oldest goes first', () => {
    const paid = payOne(nov, '2026-12-05')
    expect(refusal(() => payOne(paid, '2026-12-05', { dueOn: '2026-12-05' }))).toBe('This is already paid.')
    const unpaid = { ...nov, transactions: nov.transactions.filter((t) => !t.installment_id) }
    const settled = payOne(unpaid, '2026-12-06')
    expect(nextInstallment(LAPTOP, settled)!.day).toBe('2026-12-05')
    expect(refusal(() => payOne(unpaid, '2026-12-06', { dueOn: '2026-12-05' }))).toBe('Pay the one before it first.')
  })
  test('INS-06 it counts in the month it is paid', () => {
    const paid = payOne(nov, '2026-11-28')
    expect([spent(paid), spent(paid, '2026-12-01', '2026-12-31')]).toEqual([10_999, 0])
    expect(unpaidUntil(paid, '2026-12-31', TODAY).filter((d) => d.kind === 'installment')).toEqual([])
  })
  test('INS-07 it ends after the last payment, INS-08 and nobody can pay more', () => {
    let ledger = nov
    for (let n = 0; n < 6; n++) ledger = payOne(ledger, `2027-0${n + 1}-05`)
    expect([paymentsLeft(LAPTOP, ledger), nextInstallment(LAPTOP, ledger), unpaidUntil(ledger, '2028-12-31', TODAY).some((d) => d.kind === 'installment')]).toEqual([0, null, false])
    expect(refusal(() => payOne(ledger, '2027-07-05'))).toBe('All of it is paid.')
  })
  test('INS-09 a payment can be taken back', () => {
    const paid = payOne(nov, '2026-12-05')
    expect(applyChanges(paid, deleteEntry(paid, { id: paid.transactions.at(-1)!.id }))).toEqual(nov)
  })
  test('INS-10 deleting it keeps what was spent', () => {
    const ledger = applyChanges(nov, installments.removeInstallment(nov, { id: LAPTOP.id }))
    expect([ledger.installments, spent(ledger)]).toEqual([[], 9_499])
  })
  test('a payment made while the form is open is kept', () => {
    const form = { opened: LAPTOP, openedPaid: 4, name: 'Work laptop', amount: '1500', count: '10', paid: '4', dueDay: '5', accountId: 1, categoryId: LAPTOP.category_id }
    const paid = payOne(nov, '2026-12-05')
    const renamed = applyChanges(paid, installments.editInstallment(paid, form))
    expect([renamed.installments[0]!.name, paymentsLeft(renamed.installments[0]!, renamed)]).toEqual(['Work laptop', 5])
    expect(refusal(() => installments.editInstallment(paid, { ...form, paid: '6' }))).toMatch(/^This was changed/)
  })
  test('changing how many are paid ends it earlier, and never undoes a payment made here', () => {
    const edit = (changed: object) => applyChanges(nov, installments.editInstallment(nov, { opened: LAPTOP, openedPaid: 4, name: 'Laptop', amount: '1500', count: '10', paid: '4', dueDay: '5', accountId: 1, categoryId: LAPTOP.category_id, ...changed }))
    expect(edit({}).installments).toEqual(nov.installments)
    const five = edit({ paid: '5' })
    expect([paymentsLeft(five.installments[0]!, five), nextInstallment(five.installments[0]!, five)]).toEqual([5, { payment: 6, day: '2026-12-05' }])
    expect(refusal(() => edit({ paid: '0' }))).toBe('{count} of them were paid here, so it cannot be less than that.')
    expect(refusal(() => edit({ count: '3', paid: '1' }))).toBeNull()
    expect(refusal(() => edit({ count: '3' }))).toBe('Already paid has to be less than the number of payments.')
  })
})

describe('a monthly bill', () => {
  const GYM = { name: 'Gym', amount: '500', dueDay: 5, categoryId: CATEGORY.Health!, accountId: ACCOUNT.Everyday }
  const gym = entry({ id: 900, name: 'Gym', amount: 500 * B, happened_on: '2026-11-05', category_id: CATEGORY.Health })
  const ledger = { ...nov, transactions: [...nov.transactions, gym] }
  const added = applyChanges(ledger, bills.addBill(ledger, { ...GYM, lastEntry: gym.id }, TODAY))
  const mine = (from: Ledger, until = '2026-12-31') => unpaidUntil(from, until, TODAY).filter((d) => d.name === 'Gym').map((d) => d.day)
  test('GES-25 it is due from the next time on, also when it was paid today', () => {
    expect(mine(added)).toEqual(['2026-12-05'])
    const today = { ...nov, transactions: [...nov.transactions, { ...gym, happened_on: TODAY }] }
    const now = applyChanges(today, bills.addBill(today, { ...GYM, dueDay: 22, lastEntry: gym.id }, TODAY))
    expect(mine(now)).toEqual(['2026-12-22'])
  })
  test('it can cost something else this time', () => {
    const paid = applyChanges(added, bills.payBill(added, { id: 3, dueOn: '2026-12-05', amount: '520', day: '2026-12-04', accountId: ACCOUNT.Cash }, '2026-12-04'))
    expect(paid.transactions.at(-1)).toMatchObject({ name: 'Gym', amount: 520 * B, bill_id: 3, due_on: '2026-12-05', happened_on: '2026-12-04' })
    expect(mine(paid, '2027-01-31')).toEqual(['2027-01-05'])
    expect(refusal(() => bills.payBill(paid, { id: 3, dueOn: '2026-12-05', amount: '520', day: '2026-12-04', accountId: 1 }, '2026-12-04'))).toBe('This is already paid.')
  })
  test('another day never makes a month before it started overdue', () => {
    const move = (from: Ledger, dueDay: number, today = TODAY) => applyChanges(from, bills.editBill(from, { ...GYM, opened: from.bills.at(-1)!, dueDay }, today))
    expect(mine(move(added, 25))).toEqual(['2026-12-25'])
    expect(mine(move(move(added, 25), 5))).toEqual(['2026-12-05'])
    const late = applyChanges(ledger, bills.addBill(ledger, { ...GYM, dueDay: 25 }, TODAY))
    expect([mine(late), mine(move(late, 5))]).toEqual([['2026-11-25', '2026-12-25'], ['2026-12-05']])
    // CAL-14 one that is late stays late
    expect([mine(move(late, 5, '2026-12-01')), mine(move(late, 5, '2026-11-23'))]).toEqual([['2026-11-05', '2026-12-05'], ['2026-12-05']])
    const paid = applyChanges(added, bills.payBill(added, { id: 3, dueOn: '2026-12-05', amount: '500', day: '2026-12-05', accountId: 1 }, '2026-12-05'))
    expect(mine(move(paid, 25), '2027-01-31')).toEqual(['2027-01-25'])
  })
  test('a cost keeps the category of its entries, also when that is hidden now', () => {
    const hidden = { ...ledger, categories: ledger.categories.map((c) => (c.id === CATEGORY.Health ? { ...c, is_hidden: true } : c)) }
    expect(refusal(() => bills.addBill(hidden, { ...GYM, lastEntry: gym.id }, TODAY))).toBeNull()
    expect(refusal(() => bills.addBill(hidden, GYM, TODAY))).toBe('Choose a category.')
  })
  test('it can be changed, and taken off the calendar without losing entries', () => {
    const opened = added.bills.at(-1)!
    const changed = applyChanges(added, bills.editBill(added, { ...GYM, opened, name: 'Climbing gym', dueDay: 31 }, TODAY))
    expect(changed.bills.at(-1)).toMatchObject({ name: 'Climbing gym', due_day: 31, amount: 500 * B })
    const without = applyChanges(added, bills.removeBill(added, { id: 3 }))
    expect([without.bills.length, without.transactions.length]).toEqual([2, 58])
  })
  test('GES-26 a cost can be marked as not regular, and back', () => {
    const marked = applyChanges(nov, bills.dismissSuggestion(nov, { name: 'Gym' }))
    expect(marked.dismissed_suggestions).toEqual([{ name_key: 'gym' }])
    expect(bills.dismissSuggestion(marked, { name: 'GYM' })).toEqual([])
    expect(applyChanges(marked, bills.restoreSuggestion(marked, { name: 'Gym' })).dismissed_suggestions).toEqual([])
  })
})

describe('paying back', () => {
  const repay = (id: number, amount: string, account: keyof typeof ACCOUNT = 'Cash') => applyChanges(nov, repayLoan(nov, { id, amount, accountId: ACCOUNT[account], day: TODAY }, TODAY))
  test('LON-05 a part of it leaves the rest', () => {
    const ledger = repay(1, '100')
    expect([loanStates(ledger)[0]!.left / B, balance(ledger, 'Cash')]).toEqual([200, 480])
    expect(ledger.transactions.at(-1)).toMatchObject({ kind: 'loan_in', name: 'Mint paid back', happened_on: TODAY })
  })
  test('LON-06 the rest settles it', () => {
    const ledger = repay(3, '300', 'Everyday')
    expect([owedTotals(loanStates(ledger)).byUser, balance(ledger)]).toEqual([0, 3_030])
    expect(ledger.transactions.at(-1)).toMatchObject({ kind: 'loan_out', name: 'Paid back Ploy' })
  })
  test('LON-07 not more than is owed', () => {
    expect(refusal(() => repay(3, '300.01'))).toBe('Only {amount} is left. Enter {amount} or less.')
  })
  test('SUB-12 a friend settles a share, and spending stays the same', () => {
    const ledger = repay(2, '219', 'Everyday')
    expect([balance(ledger), spent(ledger), owes(ledger, 'Mint')]).toEqual([3_549, 9_499, [300]])
  })
})
