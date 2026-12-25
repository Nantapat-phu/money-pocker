import { isDay } from '../dates'
import { IN_FUTURE } from '../ledger/entries'
import { msg, refuseIf, RuleError } from '../errors'
import { parseAmount } from '../money'
import type { Day, Satang } from '../types'

const TIME = /^([01]?\d|2[0-3])[:.]?([0-5]\d)$/

/**
 * Reads the fields of a form. The server runs the same code on whatever was sent to it, so nothing is taken on trust.
 * Every refusal names its field.
 */
export function read(input: object) {
  const value = (field: string): unknown => (input as Record<string, unknown>)[field]
  const about = <T>(field: string, work: () => T): T => {
    try {
      return work()
    } catch (error) {
      if (error instanceof RuleError) error.field ??= field
      throw error
    }
  }
  const optionalText = (field: string, max: number) => {
    const text = String(value(field) ?? '').trim()
    refuseIf([...text].length > max, msg('Use up to {max} characters.'), { max }, field)
    return text || null
  }
  /** For a form that can leave a text out, which then stays as it is. */
  const changedText = <F extends string>(field: F, max: number) => (value(field) === undefined ? {} : { [field]: optionalText(field, max) })
  const id = (field: string) => {
    const n = value(field)
    if (typeof n !== 'number' || !Number.isSafeInteger(n)) throw new RuleError(msg('Choose one.'), {}, field)
    return n
  }
  const day = (field: string, message: string = msg('Choose a date.')): Day => {
    const on = value(field)
    if (!isDay(on) || on < '1900-01-01' || on > '2199-12-31') throw new RuleError(message, {}, field)
    return on
  }
  return {
    text(field: string, max: number, empty: string = msg('Fill this in.')) {
      const text = optionalText(field, max)
      if (!text) throw new RuleError(empty, {}, field)
      return text
    },
    optionalText,
    changedText,
    amount: (field: string, options?: Parameters<typeof parseAmount>[1]): Satang => about(field, () => parseAmount(String(value(field) ?? ''), options)),
    /** Left empty means no amount, which is not the same as 0. */
    optionalAmount: (field: string): Satang | null => {
      const typed = String(value(field) ?? '').trim()
      return typed ? about(field, () => parseAmount(typed)) : null
    },
    whole(field: string, min: number, max: number, message: string = msg('Use a whole number from {min} to {max}.')) {
      const n = Number(value(field))
      if (value(field) === '' || !Number.isInteger(n) || n < min || n > max) throw new RuleError(message, { min, max }, field)
      return n
    },
    day,
    optionalDay: (field: string) => (value(field) ? day(field) : null),
    id,
    optionalId: (field: string) => (value(field) == null ? null : id(field)),
    flag: (field: string) => value(field) === true,
    oneOf<const T extends string | number>(field: string, choices: readonly T[]): T {
      const chosen = value(field) as T
      if (!choices.includes(chosen)) throw new RuleError(msg('Choose one.'), {}, field)
      return chosen
    },
    /** 7:05, 07.05 and 0705 are all 07:05. The keypad of a phone has no colon. */
    time(field: string) {
      const match = TIME.exec(String(value(field) ?? '').trim())
      if (!match) throw new RuleError(msg('Use a time from 00:00 to 23:59.'), {}, field)
      return `${match[1]!.padStart(2, '0')}:${match[2]}:00`
    },
    list<T>(field: string, max: number, each: (item: object, index: number) => T): T[] {
      const items = value(field)
      if (!Array.isArray(items) || items.length > max) throw new RuleError(msg('Up to {max} are allowed.'), { max }, field)
      return items.map((item, i) => about(`${field}.${i}`, () => each(Object(item), i)))
    },
  }
}

/** The day money moved. That cannot be a day to come. */
export function pastDay(input: { day: Day }, today: Day): Day {
  const day = read(input).day('day')
  refuseIf(day > today, IN_FUTURE, {}, 'day')
  return day
}
