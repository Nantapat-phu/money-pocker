import type { Change } from '../changes'
import { msg } from '../errors'
import type { Ledger, Profile } from '../types'
import { read } from './read'

const change = (set: Record<string, unknown>): Change[] => (Object.keys(set).length ? [{ op: 'update', table: 'profiles', match: {}, set, count: 1 }] : [])

export type ProfileInput = { name: string; occupation: string; goal: string; paydays: number[] }

/** Saves only what is given, like the email alerts below. */
export function saveProfile(ledger: Ledger, input: Partial<ProfileInput>): Change[] {
  const form = read(input)
  const has = (field: keyof ProfileInput) => input[field] !== undefined
  const set = {
    ...(has('name') && { display_name: form.text('name', 60, msg('Enter a name.')) }),
    ...(has('occupation') && { occupation: form.oneOf('occupation', ['student', 'working', 'both']) }),
    ...(has('goal') && { saving_goal: form.amount('goal', { allowZero: true }) }),
  }
  return [...change(set), ...(has('paydays') ? paydaysTo(ledger, form.list('paydays', 31, (_, i) => read({ day: input.paydays![i] }).whole('day', 1, 31))) : [])]
}
function paydaysTo(ledger: Ledger, days: number[]): Change[] {
  const had = ledger.paydays.map((p) => p.day)
  const added = [...new Set(days)].filter((day) => !had.includes(day))
  return [
    ...had.filter((day) => !days.includes(day)).map((day): Change => ({ op: 'delete', table: 'paydays', match: { day } })),
    ...(added.length ? [{ op: 'insert', table: 'paydays', rows: added.map((day) => ({ day })) } satisfies Change] : []),
  ]
}

export const chooseLanguage = (_: Ledger, input: { language: string }): Change[] => change({ language: read(input).oneOf('language', ['en', 'th']) })
export const chooseSize = (_: Ledger, input: { size: string }): Change[] => change({ ui_size: read(input).oneOf('size', ['small', 'large']) })
/** A month cannot start on day 29 or later, because February may not have it. */
export const chooseMonthStart = (_: Ledger, input: { day: number }): Change[] => change({ month_start_day: read(input).whole('day', 1, 28) })
export const chooseWeekStart = (_: Ledger, input: { day: number }): Change[] => change({ week_start_day: read(input).oneOf('day', [0, 1]) })

export type EmailInput = {
  language: string
  log: boolean
  logAt: string
  summary: boolean
  every: string
  summaryAt: string
  limits: boolean
  payments: boolean
  loans: boolean
  backup: number
}
const EMAIL_FIELDS: { [K in keyof EmailInput]: (form: ReturnType<typeof read>) => Partial<Profile> } = {
  language: (form) => ({ email_language: form.oneOf('language', ['en', 'th']) }),
  log: (form) => ({ email_log_reminder: form.flag('log') }),
  logAt: (form) => ({ log_reminder_at: form.time('logAt') }),
  summary: (form) => ({ email_summary: form.flag('summary') }),
  every: (form) => ({ summary_every: form.oneOf('every', ['daily', 'weekly', 'monthly']) }),
  summaryAt: (form) => ({ summary_at: form.time('summaryAt') }),
  limits: (form) => ({ email_limits: form.flag('limits') }),
  payments: (form) => ({ email_payments: form.flag('payments') }),
  loans: (form) => ({ email_loans: form.flag('loans') }),
  backup: (form) => ({ backup_every: form.oneOf('backup', [0, 1, 3, 6]) }),
}
/** Saves only what is given, so an older tab does not put the rest back. */
export function saveEmailAlerts(_: Ledger, input: Partial<EmailInput>): Change[] {
  const form = read(input)
  return change(Object.assign({}, ...Object.entries(EMAIL_FIELDS).filter(([field]) => field in input).map(([, get]) => get(form))))
}
