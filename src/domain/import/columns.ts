import { textOf, type Cell, readAmount } from './cells'
import words from './column-words.json'

/** What a column of a file can be. */
export const FIELDS = ['day', 'name', 'category', 'amount', 'moneyIn', 'moneyOut', 'kind', 'account', 'none'] as const
export type Field = (typeof FIELDS)[number]
export type Table = { header: string[]; rows: Cell[][] }

const LATIN = /^[a-z ]+$/
const clean = (text: string) => text.toLowerCase().replace(/\(.*?\)|[_*:]/g, ' ').replace(/\s+/g, ' ').trim()
const holds = (title: string, word: string) => (LATIN.test(word) ? new RegExp(`(?<![a-z])${word}(?![a-z])`).test(title) : title.includes(word))
const isOneOf = (list: string[], cell: Cell | undefined) => list.includes(clean(textOf(cell)))

export const isIncomeWord = (cell: Cell | undefined) => isOneOf(words.income, cell)
export const isExpenseWord = (cell: Cell | undefined) => isOneOf(words.expense, cell)

/** What each column most likely is. A title that is exactly a known word goes before one that only holds it. */
export function guessFields({ header, rows }: Table): Field[] {
  const fields = header.map((): Field => 'none')
  const titles = header.map(clean)
  const isFree = (field: Field) => !fields.includes(field) && !(field === 'amount' && (fields.includes('moneyIn') || fields.includes('moneyOut')))
  const give = (matches: (title: string, word: string) => boolean) => {
    for (const [field, known] of Object.entries(words.fields) as [Field, string[]][]) {
      const at = known.map((word) => titles.findIndex((title, i) => fields[i] === 'none' && title && matches(title, word) && !words.ignored.some((other) => holds(title, other)))).find((i) => i >= 0)
      if (at !== undefined && isFree(field)) fields[at] = field
    }
  }
  give((title, word) => title === word)
  titles.forEach((title, i) => {
    if (fields[i] !== 'none' || !words.type.includes(title)) return
    const says = rows.some((row) => isIncomeWord(row[i]) || isExpenseWord(row[i])) ? 'kind' : 'category'
    if (isFree(says)) fields[i] = says
  })
  give(holds)
  return fields
}

/** Another choice for one column. Every field is used once, and an amount is either one column or money in and out. */
export function withField(fields: Field[], at: number, field: Field): Field[] {
  const clashes: Field[] = field === 'none' ? [] : field === 'amount' ? ['amount', 'moneyIn', 'moneyOut'] : field === 'moneyIn' || field === 'moneyOut' ? [field, 'amount'] : [field]
  return fields.map((now, i) => (i === at ? field : clashes.includes(now) ? 'none' : now))
}
/** What a file cannot do without. */
export const missingFields = (fields: Field[]): ('day' | 'amount')[] => [
  ...(fields.includes('day') ? [] : (['day'] as const)),
  ...(['amount', 'moneyIn', 'moneyOut'] as const).some((field) => fields.includes(field)) ? [] : (['amount'] as const),
] // prettier-ignore

/** True when nothing in the file says whether an amount came in or went out. */
export function hasOnlyPlainAmounts({ rows }: Table, fields: Field[]): boolean {
  const at = fields.indexOf('amount')
  return at >= 0 && !fields.includes('kind') && !rows.some((row) => isBelowZero(row[at]))
}
function isBelowZero(cell: Cell | undefined) {
  try {
    return readAmount(cell).satang < 0
  } catch {
    return false
  }
}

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
  return { header: headerOf(filled[at]!), rows: filled.slice(at + 1) }
}
