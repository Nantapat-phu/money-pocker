import { dayOfMonth, monthOf, weekdayOf, yearOf } from '@/domain/dates'
import { BAHT } from '@/domain/money'
import type { Day } from '@/domain/types'
import type { Language } from './translate'

const NAMES = {
  en: {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    shortMonths: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    shortWeekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  th: {
    months: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
    shortMonths: ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'],
    weekdays: ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'],
    shortWeekdays: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
  },
} as const

const group = (n: number, decimals: number) => n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/** Whole baht, for totals. Half a baht rounds away from zero. */
export function baht(satang: number): string {
  const whole = Math.round(Math.abs(satang) / BAHT)
  return `${satang < 0 && whole ? '-' : ''}฿${group(whole, 0)}`
}
/** With satang. */
export const bahtExact = (satang: number) => `${satang < 0 ? '-' : ''}฿${group(Math.abs(satang) / BAHT, 2)}`
/** One entry: satang are shown only when there are some. */
export const bahtOf = (satang: number) => (satang % BAHT ? bahtExact(satang) : baht(satang))

/** Dates in the words of one language. Thai counts years in the Buddhist era. */
export function dateFormats(language: Language) {
  const names = NAMES[language]
  const year = (day: Day) => yearOf(day) + (language === 'th' ? 543 : 0)
  const month = (day: Day) => names.months[monthOf(day) - 1]!
  const shortMonth = (day: Day) => names.shortMonths[monthOf(day) - 1]!
  const weekday = (day: Day) => names.weekdays[weekdayOf(day)]!
  return {
    year, month, shortMonth, weekday,
    /** November 2026 */
    monthYear: (day: Day) => `${month(day)} ${year(day)}`,
    /** 22 Nov */
    short: (day: Day) => `${dayOfMonth(day)} ${shortMonth(day)}`,
    /** 22 Nov 2026 */
    shortYear: (day: Day) => `${dayOfMonth(day)} ${shortMonth(day)} ${year(day)}`,
    /** 22 November */
    long: (day: Day) => `${dayOfMonth(day)} ${month(day)}`,
    /** Sunday 22 November */
    full: (day: Day) => `${weekday(day)}${language === 'th' ? 'ที่' : ''} ${dayOfMonth(day)} ${month(day)}`,
    /** 0 is Sunday. */
    weekdayName: (weekday: number) => names.weekdays[weekday]!,
    shortWeekday: (weekday: number) => names.shortWeekdays[weekday]!,
    shortMonthName: (month: number) => names.shortMonths[month - 1]!,
    monthName: (month: number) => names.months[month - 1]!,
  } // prettier-ignore
}
export type DateFormats = ReturnType<typeof dateFormats>
