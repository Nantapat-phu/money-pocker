import type { Day } from './types'

const DAY_MS = 86_400_000
const utc = (day: Day) => Date.parse(`${day}T00:00:00Z`)
const fromUtc = (ms: number): Day => new Date(ms).toISOString().slice(0, 10)
const pad = (n: number, size = 2) => String(n).padStart(size, '0')

/** Thailand has one time zone and no clock changes, so today is UTC plus 7 hours. */
export const todayInThailand = (now = new Date()): Day => fromUtc(now.getTime() + 7 * 3_600_000)

export const makeDay = (year: number, month: number, day: number): Day => `${pad(year, 4)}-${pad(month)}-${pad(day)}`
export const yearOf = (day: Day) => Number(day.slice(0, 4))
export const monthOf = (day: Day) => Number(day.slice(5, 7))
export const dayOfMonth = (day: Day) => Number(day.slice(8, 10))
/** 0 is Sunday. */
export const weekdayOf = (day: Day) => new Date(utc(day)).getUTCDay()

export const isDay = (value: unknown): value is Day =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(utc(value)) && fromUtc(utc(value)) === value

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()
export const addDays = (day: Day, n: number): Day => fromUtc(utc(day) + n * DAY_MS)
/** Days from `a` to `b`. */
export const daysBetween = (a: Day, b: Day) => Math.round((utc(b) - utc(a)) / DAY_MS)

/** The wanted day of a month, or its last day when the month is shorter. */
export function dayIn(month: Day, wanted: number): Day {
  const [year, number] = [yearOf(month), monthOf(month)]
  return makeDay(year, number, Math.min(wanted, daysInMonth(year, number)))
}
export const firstOfMonth = (day: Day): Day => `${day.slice(0, 8)}01`
export function addMonths(day: Day, n: number): Day {
  const months = yearOf(day) * 12 + monthOf(day) - 1 + n
  return dayIn(makeDay(Math.floor(months / 12), (((months % 12) + 12) % 12) + 1, 1), dayOfMonth(day))
}
export const eachDay = (start: Day, end: Day): Day[] =>
  Array.from({ length: Math.max(0, daysBetween(start, end) + 1) }, (_, i) => addDays(start, i))
/** 0 to 23. */
export const hourInThailand = (now = new Date()) => (now.getUTCHours() + 7) % 24
