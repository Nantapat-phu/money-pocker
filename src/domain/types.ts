// Rows as the database names them. Every amount is a whole number of satang, every day is 'YYYY-MM-DD'.

export type Day = string
export type Satang = number

export type Profile = {
  display_name: string
  occupation: 'student' | 'working' | 'both'
  photo_path: string | null
  language: 'en' | 'th'
  ui_size: 'small' | 'large'
  month_start_day: number
  week_start_day: 0 | 1
  saving_goal: Satang
  email_log_reminder: boolean
  log_reminder_at: string
  email_summary: boolean
  summary_every: 'daily' | 'weekly' | 'monthly'
  summary_at: string
  email_language: 'en' | 'th' | null
  email_limits: boolean
  email_payments: boolean
  email_loans: boolean
  /** How many months are between two backups by mail. 0 is never. */
  backup_every: 0 | 1 | 3 | 6
}
export type Payday = { day: number }
export type AccountKind = 'bank' | 'e_wallet' | 'cash' | 'credit_card'
export type Account = {
  id: number
  name: string
  kind: AccountKind
  bank_name: string | null
  last4: string | null
  opening_balance: Satang
  bill_day: number | null
  is_main: boolean
  removed_at: string | null
}
export type Card = { id: number; account_id: number; name: string; last4: string; colour: 'black' | 'orange' | 'grey' | 'light' }
export type Category = {
  id: number
  name: string
  emoji: string
  description: string | null
  kind: 'income' | 'expense'
  necessity: 'need' | 'want' | null
  is_hidden: boolean
}
export type QuickItem = { position: number; name: string; category_id: number; amount: Satang }
export type SpendingLimit = { id: number; category_id: number | null; from_month: Day; amount: Satang }
export type Subscription = { id: number; name: string; price: Satang; next_due_on: Day; account_id: number; category_id: number }
export type SubscriptionMember = { id: number; subscription_id: number; person: string; share_amount: Satang | null }
export type Installment = {
  id: number
  name: string
  payment_amount: Satang
  payment_count: number
  paid_before: number
  due_day: number
  first_month: Day
  account_id: number
  category_id: number
}
/** `created_at` says which month a bill starts in. */
export type Bill = { id: number; name: string; amount: Satang; due_day: number; account_id: number; category_id: number; created_at: string }
export type Loan = {
  id: number
  direction: 'lent' | 'borrowed'
  person: string
  reason: string | null
  due_on: Day | null
  subscription_id: number | null
  subscription_due_on: Day | null
}
export type ImportBatch = { id: number; file_name: string; row_count: number; created_at: string }
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'adjustment' | 'loan_out' | 'loan_in'
export type Transaction = {
  id: number
  happened_on: Day
  name: string
  kind: TransactionKind
  amount: Satang
  account_id: number
  to_account_id: number | null
  category_id: number | null
  note: string | null
  to_check: boolean
  import_batch_id: number | null
  subscription_id: number | null
  installment_id: number | null
  bill_id: number | null
  loan_id: number | null
  due_on: Day | null
}
export type NoSpendDay = { day: Day }
export type DismissedSuggestion = { name_key: string }
/** What the wants from `made_on` until the end of the month come to. 0 when the daily average does it better. */
export type Forecast = { made_on: Day; wants_to_come: Satang; method: 'ml' | 'formula'; days_of_data: number }
export type NotificationTopic = 'limit_near' | 'limit_over' | 'wants_forecast' | 'payment_due' | 'loan_due' | 'log_reminder' | 'money_summary' | 'backup'
export type Notification = { id: number; topic: NotificationTopic; subject: string; period_on: Day; emailed_at: string | null; dismissed_at: string | null }

/** Everything one user owns. The whole site is worked out from this. */
export type Ledger = {
  profile: Profile
  paydays: Payday[]
  accounts: Account[]
  cards: Card[]
  categories: Category[]
  quick_items: QuickItem[]
  spending_limits: SpendingLimit[]
  subscriptions: Subscription[]
  subscription_members: SubscriptionMember[]
  installments: Installment[]
  bills: Bill[]
  loans: Loan[]
  import_batches: ImportBatch[]
  transactions: Transaction[]
  no_spend_days: NoSpendDay[]
  dismissed_suggestions: DismissedSuggestion[]
  forecasts: Forecast[]
  notifications: Notification[]
}
export type ListName = Exclude<keyof Ledger, 'profile'>
export type Table = ListName | 'profiles'
