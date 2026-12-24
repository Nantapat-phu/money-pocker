import { msg, RuleError } from '@/domain/errors'
import type { Cell } from '@/domain/import/cells'
import { missingFields, guessFields, tableIn, type Table } from '@/domain/import/columns'
import { countOf } from '@/i18n/format'

export type Sheet = { name: string; table: Table }
const MOST_BYTES = 5 * 1024 * 1024
export const MOST_ROWS = 5000

/** Opens a file on this device. The sheet that looks most like a list of entries comes first. */
export async function readFile(file: File): Promise<Sheet[]> {
  const type = /\.(\w+)$/.exec(file.name.toLowerCase())?.[1]
  if (type === 'xls') throw new RuleError(msg('This is an old Excel file. Save it as .xlsx in Excel, then choose it again.'))
  if (type !== 'xlsx' && type !== 'csv') throw new RuleError(msg('Choose an Excel file (.xlsx) or a CSV file (.csv).'))
  if (file.size === 0) throw new RuleError(msg('This file is empty.'))
  if (file.size > MOST_BYTES) throw new RuleError(msg('This file is larger than 5 MB. Split it into smaller files.'))

  const read = type === 'xlsx' ? excelSheets(file) : csvSheet(file)
  const sheets = await read.catch(() => {
    throw new RuleError(msg('This file could not be opened. It may be damaged, or not be what its name says.'))
  })
  const tables = sheets.flatMap(({ name, cells }) => {
    const table = tableIn(cells)
    return table && table.rows.length ? [{ name, table }] : []
  })
  if (!tables.length) throw new RuleError(msg('There are no rows in this file.'))
  const isUsable = ({ table }: Sheet) => missingFields(guessFields(table)).length === 0
  const sorted = tables.toSorted((a, b) => Number(isUsable(b)) - Number(isUsable(a)))
  if (sorted[0]!.table.rows.length > MOST_ROWS) throw new RuleError(msg('This file has {count} rows. Bring in up to {max} at a time.'), { count: countOf(sorted[0]!.table.rows.length), max: countOf(MOST_ROWS) })
  return sorted.filter(({ table }) => table.rows.length <= MOST_ROWS)
}

async function excelSheets(file: File): Promise<{ name: string; cells: Cell[][] }[]> {
  const { default: readExcel } = await import('read-excel-file/universal-single-thread')
  return (await readExcel(await file.arrayBuffer())).map(({ sheet, data }) => ({ name: sheet, cells: data as Cell[][] }))
}
async function csvSheet(file: File): Promise<{ name: string; cells: Cell[][] }[]> {
  const bytes = await file.arrayBuffer()
  const text = decode(bytes)
  if (text.includes('\0')) throw new Error('not text')
  const { default: Papa } = await import('papaparse')
  return [{ name: file.name, cells: Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' }).data }]
}
/** Excel on a Thai computer writes CSV in its own Thai letters, not in UTF-8. */
function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-874').decode(bytes)
  }
}
