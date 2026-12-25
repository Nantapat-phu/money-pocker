import { isLikeDay, readAmount, textOf, type Cell } from './cells'
import words from './column-words.json'

/** What a column of a file can be. */
export const FIELDS = ['day', 'name', 'category', 'amount', 'moneyIn', 'moneyOut', 'kind', 'account', 'note', 'none'] as const
export type Field = (typeof FIELDS)[number]
export type Table = { header: string[]; rows: Cell[][] }

const LATIN = /^[a-z ]+$/
const clean = (text: string) => text.toLowerCase().replace(/\(.*?\)|[_*:]/g, ' ').replace(/\s+/g, ' ').trim()
const holds = (title: string, word: string) => (LATIN.test(word) ? new RegExp(`(?<![a-z])${word}(?![a-z])`).test(title) : title.includes(word))
const isOneOf = (list: string[], cell: Cell | undefined) => list.includes(clean(textOf(cell)))

export const isIncomeWord = (cell: Cell | undefined) => isOneOf(words.income, cell)
export const isExpenseWord = (cell: Cell | undefined) => isOneOf(words.expense, cell)
/** A category such as Gift can be money in or out, so its name does not tell. */
export const isEitherWay = (category: string) => isOneOf(words.eitherWay, category)
/** Too short to mean something inside a longer title, such as "Amount in THB". */
const ONLY_ALONE = ['in', 'out']
const holdsOne = (title: string, list: string[]) => list.some((word) => holds(title, word))
const amountOf = (cell: Cell | undefined) => {
  try {
    return readAmount(cell).satang
  } catch {
    return null
  }
}

/** What each column most likely is. A title that is exactly a known word goes before one that only holds it. */
export function guessFields({ header, rows }: Table): Field[] {
  const fields = header.map((): Field => 'none')
  const titles = header.map(clean)
  const isFree = (field: Field) => !clashesOf(field).some((other) => fields.includes(other))
  /** The kind when the column holds words such as Income, or else this. */
  const kindOr = (i: number, other: Field) => (rows.some((row) => isIncomeWord(row[i]) || isExpenseWord(row[i])) ? 'kind' : other)
  const giveTitle = (i: number, field: Field) => {
    if (fields[i] === 'none' && isFree(field)) fields[i] = field
  }
  const give = (matches: (title: string, word: string) => boolean) => {
    for (const [field, known] of Object.entries(words.fields) as [Field, string[]][]) {
      const at = known.map((word) => titles.findIndex((title, i) => fields[i] === 'none' && title && matches(title, word) && !words.ignored.some((other) => holds(title, other)))).find((i) => i >= 0)
      if (at !== undefined && isFree(field)) fields[at] = field
    }
  }
  give((title, word) => title === word)
  titles.forEach((title, i) => {
    if (words.type.includes(title)) giveTitle(i, kindOr(i, 'category'))
    // one column for both, such as "Income/Expense"
    else if (holdsOne(title, words.fields.moneyIn) && holdsOne(title, words.fields.moneyOut)) giveTitle(i, kindOr(i, 'amount'))
  })
  give((title, word) => !ONLY_ALONE.includes(word) && holds(title, word))
  return fields
}

/** Every field is used once, and an amount is either one column or money in and out. */
const clashesOf = (field: Field): Field[] => (field === 'none' ? [] : field === 'amount' ? ['amount', 'moneyIn', 'moneyOut'] : field === 'moneyIn' || field === 'moneyOut' ? [field, 'amount'] : [field])
/** Another choice for one column. */
export function withField(fields: Field[], at: number, field: Field): Field[] {
  const clashes = clashesOf(field)
  return fields.map((now, i) => (i === at ? field : clashes.includes(now) ? 'none' : now))
}
/** What a file cannot do without. */
export const missingFields = (fields: Field[]): ('day' | 'amount')[] => [
  ...(fields.includes('day') ? [] : (['day'] as const)),
  ...(['amount', 'moneyIn', 'moneyOut'] as const).some((field) => fields.includes(field)) ? [] : (['amount'] as const),
] // prettier-ignore

/** With this many amounts below zero, or fewer, they are refunds and not the spending. */
const FEW = 0.2
/** True when nothing says of some amounts whether they came in or went out. A few with a minus sign, such as refunds, do not say it of the rest. */
export function hasPlainAmounts({ rows }: Table, fields: Field[]): boolean {
  const [at, kind] = [fields.indexOf('amount'), fields.indexOf('kind')]
  if (at < 0) return false
  // spending that is written with a minus sign says what the others are
  if (kind >= 0 && rows.some((row) => isExpenseWord(row[kind]) && (amountOf(row[at]) ?? 0) < 0)) return false
  const unsaid = rows.filter((row) => kind < 0 || textOf(row[kind]) === '').map((row) => amountOf(row[at]) ?? 0)
  const below = unsaid.filter((amount) => amount < 0).length
  return unsaid.some((amount) => amount > 0) && below <= unsaid.length * FEW
}

/** True when a few amounts have a minus sign. They can be refunds among the spending, or the only spending there is, so nothing is guessed. */
export const hasMixedAmounts = (table: Table, fields: Field[]): boolean => hasPlainAmounts(table, fields) && table.rows.some((row) => (amountOf(row[fields.indexOf('amount')]) ?? 0) < 0)

const HEADER_WITHIN = 20
/** Finds the names of the columns, which can be under a title, and drops empty rows. */
export function tableIn(cells: Cell[][]): Table | null {
  const isFilled = (row: Cell[]) => row.some((cell) => textOf(cell) !== '')
  const headerOf = (row: Cell[]) => row.map((cell) => textOf(cell).replace(/\s+/g, ' '))
  const filled = cells.filter(isFilled)
  const first = filled.slice(0, HEADER_WITHIN)
  const isComplete = (row: Cell[]) => missingFields(guessFields({ header: headerOf(row), rows: [] })).length === 0
  const at = [first.findIndex(isComplete), first.findIndex((row) => row.filter((cell) => textOf(cell) !== '').length > 1)].find((i) => i >= 0)
  if (at === undefined) return null
  // a file without names for its columns starts with an entry
  const isEntry = !isComplete(filled[at]!) && filled[at]!.some(isLikeDay) && filled[at]!.some((cell) => amountOf(cell) !== null)
  return isEntry ? { header: filled[at]!.map(() => ''), rows: filled.slice(at) } : { header: headerOf(filled[at]!), rows: filled.slice(at + 1) }
}
