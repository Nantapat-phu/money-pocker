import type { Change } from '../changes'
import { msg } from '../errors'
import type { Ledger } from '../types'
import { read } from './read'

const change = (set: Record<string, unknown>): Change[] => [{ op: 'update', table: 'profiles', match: {}, set, count: 1 }]

export type ProfileInput = { name: string; occupation: string; goal: string; monthStart: number; paydays: number[] }

export function saveProfile(ledger: Ledger, input: ProfileInput): Change[] {
  const form = read(input)
  const paydays = new Set(form.list('paydays', 31, (_, i) => read({ day: input.paydays[i] }).whole('day', 1, 31)))
  const had = new Set(ledger.paydays.map((p) => p.day))
  const added = [...paydays].filter((day) => !had.has(day))
  return [
    ...change({
      display_name: form.text('name', 60, msg('Enter a name.')),
      occupation: form.oneOf('occupation', ['student', 'working', 'both']),
      saving_goal: form.amount('goal', { allowZero: true }),
      month_start_day: form.whole('monthStart', 1, 28),
    }),
    ...[...had].filter((day) => !paydays.has(day)).map((day): Change => ({ op: 'delete', table: 'paydays', match: { day } })),
    ...(added.length ? [{ op: 'insert', table: 'paydays', rows: added.map((day) => ({ day })) } satisfies Change] : []),
  ]
}

export const chooseLanguage = (_: Ledger, input: { language: string }): Change[] => change({ language: read(input).oneOf('language', ['en', 'th']) })
export const chooseSize = (_: Ledger, input: { size: string }): Change[] => change({ ui_size: read(input).oneOf('size', ['small', 'large']) })
export const chooseWeekStart = (_: Ledger, input: { day: number }): Change[] => change({ week_start_day: read(input).oneOf('day', [0, 1]) })
