// Invented data for the demo: twelve months up to the day it is opened. No real person, account or amount.
import { addMonths, dayIn, dayOfMonth, daysInMonth, firstOfMonth, monthOf, yearOf } from '@/domain/dates'
import { EMPTY_LEDGER } from '@/domain/empty-ledger'
import { BAHT, sum } from '@/domain/money'
import { accountBalances } from '@/domain/ledger/ledger'
import { STARTER_CATEGORIES } from '@/domain/ledger/starter-categories'
import type { Account, Day, Ledger, Loan, Satang, Transaction } from '@/domain/types'
import { addNotes } from './sample-notes'

const EVERYDAY = 1, WALLET = 2, CASH = 3, CARD = 4 // prettier-ignore
const MUSIC = 1, VIDEO = 2, CLOUD = 3 // prettier-ignore
const RENT = 1, PHONE = 2 // prettier-ignore
const category = (name: string) => STARTER_CATEGORIES.findIndex((c) => c.name === name) + 1

type Entry = Partial<Transaction> & Pick<Transaction, 'name' | 'kind' | 'amount'> & { day: number }
const spend = (day: number, name: string, baht: number, of: string, account_id = EVERYDAY, more: Partial<Transaction> = {}): Entry =>
  ({ day, name, kind: 'expense', amount: baht * BAHT, category_id: category(of), account_id, ...more }) // prettier-ignore
const earn = (day: number, name: string, baht: number, of: string): Entry => ({ day, name, kind: 'income', amount: baht * BAHT, category_id: category(of) })
const move = (day: number, name: string, baht: number, to_account_id: number): Entry => ({ day, name, kind: 'transfer', amount: baht * BAHT, to_account_id })
const lend = (day: number, name: string, baht: number, loan_id: number, kind: 'loan_out' | 'loan_in' = 'loan_out'): Entry => ({ day, name, kind, amount: baht * BAHT, loan_id })

const MINT = 1, MINT_VIDEO = 2, PLOY = 3 // prettier-ignore

/** The month in progress. Only the entries up to today are used. */
const THIS_MONTH: Entry[] = [
  earn(1, 'Allowance', 8000, 'Allowance'),
  spend(1, 'Rent', 1500, 'Rent', EVERYDAY, { bill_id: RENT }),
  lend(2, 'Borrowed from Ploy', 500, PLOY, 'loan_in'),
  spend(2, 'Power and water', 580, 'Utilities'),
  spend(2, 'Groceries', 230, 'Food'),
  move(2, 'Top up wallet', 1100, WALLET),
  move(2, 'Cash withdrawal', 500, CASH),
  spend(3, 'Pharmacy', 280, 'Health'),
  spend(3, 'Lunch', 95, 'Food', WALLET),
  spend(3, 'BTS', 45, 'Transport'),
  spend(4, 'Dinner', 120, 'Food', WALLET),
  spend(4, 'Bubble tea', 60, 'Drinks', WALLET),
  spend(5, 'Laptop', 1500, 'Installments', EVERYDAY, { installment_id: 1 }),
  spend(6, 'Dinner', 130, 'Food', WALLET),
  spend(6, 'BTS', 55, 'Transport'),
  spend(6, 'Iced latte', 55, 'Drinks', CASH),
  lend(7, 'Lent to Mint', 300, MINT),
  spend(7, 'Lunch', 65, 'Food', CARD),
  spend(8, 'Concert with friends', 350, 'Entertainment'),
  spend(8, 'Groceries', 380, 'Food'),
  spend(8, 'Notebooks', 115, 'Shopping', CASH),
  spend(8, 'BTS', 45, 'Transport'),
  spend(9, 'Dinner', 110, 'Food', WALLET),
  spend(9, 'BTS', 45, 'Transport'),
  spend(9, 'Iced tea', 50, 'Drinks', CASH),
  spend(10, 'Phone bill', 550, 'Phone', EVERYDAY, { bill_id: PHONE }),
  spend(11, 'Haircut', 130, 'Personal care', CASH),
  spend(11, 'Lunch', 90, 'Food', WALLET),
  spend(11, 'Bus', 40, 'Transport', CASH),
  spend(12, 'Music family, your share', 60, 'Subscriptions', EVERYDAY, { subscription_id: MUSIC }),
  spend(12, 'Dinner', 85, 'Food', WALLET),
  spend(13, 'Groceries', 240, 'Food'),
  spend(13, 'BTS', 50, 'Transport'),
  spend(13, 'Iced tea', 40, 'Drinks', CASH),
  spend(14, 'Dinner', 120, 'Food', WALLET),
  spend(14, 'BTS', 45, 'Transport'),
  spend(14, 'Iced latte', 50, 'Drinks', CASH),
  spend(15, 'Dinner', 120, 'Food', WALLET),
  spend(15, 'Bus', 40, 'Transport', CASH),
  spend(15, 'Iced tea', 30, 'Drinks', CASH),
  lend(16, 'Paid back Ploy', 200, PLOY),
  spend(16, 'Dinner', 145, 'Food', WALLET),
  spend(16, 'Motorbike taxi', 81, 'Transport', CASH),
  spend(16, 'Bubble tea', 54, 'Drinks', WALLET),
  spend(17, 'Video plan, your share', 219, 'Subscriptions', EVERYDAY, { subscription_id: VIDEO }),
  lend(17, 'Video plan, paid for Mint', 219, MINT_VIDEO),
  spend(17, 'Bottled water', 6, 'Drinks', CASH),
  spend(18, 'Shoes', 575, 'Shopping', CARD),
  spend(19, 'Dinner', 235, 'Food', WALLET),
  earn(20, 'Part-time job', 4500, 'Wages'),
  spend(20, 'Cinema with friends', 270, 'Entertainment'),
  move(20, 'Top up wallet', 400, WALLET),
  move(20, 'Cash withdrawal', 400, CASH),
  spend(21, 'Groceries', 190, 'Food'),
  spend(22, 'BTS', 114, 'Transport'),
  spend(22, 'Chicken rice', 65, 'Food', WALLET),
  spend(22, 'Iced tea', 45, 'Drinks', CASH),
  spend(23, 'Noodles', 70, 'Food', WALLET),
  spend(23, 'BTS', 45, 'Transport'),
  lend(24, 'Mint paid back', 300, MINT, 'loan_in'),
  spend(24, 'Dinner', 125, 'Food', WALLET),
  spend(25, 'Cloud storage', 35, 'Subscriptions', EVERYDAY, { subscription_id: CLOUD }),
  spend(25, 'Iced latte', 55, 'Drinks', CASH),
  spend(26, 'Groceries', 260, 'Food'),
  spend(26, 'Bus', 40, 'Transport', CASH),
  spend(27, 'Dinner', 140, 'Food', WALLET),
  spend(27, 'Laundry', 60, 'Home', CASH),
  spend(28, 'Lunch', 75, 'Food', WALLET),
  spend(28, 'BTS', 45, 'Transport'),
  spend(29, 'Dinner with friends', 260, 'Entertainment'),
  lend(30, 'Paid back Ploy', 300, PLOY),
  spend(30, 'Groceries', 210, 'Food'),
  spend(31, 'Noodles', 65, 'Food', WALLET),
  spend(31, 'Iced tea', 45, 'Drinks', CASH),
]

/** Spending in baht of each earlier month, last month first. */
const EARLIER_MONTHS = [12_250, 12_800, 11_900, 12_200, 13_000, 12_600, 12_850, 12_500, 12_750, 12_900, 12_550]
/** Days without entries in every earlier month. The first of them is marked as a no-spending day. */
const QUIET_DAYS = [12, 13]

const HABITS = [
  { of: 'Transport', baht: 880, spread: 90, items: ['BTS', 'BTS', 'Bus', 'BTS', 'Motorbike taxi'], times: 15, from: [EVERYDAY, EVERYDAY, CASH, EVERYDAY, CASH] },
  { of: 'Drinks', baht: 540, spread: 90, items: ['Iced tea', 'Iced latte', 'Bubble tea', 'Bottled water'], times: 11, from: [CASH, CASH, WALLET, CASH] },
  { of: 'Shopping', baht: 760, spread: 320, items: ['T-shirt', 'Phone case', 'Notebooks'], times: 2, from: [CARD, CASH, CASH] },
  { of: 'Entertainment', baht: 820, spread: 260, items: ['Cinema with friends', 'Dinner with friends', 'Board games'], times: 3, from: [EVERYDAY, EVERYDAY, CASH] },
  { of: 'Health', baht: 270, spread: 80, items: ['Pharmacy'], times: 1, from: [EVERYDAY] },
  { of: 'Personal care', baht: 250, spread: 60, items: ['Haircut', 'Shampoo'], times: 2, from: [CASH, EVERYDAY] },
  { of: 'Home', baht: 240, spread: 60, items: ['Laundry', 'Laundry', 'Detergent'], times: 3, from: [CASH, CASH, EVERYDAY] },
  { of: 'Family and giving', baht: 420, spread: 160, items: ['Gift for grandma', 'Donation'], times: 2, from: [EVERYDAY, CASH] },
] // prettier-ignore
const MEALS = { of: 'Food', items: ['Dinner', 'Lunch', 'Groceries', 'Chicken rice', 'Noodles'], times: 27, from: [WALLET, WALLET, EVERYDAY, WALLET, WALLET] }

/** A small random number maker with a fixed start, so the demo is the same for everybody. */
function randomFrom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

function earlierMonth(ago: number, total: number, lastDay: number): Entry[] {
  const random = randomFrom(ago)
  const quiet = new Set([...QUIET_DAYS, 3 + Math.floor(random() * 8), 21 + Math.floor(random() * 6)])
  const days = Array.from({ length: lastDay }, (_, i) => i + 1).filter((day) => !quiet.has(day))
  const entries = [
    earn(1, 'Allowance', 8000, 'Allowance'),
    earn(20, 'Part-time job', 4500, 'Wages'),
    spend(1, 'Rent', 1500, 'Rent', EVERYDAY, { bill_id: RENT }),
    spend(2, 'Power and water', 540 + Math.floor(random() * 9) * 10, 'Utilities'),
    ago <= 3 ? spend(5, 'Laptop', 1500, 'Installments', EVERYDAY, { installment_id: 1 }) : spend(5, 'English course', 1500, 'Education'),
    spend(10, 'Phone bill', 550, 'Phone', EVERYDAY, { bill_id: PHONE }),
    spend(11, 'Music family, your share', 60, 'Subscriptions', EVERYDAY, { subscription_id: MUSIC }),
    spend(17, 'Video plan, your share', 219, 'Subscriptions', EVERYDAY, { subscription_id: VIDEO }),
    spend(25, 'Cloud storage', 35, 'Subscriptions', EVERYDAY, { subscription_id: CLOUD }),
  ]
  /** Splits an amount over some days, in steps of 5 baht, with the rest on the last one. */
  const spread = ({ of, items, times, from }: typeof MEALS, baht: number) => {
    const weights = Array.from({ length: times }, () => 0.6 + random())
    const all = sum(weights, (w) => w)
    let left = baht
    weights.forEach((weight, i) => {
      const part = i === times - 1 ? left : Math.max(5, Math.round((baht * weight) / all / 5) * 5)
      left -= part
      const pick = i % items.length
      entries.push(spend(days[Math.floor((i + random()) * (days.length / times))]!, items[pick]!, part, of, from[pick]))
    })
  }
  for (const habit of HABITS) spread(habit, habit.baht + Math.round(((random() - 0.5) * 2 * habit.spread) / 10) * 10)
  // meals take what is left, so every month adds up to its total
  spread(MEALS, total - sum(entries, (e) => (e.kind === 'expense' ? e.amount / BAHT : 0)))
  return entries
}

const spentFrom = (entries: Entry[], account: number) => sum(entries, (e) => (e.kind === 'expense' && e.account_id === account ? e.amount : 0)) / BAHT

export function sampleLedger(today: Day): Ledger {
  const thisMonth = firstOfMonth(today)
  const day = dayOfMonth(today)
  const transactions: Transaction[] = []
  const loans: Loan[] = [
    ...(day >= 7 ? [loan(MINT, 'lent', 'Mint', 'Lunch and tickets', dayIn(thisMonth, 24))] : []),
    ...(day >= 17 ? [loan(MINT_VIDEO, 'lent', 'Mint', 'Video plan', null, dayIn(thisMonth, 17))] : []),
    ...(day >= 2 ? [loan(PLOY, 'borrowed', 'Ploy', 'Textbooks', dayIn(thisMonth, 30))] : []),
  ]
  const add = (month: Day, { day: on, ...entry }: Entry) => {
    const happened_on = dayIn(month, on)
    const pays = entry.subscription_id || entry.installment_id || entry.bill_id
    transactions.push({ ...BLANK, ...entry, id: 0, happened_on, due_on: pays ? happened_on : null })
  }

  const carried = { [WALLET]: 0, [CASH]: 0 }
  EARLIER_MONTHS.forEach((_, i) => {
    const ago = EARLIER_MONTHS.length - i
    const month = addMonths(thisMonth, -ago)
    const lastDay = daysInMonth(yearOf(month), monthOf(month))
    const entries = earlierMonth(ago, EARLIER_MONTHS[ago - 1]!, lastDay)
    for (const [account, name] of [[WALLET, 'Top up wallet'], [CASH, 'Cash withdrawal']] as const) {
      const needed = spentFrom(entries, account) + carried[account]
      const taken = Math.round(needed / 200) * 200
      carried[account] = needed - taken
      entries.push(move(2, name, taken / 2, account), move(20, name, taken / 2, account))
    }
    entries.push(move(28, 'Credit card bill', spentFrom(entries, CARD), CARD))

    // Mint pays the video plan back before the month ends, unless this month's plan is not paid yet
    const id = 10 + ago
    loans.push(loan(id, 'lent', 'Mint', 'Video plan', null, dayIn(month, 17)))
    entries.push(lend(17, 'Video plan, paid for Mint', 219, id))
    if (ago > 1 || day >= 17) entries.push(lend(28, 'Mint paid back', 219, id, 'loan_in'))
    entries.sort((a, b) => a.day - b.day).forEach((entry) => add(month, entry))
  })
  THIS_MONTH.filter((entry) => entry.day <= day).forEach((entry) => add(thisMonth, entry))
  // the sample has its first want on the 4th, and Plan the last days needs one to try amounts with
  if (day < 4) add(thisMonth, spend(day, 'Iced tea', 45, 'Drinks', CASH))
  transactions.forEach((entry, i) => (entry.id = i + 1))
  addNotes(transactions)

  return {
    ...EMPTY_LEDGER,
    profile: { ...EMPTY_LEDGER.profile, display_name: 'Pocker' },
    paydays: [{ day: 1 }, { day: 20 }],
    accounts: withStartingBalances(transactions, thisMonth),
    cards: [
      { id: 1, account_id: EVERYDAY, name: 'Student debit', last4: '4821', colour: 'black' },
      { id: 2, account_id: WALLET, name: 'Wallet card', last4: '6605', colour: 'light' },
    ],
    categories: STARTER_CATEGORIES.map((starter, i) => ({ ...starter, id: i + 1, is_hidden: false })),
    quick_items: ([['Iced tea', 'Drinks', 45], ['BTS', 'Transport', 45], ['Dinner', 'Food', 120], ['Lunch', 'Food', 65]] as const).map(([name, of, baht], i) => ({ position: i + 1, name, category_id: category(of), amount: baht * BAHT })),
    spending_limits: LIMITS.map(([of, baht], i) => ({ id: i + 1, category_id: category(of), from_month: addMonths(thisMonth, -EARLIER_MONTHS.length), amount: baht * BAHT })),
    subscriptions: ([[MUSIC, 'Music family', 240, 12], [VIDEO, 'Video plan', 438, 17], [CLOUD, 'Cloud storage', 35, 25]] as const).map(([id, name, baht, due]) => ({ id, name, price: baht * BAHT, next_due_on: dayIn(day >= due ? addMonths(thisMonth, 1) : thisMonth, due), account_id: EVERYDAY, category_id: category('Subscriptions') })),
    subscription_members: ([[MUSIC, 'Bank'], [MUSIC, 'Fah'], [MUSIC, 'Jane'], [VIDEO, 'Mint']] as const).map(([subscription_id, person], i) => ({ id: i + 1, subscription_id, person, share_amount: null })),
    installments: [{ id: 1, name: 'Laptop', payment_amount: 1500 * BAHT, payment_count: 10, paid_before: 0, due_day: 5, first_month: addMonths(thisMonth, -3), account_id: EVERYDAY, category_id: category('Installments') }],
    bills: [
      { id: RENT, name: 'Rent', amount: 1500 * BAHT, due_day: 1, account_id: EVERYDAY, category_id: category('Rent'), created_at: `${addMonths(thisMonth, -11)}T03:00:00Z` },
      { id: PHONE, name: 'Phone', amount: 550 * BAHT, due_day: 10, account_id: EVERYDAY, category_id: category('Phone'), created_at: `${addMonths(thisMonth, -11)}T03:00:00Z` },
    ],
    loans,
    transactions,
    no_spend_days: EARLIER_MONTHS.map((_, i) => ({ day: dayIn(addMonths(thisMonth, -1 - i), QUIET_DAYS[0]!) })),
  } // prettier-ignore
}

const LIMITS = [
  ['Shopping', 500], ['Entertainment', 700], ['Drinks', 500], ['Subscriptions', 300], ['Food', 3300], ['Rent', 1500],
  ['Installments', 1500], ['Utilities', 650], ['Transport', 850], ['Phone', 550], ['Personal care', 200], ['Health', 300],
] as const // prettier-ignore

const BLANK = {
  account_id: EVERYDAY, to_account_id: null, category_id: null, note: null, to_check: false, import_batch_id: null,
  subscription_id: null, installment_id: null, bill_id: null, loan_id: null, due_on: null,
} // prettier-ignore

const loan = (id: number, direction: Loan['direction'], person: string, reason: string, due_on: Day | null, round: Day | null = null): Loan =>
  ({ id, direction, person, reason, due_on, subscription_id: round ? VIDEO : null, subscription_due_on: round }) // prettier-ignore

/** Starting balances that leave these amounts on the first day of the current month. */
function withStartingBalances(transactions: Transaction[], thisMonth: Day): Account[] {
  const account = (id: number, name: string, kind: Account['kind'], baht: number, more: Partial<Account> = {}): Account =>
    ({ id, name, kind, bank_name: null, last4: null, opening_balance: baht * BAHT, bill_day: null, is_main: false, removed_at: null, ...more }) // prettier-ignore
  const accounts = [
    account(EVERYDAY, 'Everyday', 'bank', 197, { bank_name: 'KBank', is_main: true }),
    account(WALLET, 'Wallet', 'e_wallet', 340, { bank_name: 'TrueMoney' }),
    account(CASH, 'Cash', 'cash', 162),
    account(CARD, 'Credit card', 'credit_card', 0, { last4: '0937', bill_day: 5 }),
  ]
  const at = accountBalances({ accounts, transactions: transactions.filter((t) => t.happened_on < thisMonth) })
  const start = (a: Account): Satang => 2 * a.opening_balance - at.get(a.id)!
  return accounts.map((a) => ({ ...a, opening_balance: start(a) }))
}
