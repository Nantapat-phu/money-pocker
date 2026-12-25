import { readFileSync } from 'node:fs'
import Papa from 'papaparse'
import { EMPTY_LEDGER } from '@/domain/empty-ledger'
import { STARTER_CATEGORIES } from '@/domain/ledger/starter-categories'
import type { Ledger, Transaction } from '@/domain/types'

export const B = 100 // satang in a baht
export const TODAY = '2026-11-22'

type CsvRow = { date: string; name: string; kind: Transaction['kind']; amount: string; account: string; to_account: string; category: string; linked_to: string }

export const ACCOUNT = { Everyday: 1, Wallet: 2, Cash: 3, 'Credit card': 4 } as const
export const CATEGORY = Object.fromEntries(STARTER_CATEGORIES.map((c, i) => [c.name, i + 1])) as Record<string, number>
const LINKS: Record<string, Partial<Transaction>> = {
  'bill:Rent': { bill_id: 1, due_on: '2026-11-01' },
  'bill:Phone': { bill_id: 2, due_on: '2026-11-10' },
  'installment:Laptop': { installment_id: 1, due_on: '2026-11-05' },
  'subscription:Music family': { subscription_id: 1, due_on: '2026-11-12' },
  'subscription:Video plan': { subscription_id: 2, due_on: '2026-11-17' },
  'loan:Mint lunch': { loan_id: 1 },
  'loan:Mint video plan': { loan_id: 2 },
  'loan:Ploy textbooks': { loan_id: 3 },
}
const LIMITS: Record<string, number> = {
  Shopping: 500, Entertainment: 700, Drinks: 500, Subscriptions: 300, Food: 3300, Rent: 1500, Installments: 1500,
  Utilities: 650, Transport: 850, Phone: 550, 'Personal care': 200, Health: 300,
} // prettier-ignore

/** The November sample of the test cases: 57 entries, with everything they belong to. */
export function november(): Ledger {
  const { data } = Papa.parse<CsvRow>(readFileSync('tests/fixtures/november-2026.csv', 'utf8').trim(), { header: true })
  const transactions = data.map((row, i): Transaction => ({
    id: i + 1,
    happened_on: row.date,
    name: row.name,
    kind: row.kind,
    amount: Math.round(Number(row.amount) * B),
    account_id: ACCOUNT[row.account as keyof typeof ACCOUNT],
    to_account_id: row.to_account ? ACCOUNT[row.to_account as keyof typeof ACCOUNT] : null,
    category_id: row.category ? CATEGORY[row.category]! : null,
    note: null, to_check: false, import_batch_id: null, subscription_id: null, installment_id: null, bill_id: null, loan_id: null, due_on: null, // prettier-ignore
    ...LINKS[row.linked_to],
  }))
  const account = { bank_name: null, last4: null, bill_day: null, is_main: false, removed_at: null }
  const c = CATEGORY
  return {
    ...EMPTY_LEDGER,
    // somebody who turned on every mail
    profile: { ...EMPTY_LEDGER.profile, display_name: 'Pocker', email_log_reminder: true, email_summary: true, email_limits: true, email_payments: true, email_loans: true },
    paydays: [{ day: 1 }, { day: 20 }],
    // starting balances that give the approved balances on 22 November
    accounts: [
      { ...account, id: 1, name: 'Everyday', kind: 'bank', bank_name: 'KBank', opening_balance: 197 * B, is_main: true },
      { ...account, id: 2, name: 'Wallet', kind: 'e_wallet', bank_name: 'TrueMoney', opening_balance: 340 * B },
      { ...account, id: 3, name: 'Cash', kind: 'cash', opening_balance: 162 * B },
      { ...account, id: 4, name: 'Credit card', kind: 'credit_card', last4: '0937', bill_day: 5, opening_balance: 0 },
    ],
    cards: [
      { id: 1, account_id: 1, name: 'Student debit', last4: '4821', colour: 'black' },
      { id: 2, account_id: 2, name: 'Wallet card', last4: '6605', colour: 'light' },
    ],
    categories: STARTER_CATEGORIES.map((category, i) => ({ ...category, id: i + 1, is_hidden: false })),
    spending_limits: Object.entries(LIMITS).map(([name, amount], i) => ({ id: i + 1, category_id: c[name]!, from_month: '2026-11-01', amount: amount * B })),
    subscriptions: [
      { id: 1, name: 'Music family', price: 240 * B, next_due_on: '2026-12-12', account_id: 1, category_id: c.Subscriptions! },
      { id: 2, name: 'Video plan', price: 438 * B, next_due_on: '2026-12-17', account_id: 1, category_id: c.Subscriptions! },
      { id: 3, name: 'Cloud storage', price: 35 * B, next_due_on: '2026-11-25', account_id: 1, category_id: c.Subscriptions! },
    ],
    subscription_members: [
      { id: 1, subscription_id: 1, person: 'Bank', share_amount: null },
      { id: 2, subscription_id: 1, person: 'Fah', share_amount: null },
      { id: 3, subscription_id: 1, person: 'Jane', share_amount: null },
      { id: 4, subscription_id: 2, person: 'Mint', share_amount: null },
    ],
    installments: [{ id: 1, name: 'Laptop', payment_amount: 1500 * B, payment_count: 10, paid_before: 3, due_day: 5, first_month: '2026-11-01', account_id: 1, category_id: c.Installments! }],
    bills: [
      { id: 1, name: 'Rent', amount: 1500 * B, due_day: 1, account_id: 1, category_id: c.Rent!, created_at: '2026-10-28T03:00:00Z' },
      { id: 2, name: 'Phone', amount: 550 * B, due_day: 10, account_id: 1, category_id: c.Phone!, created_at: '2026-10-28T03:00:00Z' },
    ],
    loans: [
      { id: 1, direction: 'lent', person: 'Mint', reason: 'Lunch and tickets', due_on: '2026-11-24', subscription_id: null, subscription_due_on: null },
      { id: 2, direction: 'lent', person: 'Mint', reason: 'Video plan', due_on: null, subscription_id: 2, subscription_due_on: '2026-11-17' },
      { id: 3, direction: 'borrowed', person: 'Ploy', reason: 'Textbooks', due_on: '2026-11-30', subscription_id: null, subscription_due_on: null },
    ],
    transactions,
  }
}

export const entry = (more: Partial<Transaction>): Transaction => ({
  id: Math.floor(Math.random() * 1e9), happened_on: TODAY, name: 'Test', kind: 'expense', amount: 100 * B, account_id: 1, to_account_id: null, category_id: 1,
  note: null, to_check: false, import_batch_id: null, subscription_id: null, installment_id: null, bill_id: null, loan_id: null, due_on: null, ...more,
}) // prettier-ignore

/** Runs a rule and returns the message it refuses with, or null. */
export function refusal(run: () => unknown): string | null {
  try {
    run()
    return null
  } catch (error) {
    return (error as Error).message
  }
}
