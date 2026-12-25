import { daysInMonth, makeDay, yearOf } from '../dates'
import { msg, refuseIf, RuleError } from '../errors'
import words from '../reading/line-words.json'
import { BAHT, MAX_AMOUNT, parseAmount } from '../money'
import { MONTH, monthNamed, westernDigits, yearIn } from '../reading/read-line'
import type { Day, Satang } from '../types'

/** One box of a file. */
export type Cell = string | number | boolean | Date | null
export const textOf = (cell: Cell | undefined) => (cell instanceof Date ? (Number.isNaN(cell.getTime()) ? '' : cell.toISOString().slice(0, 10)) : String(cell ?? '').trim())

const UNREADABLE_DATE = msg('This date cannot be read.')
const UNREADABLE_AMOUNT = msg('This amount cannot be read.')

// 14:30 is not the year 2014
const YEAR = '(\\d{4}|\\d{2})(?!\\d|[:.]\\d)'
/** The parts of a date, in the order year, month, day. The day comes before the month, as in Thailand. */
const FORMATS: [pattern: RegExp, order: (match: string[]) => [year: string, month: number, day: number]][] = [
  [/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/, ([, y, m, d]) => [y!, Number(m), Number(d)]],
  [new RegExp(`^(\\d{1,2})[-/. ](\\d{1,2})[-/. ]${YEAR}`), ([, d, m, y]) => [y!, Number(m), Number(d)]],
  [new RegExp(`^(?:\\p{L}+\\.?,?\\s+)?(\\d{1,2})[\\s./-]*${MONTH}[\\s.,/-]*${YEAR}`, 'iu'), ([, d, m, y]) => [y!, monthNamed(m!), Number(d)]],
  [new RegExp(`^${MONTH}\\s+(\\d{1,2}),?\\s+${YEAR}`, 'iu'), ([, m, d, y]) => [y!, monthNamed(m!), Number(d)]],
]

export const isLikeDay = (cell: Cell) => cell instanceof Date || (typeof cell === 'string' && FORMATS.some(([pattern]) => pattern.test(westernDigits(cell.trim()))))

/** Reads a date of a file. A Buddhist year is the same year in the common calendar. */
export function readDay(cell: Cell | undefined, today: Day): { day: Day; isBuddhist: boolean } {
  const text = westernDigits(textOf(cell))
  refuseIf(!text && !(cell instanceof Date), msg('The date is empty.'))
  if (typeof cell !== 'number' && typeof cell !== 'boolean')
    for (const [pattern, order] of FORMATS) {
      const match = text.match(pattern)
      if (!match) continue
      const [digits, month, number] = order(match)
      const year = yearIn(digits, today)
      refuseIf(year < 1900 || year > yearOf(today) + 100, UNREADABLE_DATE)
      refuseIf(month < 1 || month > 12 || number < 1 || number > daysInMonth(year, month), msg('This date does not exist.'))
      return { day: makeDay(year, month, number), isBuddhist: digits.length === 4 && Number(digits) !== year }
    }
  throw new RuleError(UNREADABLE_DATE)
}

const BAHT_SIGN = new RegExp(`฿|\\bbaht\\b|\\bthb\\b|${words.baht.join('|')}|\\s`, 'gi')
/** Reads an amount of a file, with its sign. What is smaller than a satang is rounded, and that is told. */
export function readAmount(cell: Cell | undefined): { satang: Satang; isRounded: boolean } {
  // a number in Excel can carry dust, such as 0.30000000000000004
  const typed = westernDigits(typeof cell === 'number' ? cell.toFixed(6) : textOf(cell)).replace(/(?<=\d)(?=baht|thb)/gi, ' ').replace(BAHT_SIGN, '')
  refuseIf(!typed, msg('The amount is empty.'))
  const isNegative = /^[-−–]|^\(.+\)$/.test(typed)
  const [whole = '', decimals = ''] = typed.replace(/^[-−–+]|^\(|\)$/g, '').split(/\.(?=\d*$)/)
  let satang: Satang
  try {
    satang = parseAmount(`${whole || 0}.${decimals.slice(0, 2)}`, { allowZero: true })
    if (Number(decimals[2]) >= 5) satang += 1
    refuseIf(satang > MAX_AMOUNT, UNREADABLE_AMOUNT)
  } catch (error) {
    // too large is worth saying, anything else is not an amount
    throw /^[\d,]+$/.test(whole) && Number(whole.replaceAll(',', '')) * BAHT > MAX_AMOUNT ? error : new RuleError(UNREADABLE_AMOUNT)
  }
  refuseIf(satang === 0, msg('The amount is 0.'))
  return { satang: isNegative ? -satang : satang, isRounded: /[1-9]/.test(decimals.slice(2)) }
}
