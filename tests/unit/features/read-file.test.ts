import { expect, test } from 'vitest'
import writeExcel from 'write-excel-file/node'
import { guessFields } from '@/domain/import/columns'
import { readRows } from '@/domain/import/rows'
import type { RuleError } from '@/domain/errors'
import { readFile, type Sheet } from '@/features/import/read-file'
import { november, TODAY } from '../../support/november'

const HEADER = ['Day', 'Detail', 'Group', 'Baht', 'From', 'Memo']
const ROWS = Array.from({ length: 10 }, (_, i) => ({ day: new Date(Date.UTC(2026, 9, i + 1)), name: i % 2 ? 'ข้าวมันไก่' : 'Tea, iced', group: 'Food', baht: -45.5 - i, from: 'Cash' }))
const csv = (text: string | Uint8Array<ArrayBuffer>, name = 'a.csv') => new File([text], name)
const excel = async (sheets: Record<string, unknown[][]>) => {
  const data = Object.entries(sheets).map(([sheet, rows]) => ({ sheet, data: rows.map((row) => row.map((value) => (value instanceof Date ? { value, type: Date, format: 'dd/mm/yyyy' } : { value }))) }))
  return new File([new Uint8Array(await writeExcel(data as never).toBuffer())], 'a.xlsx')
}
const preview = ([{ table }]: Sheet[]) =>
  readRows({ ledger: november(), today: TODAY, table: table!, fields: guessFields(table!), plainKind: 'expense', accountFor: {}, chosen: {} }).map(({ day, name, amount, kind, categoryId, accountId, problem }) => ({ day, name, amount, kind, categoryId, accountId, problem }))
const refusal = (file: File) => readFile(file).then(() => null, (error: RuleError) => error.message)

test('IMP-01 Excel and CSV files with the same rows give the same preview', async () => {
  const fromExcel = preview(await readFile(await excel({ Money: [HEADER, ...ROWS.map((r) => [r.day, r.name, r.group, r.baht, r.from, ''])] })))
  const lines = ROWS.map((r) => `${r.day.getUTCDate()}/10/2026,"${r.name}",Food,"${r.baht}",Cash,`)
  const fromCsv = preview(await readFile(csv(`\ufeff${HEADER.join(',')}\r\n${lines.join('\r\n')}\r\n`)))
  expect(fromExcel).toHaveLength(10)
  expect(fromExcel[1]).toMatchObject({ day: '2026-10-02', name: 'ข้าวมันไก่', amount: 4650, kind: 'expense', accountId: 3, problem: null })
  expect(fromCsv).toEqual(fromExcel)
})
test('a sheet with entries goes before one without', async () => {
  const sheets = await readFile(await excel({ Notes: [['Hello', 'there'], ['a', 'b']], Q4: [HEADER, [new Date('2026-10-01'), 'Tea', 'Food', -5, 'Cash', '']] }))
  expect(sheets.map((s) => s.name)).toEqual(['Q4', 'Notes'])
})
test('a sheet that is too long is still there to choose, after one that fits', async () => {
  const rows = (count: number) => [['Date', 'Amount'], ...Array.from({ length: count }, () => ['1/10/2026', -5])]
  const sheets = await readFile(await excel({ Long: rows(5001), Short: rows(3) }))
  expect(sheets.map((s) => [s.name, s.table.rows.length])).toEqual([['Short', 3], ['Long', 5001]])
})
test('a CSV file from Excel on a Thai computer is read', async () => {
  // "ชา" in the letters of Windows
  const bytes = new Uint8Array([...new TextEncoder().encode('Date;Item;Amount\n1/11/2026;'), 0xaa, 0xd2, ...new TextEncoder().encode(';-5')])
  expect((await readFile(csv(bytes)))[0]!.table).toEqual({ header: ['Date', 'Item', 'Amount'], rows: [['1/11/2026', 'ชา', '-5']] })
})
test('THA-18 THA-19 a Thai file reads the same in the common codings, with its own column names and months', async () => {
  const text = 'วันที่,รายการ,หมวด,จำนวนเงิน\n22 พ.ย. 2026,กาแฟ,เครื่องดื่ม,-65\n'
  // Windows-874 has the Thai letters in the same order, from 0xa1
  const windows = Uint8Array.from(text, (letter) => (letter > '\u0e00' ? letter.charCodeAt(0) - 0x0e00 + 0xa0 : letter.charCodeAt(0)))
  for (const file of [csv(text), csv(`\ufeff${text}`), csv(windows)]) {
    const [{ table }] = (await readFile(file)) as [Sheet]
    expect(table!.header).toEqual(['วันที่', 'รายการ', 'หมวด', 'จำนวนเงิน'])
    expect(guessFields(table!)).toEqual(['day', 'name', 'category', 'amount'])
    expect(preview([{ table } as Sheet])[0]).toMatchObject({ day: '2026-11-22', name: 'กาแฟ', amount: 65 * 100, kind: 'expense' })
  }
})
test('IMP-10 what cannot be read says why', async () => {
  const header = 'Date,Amount\n'
  expect(await refusal(csv('x', 'a.pdf'))).toContain('Choose an Excel file')
  expect(await refusal(csv('x', 'a.xls'))).toContain('old Excel file')
  expect(await refusal(csv(new Uint8Array(5.1 * 1024 * 1024)))).toContain('larger than 5 MB')
  expect(await refusal(csv(''))).toBe('This file is empty.')
  expect(await refusal(csv('%PDF-1.7 and so on', 'a.xlsx'))).toContain('could not be opened')
  expect(await refusal(csv('%PDF\0', 'a.csv'))).toContain('could not be opened')
  expect(await refusal(csv(header))).toBe('There are no rows in this file.')
  expect(await refusal(csv(header + '1/11/2026,-5\n'.repeat(5001)))).toBe('There are {count} rows here. Bring in up to {max} at a time.')
  expect(await refusal(csv(header + '1/11/2026,"5" baht\n2/11/2026,-6\n'))).toContain('Row {row} has a quotation mark that is not closed.')
})
