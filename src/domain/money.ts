import { msg, RuleError } from './errors'
import type { Satang } from './types'

export const BAHT: Satang = 100
export const MAX_AMOUNT: Satang = 999_999_999_999

const AMOUNT = /^(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d*))?$/

/** Reads an amount a person typed. Never rounds: a third decimal is refused. */
export function parseAmount(typed: string, { allowZero = false, allowNegative = false } = {}): Satang {
  const text = typed.trim()
  const negative = allowNegative && /^[-−]/.test(text)
  const match = AMOUNT.exec(negative ? text.slice(1).trim() : text)
  if (!match || (!match[1] && !match[2])) throw new RuleError(msg('Enter an amount above 0.'))
  const [, whole = '0', decimals = ''] = match
  if (decimals.length > 2) throw new RuleError(msg('Use up to 2 decimals.'))
  const satang = Number(whole.replaceAll(',', '')) * BAHT + Number(decimals.padEnd(2, '0'))
  if (satang > MAX_AMOUNT) throw new RuleError(msg('The largest amount is 9,999,999,999.99.'))
  if (satang === 0 && !allowZero) throw new RuleError(msg('Enter an amount above 0.'))
  return negative ? -satang : satang
}

/** What is typed so far, or 0 while it is not an amount. */
export function typedAmount(typed: string): Satang {
  try {
    return parseAmount(typed)
  } catch {
    return 0
  }
}

const group = (n: number, decimals: number) => n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/** To whole baht, still in satang. Half a baht rounds away from zero. */
export const wholeBaht = (satang: number) => Math.sign(satang) * Math.round(Math.abs(satang) / BAHT) * BAHT
/** Whole baht, for totals. */
export function baht(satang: number): string {
  const whole = wholeBaht(satang) / BAHT
  return `${whole < 0 ? '-' : ''}฿${group(Math.abs(whole), 0)}`
}
/** As it stands in a box to type in. */
export const bahtTyped = (satang: Satang) => (satang / BAHT).toLocaleString('en-US')
/** With satang. */
export const bahtExact = (satang: number) => `${satang < 0 ? '-' : ''}฿${group(Math.abs(satang) / BAHT, 2)}`
/** One entry: satang are shown only when there are some. */
export const bahtOf = (satang: number) => (satang % BAHT ? bahtExact(satang) : baht(satang))

export const sum = <T>(items: Iterable<T>, value: (item: T) => number) => {
  let total = 0
  for (const item of items) total += value(item)
  return total
}

export const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}
