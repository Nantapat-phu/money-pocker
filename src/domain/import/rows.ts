import { mainAccount } from '../ledger/accounts'
import { NAME_LENGTH, NOTE_LENGTH } from '../ledger/entries'
import { msg, RuleError, type Params } from '../errors'
import { guesser, placeOf, type NameModel } from '../reading/guess-category'
import { change } from '../ledger/ledger'
import { baht } from '../money'
import { accountNamed } from '../reading/read-line'
import type { Category, Day, Ledger, Satang } from '../types'
import { timesUsual, usualAmount } from '../ledger/usual-amount'
import { readAmount, readDay, textOf, type Cell } from './cells'
import columnWords from './column-words.json'
import { hasPlainAmounts, isEitherWay, isExpenseWord, isIncomeWord, type Field, type Table } from './columns'

type Kind = Category['kind']
/** The host takes about 4 MB in one request. Only thousands of long notes come near it. */
export const MOST_BYTES = 4_000_000
/** How large something is on its way to the server. A Thai letter counts as 3. */
export const weightOf = (sent: unknown) => new TextEncoder().encode(JSON.stringify(sent)).length

export type Said = { message: string; params?: Params }
export type ImportRow = {
  /** Where it is in the file, from 0. */
  index: number
  day: Day | null
  /** The date and the amount as they are in the file, for a row that cannot be read. */
  typed: { day: string; amount: string }
  name: string
  /** The file has no name for it, so it is called after its category. */
  isNameless: boolean
  kind: Kind
  /** Above 0, or 0 when it cannot be read. */
  amount: Satang
  categoryId: number | null
  /** What the file calls it. */
  fileCategory: string
  /** Nothing in the file says what it is, so the category is only a place to start. */
  isUnsure: boolean
  accountId: number
  /** The account in the file when the site does not know it, or nothing when the file does not say. */
  unknownAccount: string | null
  /** What the user wrote about it, or nothing. */
  note: string
  /** What was changed in it, and what looks odd. */
  notes: Said[]
  /** Why it is left out. */
  problem: Said | null
}
export type ReadRows = {
  ledger: Ledger
  today: Day
  table: Table
  fields: Field[]
  /** What amounts are when nothing in the file says it. */
  plainKind: Kind
  /** Accounts that were chosen for names the site does not know. The empty name is for rows without one. */
  accountFor: Record<string, number>
  /** Categories that were chosen for names the site does not know, by `fileGroup`. */
  categoryFor?: Record<string, number>
  /** The categories there were when the file was opened. One that is made for a name in it does not turn money in into money out. */
  firstCategories?: Category[]
  /** Categories that were chosen for one row, by its index. They go first. */
  chosen: Record<number, number>
  /** What the site saves for a name of its own that was written in the language of the page. */
  nameOf?: (text: string) => string
  model?: NameModel
}

const OPPOSITE = { income: 'expense', expense: 'income' } as const
const lower = (text: string) => text.trim().toLowerCase()
/** Rows with the same category in the file, when they are all spending or all income. */
export const fileGroup = ({ kind, fileCategory }: Pick<ImportRow, 'kind' | 'fileCategory'>) => `${kind} ${lower(fileCategory)}`
const EMPTY_AMOUNT = msg('The amount is empty.')
const TWO_AMOUNTS = msg('This row has money in and money out.')
const NOT_BOTH = msg('Only income and spending come in. Add this one by hand.')

/** Turns the rows of a file into entries, and says of each one what was changed, what looks odd and why it is left out. */
export function readRows({ ledger, today, table, fields, plainKind, accountFor, categoryFor = {}, firstCategories = ledger.categories, chosen, nameOf = (text) => text, model }: ReadRows): ImportRow[] {
  const at = Object.fromEntries(fields.map((field, i) => [field, i])) as Partial<Record<Field, number>>
  const cell = (row: Cell[], field: Field) => (at[field] === undefined ? null : row[at[field]])
  const isPlain = hasPlainAmounts(table, fields)
  const main = mainAccount(ledger.accounts)!
  const accountOf = remember((name: string) => accountNamed(name, ledger)?.id ?? null)
  const saved = remember(nameOf)
  const categoryOf = categoryFinder(ledger, saved, model)
  const calledFirst = nameFinder(firstCategories, saved)
  const isIncome = (typed: string) => typed !== '' && !calledFirst('expense', typed) && calledFirst('income', typed) !== undefined && !isEitherWay(typed)
  const usualOf = remember((id: number) => usualAmount(ledger.transactions, id))

  const read = (row: Cell[], index: number): ImportRow => {
    const problems: Said[] = []
    const notes: Said[] = []
    const attempt = <T>(work: () => T) => {
      try {
        return work()
      } catch (error) {
        if (!(error instanceof RuleError)) throw error
        problems.push({ message: error.message, params: error.params })
        return null
      }
    }
    const date = attempt(() => readDay(cell(row, 'day'), today))
    if (date && date.day > today) problems.push({ message: msg('This date has not come yet.') })
    if (date?.isBuddhist) notes.push({ message: msg('The year was changed from {from} to {to}.'), params: { from: String(Number(date.day.slice(0, 4)) + 543), to: date.day.slice(0, 4) } })

    const typedCategory = textOf(cell(row, 'category'))
    const money = attempt(() => {
      const found = amountIn((field) => cell(row, field))
      // what is called after a category for income is income, whatever the rest of the file is
      const positive = isPlain && !isIncome(typedCategory) ? plainKind : 'income'
      const kind = found.kind ?? (found.satang < 0 ? OPPOSITE[positive] : positive)
      return { ...found, amount: Math.abs(found.satang), kind }
    })
    if (money?.isRounded) notes.push({ message: msg('The amount was rounded from {from}.'), params: { from: textOf(money.cell) } })
    const { amount = 0, kind = plainKind } = money ?? {}

    const typedName = saved([...textOf(cell(row, 'name')).replace(/\s+/g, ' ')].slice(0, NAME_LENGTH).join(''))
    const category = categoryOf(kind, typedCategory, typedName, chosen[index], categoryFor[fileGroup({ kind, fileCategory: typedCategory })])
    if (!category) problems.push({ message: msg('There is no category for it. Make one in Settings first.') })
    const name = typedName || category?.category.name || typedCategory
    const usual = kind === 'expense' && category ? usualOf(category.category.id) : null
    const times = timesUsual(amount, usual)
    if (times) notes.push({ message: msg('About {times} times your usual {amount}. Check for an extra 0.'), params: { times, amount: baht(usual!) } })

    const typedNote = [...textOf(cell(row, 'note'))]
    if (typedNote.length > NOTE_LENGTH) notes.push({ message: msg('The note was cut at {max} characters.'), params: { max: NOTE_LENGTH } })

    const typedAccount = textOf(cell(row, 'account'))
    const known = typedAccount ? accountOf(typedAccount) : null
    return {
      index, name, kind, amount, notes,
      note: typedNote.slice(0, NOTE_LENGTH).join('').trim(),
      isNameless: !typedName,
      day: date?.day ?? null,
      typed: { day: textOf(cell(row, 'day')), amount: ['amount', 'moneyIn', 'moneyOut'].map((field) => textOf(cell(row, field as Field))).filter(Boolean).join(' / ') },
      categoryId: category?.category.id ?? null,
      fileCategory: typedCategory,
      isUnsure: category?.isUnsure ?? false,
      accountId: known ?? accountFor[typedAccount] ?? main.id,
      unknownAccount: known === null ? typedAccount : null,
      problem: problems[0] ?? null,
    } // prettier-ignore
  }
  return markRepeats(table.rows.map(read), ledger)
}

/** The amount of a row. `kind` is there when its column says it. */
function amountIn(cell: (field: Field) => Cell | undefined): { satang: Satang; isRounded: boolean; cell: Cell | undefined; kind?: Kind } {
  const kindCell = cell('kind')
  const single = cell('amount')
  if (textOf(single) !== '' || (textOf(cell('moneyIn')) === '' && textOf(cell('moneyOut')) === '')) {
    const says = isIncomeWord(kindCell) ? 'income' : isExpenseWord(kindCell) ? 'expense' : undefined
    if (!says && textOf(kindCell) !== '') throw new RuleError(NOT_BOTH)
    const amount = readAmount(single)
    // income below zero is money that was taken back
    return { ...amount, cell: single, ...(says && { kind: amount.satang < 0 ? 'expense' : says }) }
  }
  // a 0 in the other column is the same as nothing
  const isFilled = (field: Field) => !/^[-฿\s0.]*$/.test(textOf(cell(field)))
  const [isIn, isOut] = [isFilled('moneyIn'), isFilled('moneyOut')]
  if (isIn && isOut) throw new RuleError(TWO_AMOUNTS)
  if (!isIn && !isOut) throw new RuleError(EMPTY_AMOUNT)
  const used = cell(isIn ? 'moneyIn' : 'moneyOut')
  const amount = readAmount(used)
  // less than nothing came in, such as a payment that was taken back. Money out is often written with a minus sign
  return { ...amount, cell: used, kind: isIn && amount.satang > 0 ? 'income' : 'expense' }
}

/** Looks a category up by what was chosen, by what the file says, and then by the name of the entry. */
function categoryFinder(ledger: Ledger, saved: (text: string) => string, model?: NameModel) {
  const ofKind = byKind(ledger.categories)
  const fallback = { expense: ofKind.expense[0], income: ofKind.income.find((c) => c.name === 'Other') ?? ofKind.income[0] }
  const guess = { expense: remember(guesser(ledger, 'expense', model)), income: remember(guesser(ledger, 'income')) }
  const called = nameFinder(ledger.categories, saved)

  const others: Partial<Record<string, string[]>> = columnWords.categories
  /** "Entertainment & Social" is Entertainment. When it holds two of them, the first one counts. */
  const namedIn = (kind: Kind) => remember((typed: string) => {
    const places = ofKind[kind].flatMap((category) => [category.name, ...(others[category.name] ?? [])].map((word) => ({ category, at: placeOf(lower(word), lower(typed)) })))
    return places.filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)[0]?.category
  })
  const named = { expense: namedIn('expense'), income: namedIn('income') }
  // the model knows things that are bought, not what people call a group of them
  const fromWords = { expense: remember(guesser(ledger, 'expense')), income: guess.income }

  return (kind: Kind, typed: string, name: string, chosenId?: number, groupId?: number): { category: Category; isUnsure: boolean } | null => {
    const byId = (id: number | undefined) => ofKind[kind].find((c) => c.id === id)
    const sure = (typed ? (called(kind, typed) ?? named[kind](typed) ?? byId(fromWords[kind](typed)?.categoryId)) : undefined) ?? byId(guess[kind](name)?.categoryId)
    const ofGroup = byId(groupId)
    const category = byId(chosenId) ?? ofGroup ?? sure ?? fallback[kind]
    return category ? { category, isUnsure: !sure && !ofGroup } : null
  }
}
function byKind(categories: Category[]) {
  const usable = categories.filter((c) => !c.is_hidden)
  return { expense: usable.filter((c) => c.kind === 'expense'), income: usable.filter((c) => c.kind === 'income') }
}
/** Finds a category by its name, in either language. */
function nameFinder(categories: Category[], saved: (text: string) => string) {
  const ofKind = byKind(categories)
  return (kind: Kind, name: string) => ofKind[kind].find((c) => [name, saved(name)].some((typed) => lower(typed) === lower(c.name)))
}

/** Leaves out as many equal rows as the site has already, and tells of equal rows inside the file. */
function markRepeats(rows: ImportRow[], ledger: Ledger): ImportRow[] {
  const keyOf = (day: Day, name: string, signed: Satang) => `${day} ${signed} ${lower(name)}`
  const there = countBy(ledger.transactions, (t) => keyOf(t.happened_on, t.name, change(t)))
  const rowKey = (row: ImportRow, name = row.name) => (row.problem ? null : keyOf(row.day!, name, row.kind === 'income' ? row.amount : -row.amount))
  const marked = rows.map((row): ImportRow => {
    // one that was called after its category had maybe another category then
    const names = row.isNameless ? [row.name, ...ledger.categories.map((c) => c.name)] : [row.name]
    const key = names.map((name) => rowKey(row, name)).find((key) => key !== null && there.get(key))
    if (!key) return row
    there.set(key, there.get(key)! - 1)
    return { ...row, problem: { message: msg('Already in your entries.') } }
  })
  const inFile = countBy(marked, (row) => rowKey(row))
  return marked.map((row) => ((inFile.get(rowKey(row)) ?? 0) > 1 && !row.problem ? { ...row, notes: [...row.notes, { message: msg('Another row in this file looks the same.') }] } : row))
}
function countBy<T, K>(items: T[], key: (item: T) => K) {
  const counts = new Map<K, number>()
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  return counts
}
/** The same question has the same answer, and a file asks it many times. */
function remember<K, V>(work: (key: K) => V) {
  const known = new Map<K, V>()
  return (key: K): V => {
    if (!known.has(key)) known.set(key, work(key))
    return known.get(key)!
  }
}
