import { mainAccount } from '../ledger/accounts'
import { addDays, addMonths, dayOfMonth, daysInMonth, firstOfMonth, makeDay, monthOf, weekdayOf, yearOf } from '../dates'
import { IN_FUTURE, NAME_LENGTH } from '../ledger/entries'
import { msg, RuleError } from '../errors'
import { guessCategory, type NameModel } from './guess-category'
import words from './line-words.json'
import { parseAmount } from '../money'
import type { Account, Day, Ledger, Satang } from '../types'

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
const TWO_WAYS = msg('Write baht after the amount, so it is not read as the date.')

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const BUDDHIST_ERA = 543
const MOST_DAYS_AGO = 3650

const literal = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const anyOf = (list: readonly string[]) => list.map(literal).join('|')
const monthNames = MONTHS.flatMap((name, i) => [name, words.months[i]!, words.shortMonths[i]!, ...(i === 8 ? ['sept'] : []), name.slice(0, 3)].map((text) => ({ text, month: i + 1 })))
export const MONTH = `(${anyOf(monthNames.map((m) => m.text))})(?![a-z])`
const AMOUNT = '\\d+(?:,\\d+)*(?:\\.\\d+)?'
const DAY = '(\\d{1,2})(?!\\d|[.,/]\\d)'
export const westernDigits = (text: string) => text.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
/** Where something was taken out, so that what stood on either side is not read as one piece. */
const TAKEN = '\0'

/** A piece of text that gets shorter with everything that is understood. What is left at the end is the name. */
class Rest {
  /** Where the last piece was taken out. */
  private end = 0
  constructor(public text: string) {}
  /** Takes a pattern out and hands over what it found. `isWanted` can still leave it where it is. */
  take(pattern: RegExp, isWanted: (match: RegExpMatchArray, without: string) => boolean = () => true): RegExpMatchArray | null {
    const match = this.text.match(pattern)
    if (!match) return null
    const without = `${this.text.slice(0, match.index)} ${TAKEN} ${this.text.slice(match.index! + match[0].length)}`
    if (!isWanted(match, without)) return null
    this.end = match.index! + TAKEN.length + 2
    this.text = without
    return match
  }
  /** Takes what follows the last piece. */
  takeNext(pattern: string, isWanted: (match: RegExpMatchArray, without: string) => boolean) {
    return this.take(new RegExp(`(?<=^[^]{${this.end}}[\\s,]*)${pattern}`, 'i'), isWanted)
  }
}

/**
 * Reads one line such as "coffee 65 yesterday KBank" by fixed rules, in English and Thai.
 * Nothing is guessed about a date or an amount: what is not clear comes back as a problem.
 */
export function readLine(text: string, ledger: Ledger, today: Day, model?: NameModel): Line {
  const rest = new Rest(` ${westernDigits(text)} `)
  const saysIncome = Boolean(rest.take(new RegExp(`^\\s*(?:\\+|(?:received|got)\\s|${anyOf(words.received)})`, 'i')))
  const baht = `baht|thb|฿|${anyOf(words.baht)}`
  const marked = rest.take(new RegExp(`฿\\s*(${AMOUNT})|(${AMOUNT})\\s*(?:${baht})`, 'i'))
  const date = attempt(() => takeDay(rest, today, Boolean(marked)))
  const account = takeAccount(rest, ledger.accounts)
  const paid = attempt(() => amountOf(marked?.[1] ?? marked?.[2] ?? takeLastNumber(rest)))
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
  const name = text.replaceAll(TAKEN, ' ').replace(/\s+/g, ' ').replace(/^[ ,.;:-]+|[ ,;:-]+$/g, '').slice(0, NAME_LENGTH)
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function takeDay(rest: Rest, today: Day, hasAmount: boolean): Day {
  const ago = (days: number) => addDays(today, -Math.min(days, MOST_DAYS_AGO))
  if (rest.take(new RegExp(`\\bday before yesterday\\b|${anyOf(words.twoDaysAgo)}`, 'i'))) return ago(2)
  if (rest.take(new RegExp(`\\byesterday\\b|${anyOf(words.yesterday)}`, 'i'))) return ago(1)
  if (rest.take(new RegExp(`\\btoday\\b|${anyOf(words.today)}`, 'i'))) return today
  if (rest.take(new RegExp(`\\btomorrow\\b|${anyOf(words.tomorrow)}`, 'i'))) throw new RuleError(IN_FUTURE)

  const days = rest.take(new RegExp(`(\\d+)\\s*(?:days? ago\\b|${anyOf(words.daysAgo)})`, 'i'))
  if (days) return ago(Number(days[1]))

  const slashed = rest.take(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/)
  if (slashed) return dayNear(Number(slashed[1]), Number(slashed[2]), slashed[3] ? yearIn(slashed[3], today) : null, today)

  const leavesAmount = (_: unknown, without: string) => hasAmount || lastNumber(without) !== null
  const dayFirst = `(?:${words.onThe}\\s*|\\bon\\s+)?(?<!\\d|\\d[.,])(\\d{1,2})\\s*${MONTH}`
  const [between, before, , after] = rest.text.match(new RegExp(`${dayFirst}\\s+${DAY}`, 'i')) ?? []
  // "15 Nov 20" is 15 baht on 20 Nov or 20 baht on 15 Nov, unless the amount is somewhere else
  if (between && isDayNumber(before) && isDayNumber(after) && !leavesAmount(null, rest.text.replace(between, ' '))) throw new RuleError(TWO_WAYS)

  const date = between && !isDayNumber(before) && isDayNumber(after) ? null : rest.take(new RegExp(dayFirst, 'i'))
  if (date) return dayNear(Number(date[1]), monthNamed(date[2]!), takeYear(rest, today, leavesAmount), today)
  // a month before the day can also be a name, such as May, so there has to be an amount left
  const american = rest.take(new RegExp(`(?<![a-z])${MONTH}\\s+${DAY}`, 'i'), leavesAmount)
  if (american) return dayNear(Number(american[2]), monthNamed(american[1]!), takeYear(rest, today, leavesAmount), today)

  const onThe = rest.take(new RegExp(`${words.onThe}\\s*(\\d{1,2})(?!\\d)|\\bon the (\\d{1,2})(?:st|nd|rd|th)\\b`, 'i'))
  if (onThe) return lastDayNumbered(Number(onThe[1] ?? onThe[2]), today)

  const weekday = rest.take(new RegExp(`${words.weekday}(?:${words.weekdays.map((name) => `(${name})`).join('|')})|(?:\\b(?:on|last)\\s+)?\\b(?:${WEEKDAYS.map((name) => `(${name})`).join('|')})\\b`, 'i'))
  if (weekday) return ago((weekdayOf(today) - (weekday.slice(1).findIndex(Boolean) % 7) + 7) % 7)
  return today
}

export const monthNamed = (text: string) => monthNames.find((m) => m.text === text.toLowerCase())!.month
const isDayNumber = (text: string | undefined) => Number(text) >= 1 && Number(text) <= 31

/** A year right after the date, unless it is the only number that can be the amount. */
function takeYear(rest: Rest, today: Day, leavesAmount: (match: unknown, without: string) => boolean): number | null {
  const next = rest.takeNext('(\\d{4}|\\d{2})(?!\\d|[.,]\\d)', (match, without) => {
    const ago = yearOf(today) - yearIn(match[1]!, today)
    return (match[1]!.length === 4 ? Math.abs(ago) <= 5 : ago === 0 || ago === 1) && leavesAmount(match, without)
  })
  return next && yearIn(next[1]!, today)
}
/** Two or four digits, in the common or the Buddhist era, whichever is nearer to today. */
export function yearIn(digits: string, today: Day): number {
  const away = (year: number) => Math.abs(yearOf(today) - year)
  const [common, buddhist] = digits.length === 4 ? [Number(digits), Number(digits) - BUDDHIST_ERA] : [2000 + Number(digits), 2500 + Number(digits) - BUDDHIST_ERA]
  return away(common) <= away(buddhist) ? common : buddhist
}
/** Without a year it is this year, or last year when that was not long ago. */
function dayNear(number: number, month: number, year: number | null, today: Day): Day {
  const on = (y: number) => (month >= 1 && month <= 12 && number >= 1 && number <= daysInMonth(y, month) ? makeDay(y, month, number) : null)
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

/** Everything an account can be called: its name, its bank or what kind it is. */
function callsOf(all: Account[]) {
  const main = mainAccount(all)!
  const accounts = [main, ...all.filter((a) => !a.removed_at && a.id !== main.id)] // the main one is looked at first
  const names = accounts.map((account) => ({ word: account.name.toLowerCase(), account })) // a name goes before a bank with the same name
  return names.concat(accounts.flatMap((account) => {
    const bank = account.bank_name?.toLowerCase()
    return [
      ...(bank ? [bank, ...words.banks.filter((names) => names.some((name) => bank.includes(name))).flat()] : []),
      ...(account.kind === 'bank' ? [] : words.accountKinds[account.kind]),
    ].map((word) => ({ word, account }))
  }))
}
/** The account that is called exactly this, or that a card with this name pays from. */
export function accountNamed(name: string, { accounts, cards }: Pick<Ledger, 'accounts' | 'cards'>): Account | null {
  const called = name.trim().toLowerCase()
  const card = cards.find((c) => c.name.toLowerCase() === called)
  return callsOf(accounts).find((c) => c.word === called)?.account ?? accounts.find((a) => a.id === card?.account_id && !a.removed_at) ?? null
}
/** The account that is named, by its name, its bank or what kind it is. Without one it is the main account. */
function takeAccount(rest: Rest, all: Account[]): Account {
  const calls = callsOf(all)
  // a thing can be called like an account too, such as a leather wallet, so without a word like "from" that does not count
  const isAmbiguous = (word: string) => word === 'wallet' || !KNOWN_CALLS.has(word)
  for (const { word, account } of calls.toSorted((a, b) => b.word.length - a.word.length)) {
    const from = `(?:${anyOf(words.from)}|\\b(?:from|with|by|via|into)\\b)\\s*`
    const start = isAmbiguous(word) ? `(?:${from}|(?<=(?:^|[\\d,${TAKEN}])\\s*))` : `(?:${from})?`
    const pattern = new RegExp(`${start}(?<![a-z0-9])${literal(word)}(?![a-z0-9])`, 'i')
    // "cash 500" is an entry called Cash, not one without a name
    if (rest.take(pattern, (_, without) => /\p{L}/u.test(without))) return account
  }
  return mainAccount(all)!
}
const KNOWN_CALLS = new Set([...words.banks.flat(), ...Object.values(words.accountKinds).flat()])

function amountOf(text: string | null): Satang {
  const amount = text ? parseAmount(text, { allowZero: true }) : 0
  if (!amount) throw new RuleError(MISSING_AMOUNT)
  return amount
}
/** The last number that is not part of a name, such as 7-Eleven, and does not count something, such as 2 bottles in Thai. */
function lastNumber(text: string) {
  const countsOrNames = new RegExp(`^(?:[a-z/-]|\\s*(?:${anyOf(words.counts)}))`, 'i')
  return [...text.matchAll(new RegExp(`(?<![a-z0-9./-])${AMOUNT}`, 'gi'))].filter((m) => !countsOrNames.test(text.slice(m.index + m[0].length))).at(-1) ?? null
}
function takeLastNumber(rest: Rest): string | null {
  const last = lastNumber(rest.text)
  if (last) rest.text = `${rest.text.slice(0, last.index)} ${rest.text.slice(last.index + last[0].length)}`
  return last && last[0]
}
