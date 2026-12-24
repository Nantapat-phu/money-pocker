import { mainAccount } from './accounts'
import { addDays, addMonths, dayOfMonth, daysInMonth, firstOfMonth, makeDay, monthOf, weekdayOf, yearOf } from './dates'
import { IN_FUTURE, NAME_LENGTH } from './entries'
import { msg, RuleError } from './errors'
import { guessCategory, type NameModel } from './guess-category'
import words from './line-words.json'
import { parseAmount } from './money'
import type { Account, Day, Ledger, Satang } from './types'

export type Line = {
  name: string
  amount: Satang | null
  day: Day | null
  accountId: number
  categoryId: number | null
  kind: 'income' | 'expense'
  /** Why it cannot be added yet. A category that is not known is not a problem of the line: the user chooses one. */
  problem: RuleError | null
}
const MISSING_AMOUNT = msg('Add the amount, such as 65.')
const NO_SUCH_DATE = msg('There is no such date.')

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const BUDDHIST_ERA = 543
const MOST_DAYS_AGO = 3650

const literal = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const anyOf = (list: readonly string[]) => list.map(literal).join('|')
const monthNames = MONTHS.flatMap((name, i) => [name, words.months[i]!, words.shortMonths[i]!, ...(i === 8 ? ['sept'] : []), name.slice(0, 3)].map((text) => ({ text, month: i + 1 })))
const MONTH = `(${anyOf(monthNames.map((m) => m.text))})(?![a-z])`
const DIGIT = /\d/

/** A piece of text that gets shorter with everything that is understood. What is left at the end is the name. */
class Rest {
  constructor(public text: string) {}
  /** Takes a pattern out and hands over what it found. `isWanted` can still leave it where it is. */
  take(pattern: RegExp, isWanted: (match: RegExpMatchArray, without: string) => boolean = () => true): RegExpMatchArray | null {
    const match = this.text.match(pattern)
    if (!match) return null
    const without = `${this.text.slice(0, match.index)} ${this.text.slice(match.index! + match[0].length)}`
    if (!isWanted(match, without)) return null
    this.text = without
    return match
  }
}

/**
 * Reads one line such as "coffee 65 yesterday KBank" by fixed rules, in English and Thai.
 * Nothing is guessed about a date or an amount: what is not clear comes back as a problem.
 */
export function readLine(text: string, ledger: Ledger, today: Day, model?: NameModel): Line {
  const rest = new Rest(` ${text.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))} `)
  const saysIncome = Boolean(rest.take(new RegExp(`^\\s*(?:\\+|(?:received|got)\\s|${anyOf(words.received)})`, 'i')))
  const date = attempt(() => takeDay(rest, today))
  const account = takeAccount(rest, ledger.accounts)
  const paid = attempt(() => takeAmount(rest))
  const name = nameFrom(rest.text)

  const spending = saysIncome ? null : guessCategory(ledger, name, 'expense', model)
  const earning = guessCategory(ledger, name, 'income')
  const isIncome = saysIncome || (earning !== null && earning.length > (spending?.length ?? 0))
  return {
    name,
    amount: paid.value ?? null,
    day: date.value ?? null,
    accountId: account.id,
    categoryId: (isIncome ? earning : spending)?.categoryId ?? null,
    kind: isIncome ? 'income' : 'expense',
    problem: date.refusal ?? (name ? null : new RuleError(msg('Add what it was for, such as coffee.'))) ?? paid.refusal ?? null,
  }
}
function attempt<T>(work: () => T): { value?: T; refusal?: RuleError } {
  try {
    return { value: work() }
  } catch (error) {
    if (error instanceof RuleError) return { refusal: error }
    throw error
  }
}
const nameFrom = (text: string) => {
  const name = text.replace(/\s+/g, ' ').replace(/^[ ,.;:-]+|[ ,;:-]+$/g, '').slice(0, NAME_LENGTH)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function takeDay(rest: Rest, today: Day): Day {
  const ago = (days: number) => addDays(today, -Math.min(days, MOST_DAYS_AGO))
  if (rest.take(new RegExp(`\\bday before yesterday\\b|${anyOf(words.twoDaysAgo)}`, 'i'))) return ago(2)
  if (rest.take(new RegExp(`\\byesterday\\b|${anyOf(words.yesterday)}`, 'i'))) return ago(1)
  if (rest.take(new RegExp(`\\btoday\\b|${anyOf(words.today)}`, 'i'))) return today
  if (rest.take(new RegExp(`\\btomorrow\\b|${anyOf(words.tomorrow)}`, 'i'))) throw new RuleError(IN_FUTURE)

  const days = rest.take(new RegExp(`(\\d+)\\s*(?:days? ago\\b|${anyOf(words.daysAgo)})`, 'i'))
  if (days) return ago(Number(days[1]))

  // a month before the day can also be a name, such as May, so there has to be an amount left
  const date =
    rest.take(new RegExp(`(?:${words.onThe}\\s*|\\bon\\s+)?(?<!\\d)(\\d{1,2})\\s*${MONTH}`, 'i')) ??
    rest.take(new RegExp(`(?<![a-z])${MONTH}\\s+(\\d{1,2})(?![\\d,.])`, 'i'), (_, without) => DIGIT.test(without))
  if (date) {
    const [number, word] = DIGIT.test(date[1]!) ? [date[1], date[2]] : [date[2], date[1]]
    const month = monthNames.find((m) => m.text === word!.toLowerCase())!.month
    return dayNear(Number(number), month, takeYear(rest, today), today)
  }
  const onThe = rest.take(new RegExp(`${words.onThe}\\s*(\\d{1,2})(?!\\d)|\\bon the (\\d{1,2})(?:st|nd|rd|th)\\b`, 'i'))
  if (onThe) return lastDayNumbered(Number(onThe[1] ?? onThe[2]), today)

  const weekday = rest.take(new RegExp(`${words.weekday}(?:${words.weekdays.map((name) => `(${name})`).join('|')})|(?:\\b(?:on|last)\\s+)?\\b(?:${WEEKDAYS.map((name) => `(${name})`).join('|')})\\b`, 'i'))
  if (weekday) return ago((weekdayOf(today) - (weekday.slice(1).findIndex(Boolean) % 7) + 7) % 7)
  return today
}

/** A year right after the date. A number that could also be the only amount is not one. */
function takeYear(rest: Rest, today: Day): number | null {
  let year: number | null = null
  rest.take(/(?<![\d.,])(\d{4})(?![\d.,])/, (match, without) => {
    const typed = Number(match[1])
    const found = typed > yearOf(today) + BUDDHIST_ERA / 2 ? typed - BUDDHIST_ERA : typed
    const isYear = Math.abs(yearOf(today) - found) <= 5 && DIGIT.test(without)
    if (isYear) year = found
    return isYear
  })
  return year
}
/** Without a year it is this year, or last year when that was not long ago. */
function dayNear(number: number, month: number, year: number | null, today: Day): Day {
  const on = (y: number) => (number >= 1 && number <= daysInMonth(y, month) ? makeDay(y, month, number) : null)
  const thisYear = on(year ?? yearOf(today))
  if (thisYear && thisYear <= today) return thisYear
  const lastYear = year ? null : on(yearOf(today) - 1)
  if (lastYear && lastYear >= addMonths(today, -6)) return lastYear
  throw new RuleError(thisYear ? IN_FUTURE : NO_SUCH_DATE)
}
function lastDayNumbered(number: number, today: Day): Day {
  if (number < 1 || number > 31) throw new RuleError(NO_SUCH_DATE)
  let month = number > dayOfMonth(today) ? addMonths(firstOfMonth(today), -1) : firstOfMonth(today)
  while (daysInMonth(yearOf(month), monthOf(month)) < number) month = addMonths(month, -1)
  return addDays(month, number - 1)
}

/** The account that is named, by its name, its bank or what kind it is. Without one it is the main account. */
function takeAccount(rest: Rest, all: Account[]): Account {
  const main = mainAccount(all)!
  const accounts = [main, ...all.filter((a) => !a.removed_at && a.id !== main.id)] // the main one is looked at first
  const calls = accounts.flatMap((account) => {
    const bank = account.bank_name?.toLowerCase()
    return [
      account.name.toLowerCase(),
      ...(bank ? [bank, ...words.banks.filter((names) => names.some((name) => bank.includes(name))).flat()] : []),
      ...(account.kind === 'bank' ? [] : words.accountKinds[account.kind]),
    ].map((word) => ({ word, account }))
  })
  for (const { word, account } of calls.toSorted((a, b) => b.word.length - a.word.length)) {
    const pattern = new RegExp(`(?:${anyOf(words.from)}|\\b(?:from|with|by|via|into)\\b)?\\s*(?<![a-z0-9])${literal(word)}(?![a-z0-9])`, 'i')
    // "cash 500" is an entry called Cash, not one without a name
    if (rest.take(pattern, (_, without) => /\p{L}/u.test(without))) return account
  }
  return main
}

function takeAmount(rest: Rest): Satang {
  const baht = `baht|thb|฿|${anyOf(words.baht)}`
  const found =
    rest.take(/฿\s*(\d[\d,]*(?:\.\d+)?)/) ??
    rest.take(new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:${baht})`, 'i')) ??
    takeLastNumber(rest)
  if (!found) throw new RuleError(MISSING_AMOUNT)
  const amount = parseAmount(found[1]!, { allowZero: true })
  if (!amount) throw new RuleError(MISSING_AMOUNT)
  return amount
}
/** The last number that is not part of a name, such as 7-Eleven, and does not count something, such as 2 bottles in Thai. */
function takeLastNumber(rest: Rest) {
  const countsOrNames = new RegExp(`^(?:[a-z-]|\\s*(?:${anyOf(words.counts)}))`, 'i')
  const last = [...rest.text.matchAll(/(?<![a-z0-9.,-])\d[\d,]*(?:\.\d+)?/gi)].filter((m) => !countsOrNames.test(rest.text.slice(m.index + m[0].length))).at(-1)
  if (!last) return null
  rest.text = `${rest.text.slice(0, last.index)} ${rest.text.slice(last.index + last[0].length)}`
  return [last[0], last[0]]
}
