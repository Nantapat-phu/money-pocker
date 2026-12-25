import { pdf } from '@react-pdf/renderer'
import readExcel from 'read-excel-file/node'
import { writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { addMonths } from '@/domain/dates'
import { reportOf, type Range } from '@/domain/reports/report'
import { statementOf, usedCategories } from '@/domain/reports/statement'
import { totalBalance } from '@/domain/ledger/ledger'
import type { Ledger } from '@/domain/types'
import { guessFields, tableIn } from '@/domain/import/columns'
import { readRows } from '@/domain/import/rows'
import { entryCells, makeExcel } from '@/features/reports/excel'
import { printable, registerFonts, ReportPdf } from '@/features/reports/report-pdf'
import { StatementPdf } from '@/features/reports/statement-pdf'
import { dateFormats } from '@/i18n/format'
import { translator } from '@/i18n/translate'
import { th } from '@/i18n/th'
import { B, CATEGORY, entry, november, TODAY } from '../../support/november'

const nov = november()
const NOVEMBER: Range = { start: '2026-11-01', end: TODAY }
const t = translator({})
const words = { t, tName: (name: string) => name, entryName: ({ name }: { name: string }) => name }
const readBack = async (ledger: Ledger, range = NOVEMBER) => {
  const file = await makeExcel(entryCells(ledger, range, words), 'Money Pocker')
  const [sheet] = await readExcel(Buffer.from(await file.arrayBuffer()))
  return sheet!.data as unknown[][]
}

describe('Excel', () => {
  test('RPT-01, RPT-02 every entry of the days is there, also of the first and the last day', async () => {
    expect(await readBack(nov)).toHaveLength(58)
    expect((await readBack(nov, { start: '2026-11-21', end: TODAY })).slice(1).map((row) => (row[0] as Date).toISOString().slice(0, 10))).toEqual(['2026-11-21', ...Array(3).fill(TODAY)])
  })
  test('RPT-03, RPT-05, THA-16 dates and amounts can be worked with, and text stays as it was typed', async () => {
    const note = 'กินกับเพื่อนที่ตลาดน้ำ'
    const row = (await readBack({ ...nov, transactions: [entry({ name: '=1+1', amount: 6250, happened_on: TODAY, note })] }))[1]!
    expect(row[0]).toEqual(new Date('2026-11-22T00:00:00Z'))
    expect([row[1], row[5], row[8]]).toEqual(['=1+1', 62.5, note])
  })
  test('RPT-04 every row says what it is, and a transfer shows both accounts', async () => {
    const rows = (await readBack(nov)).slice(1)
    const count = (kind: string) => rows.filter((row) => row[2] === kind).length
    expect(['Spending', 'Income', 'Transfer', 'Loan, money out', 'Loan, money in'].map(count)).toEqual([47, 2, 4, 3, 1])
    for (const row of rows) expect(Boolean(row[7])).toBe(row[2] === 'Transfer')
  })
  test('RPT-10 the sums are the same as on Overview', async () => {
    const rows = (await readBack(nov)).slice(1)
    const total = (at: number, what: string) => rows.reduce((all, row) => (row[at] === what ? all + Number(row[5]) : all), 0)
    const report = reportOf(nov, NOVEMBER)
    expect([total(2, 'Income') * B, total(2, 'Spending') * B]).toEqual([report.income, report.spent])
    for (const { category, spent } of report.categories) expect(total(3, category.name) * B).toBe(spent)
  })
  test('the file can be imported again', async () => {
    const table = tableIn((await readBack(nov)) as never)!
    expect(guessFields(table)).toEqual(['day', 'name', 'kind', 'category', 'none', 'amount', 'account', 'none', 'note'])
    const rows = readRows({ ledger: { ...nov, transactions: [] }, today: TODAY, table, fields: guessFields(table), plainKind: 'expense', accountFor: {}, chosen: {} })
    expect(rows.filter((row) => !row.problem)).toHaveLength(49)
  })
  test('IMP-14 a file made in Thai is known again, also what is called after its category', async () => {
    const lunch = { ...nov, transactions: [entry({ name: 'Food', amount: 5000, happened_on: TODAY })] }
    const thai = translator(th) as (text: string) => string
    const file = await makeExcel(entryCells(lunch, NOVEMBER, { t: thai as never, tName: thai, entryName: ({ name }) => thai(name) }), 'Money Pocker')
    const [sheet] = await readExcel(Buffer.from(await file.arrayBuffer()))
    expect(sheet!.data[1]![1]).toBe(th.Food)
    const table = tableIn(sheet!.data as never)!
    const rows = readRows({ ledger: lunch, today: TODAY, table, fields: guessFields(table), plainKind: 'expense', accountFor: {}, chosen: {}, nameOf: (text) => (text === th.Food ? 'Food' : text) })
    expect(rows[0]!.problem?.message).toBe('Already in your entries.')
  })
})

describe('statement', () => {
  const sum = (amounts: number[]) => amounts.reduce((all, amount) => all + amount, 0)
  test('RPT-19 the balance goes on from entry to entry and ends at what the accounts hold', () => {
    const { opening, closing, moneyIn, moneyOut, rows } = statementOf(nov, NOVEMBER)
    expect(rows).toHaveLength(57)
    expect(rows.map(({ entry }) => entry.happened_on)).toEqual(rows.map(({ entry }) => entry.happened_on).toSorted())
    let balance = opening
    for (const row of rows) expect(row.balance).toBe((balance += row.amount))
    expect([closing, opening + moneyIn - moneyOut]).toEqual([totalBalance(nov), totalBalance(nov)])
    expect(opening).toBe(sum(nov.accounts.map((a) => a.opening_balance)))
    // the next days start where these end
    expect(statementOf(nov, { start: '2026-11-11', end: TODAY }).opening).toBe(statementOf(nov, { start: '2026-11-01', end: '2026-11-10' }).closing)
    // money that stays with the user does not change what they have
    expect(rows.filter(({ entry }) => entry.kind === 'transfer').map(({ amount }) => amount)).toEqual([0, 0, 0, 0])
  })
  test('RPT-20 the lines of the categories add up to money in and money out', () => {
    const { groups, moneyIn, moneyOut } = statementOf(nov, NOVEMBER)
    const amounts = groups.map(({ amount }) => amount)
    expect([sum(amounts.filter((a) => a > 0)), -sum(amounts.filter((a) => a < 0))]).toEqual([moneyIn, moneyOut])
    const report = reportOf(nov, NOVEMBER)
    for (const { category, spent } of report.categories.filter((c) => c.spent)) expect(groups.find((g) => g.category?.id === category.id)?.amount).toBe(-spent)
    expect(groups.filter((g) => !g.category).map(({ kind, count }) => [kind, count])).toEqual([['loan_out', 3], ['loan_in', 1]]) // prettier-ignore
    expect(amounts.filter((a) => a < 0)).toEqual(amounts.filter((a) => a < 0).toSorted((a, b) => a - b))
  })
  test('RPT-21 only what is in the chosen categories, in the statement and in Excel', async () => {
    const chosen = [CATEGORY.Shopping!, CATEGORY.Allowance!]
    const { rows, groups, hasBalance, moneyIn, moneyOut } = statementOf(nov, NOVEMBER, chosen)
    expect(new Set(rows.map(({ category }) => category!.id))).toEqual(new Set(chosen))
    expect([hasBalance, groups.map(({ category }) => category!.name), moneyOut, moneyIn]).toEqual([false, ['Shopping', 'Allowance'], 690 * B, 8000 * B])
    expect(entryCells(nov, NOVEMBER, words, chosen)).toHaveLength(rows.length + 1)
    expect(statementOf(nov, NOVEMBER, []).rows).toEqual([])
    const used = usedCategories(nov, NOVEMBER)
    expect(used).toHaveLength(14)
    expect([used[0]!.category.name, used.at(-2)!.category.kind]).toEqual(['Food', 'income'])
  })
})

describe('PDF', () => {
  beforeAll(() => registerFonts({ regular: 'src/features/reports/fonts/anuphan-regular.ttf', semibold: 'src/features/reports/fonts/anuphan-semibold.ttf' }))
  const make = async (ledger: Ledger, name: string, language: 'en' | 'th' = 'en') => {
    const t = translator(language === 'th' ? th : {})
    const blob = await pdf(<ReportPdf report={reportOf(ledger, NOVEMBER)} today={TODAY} words={{ t, tName: t as never, dates: dateFormats(language) }} />).toBlob()
    const bytes = Buffer.from(await blob.arrayBuffer())
    if (process.env.KEEP_FILES) writeFileSync(`${process.env.KEEP_FILES}/${name}.pdf`, bytes)
    return bytes.toString('latin1').match(/\/Type \/Page\b(?!s)/g)!.length
  }
  test('letters that the font does not have are not left to chance', () => {
    expect(['Coffee ☕', 'ครอบครัว 👨‍👩‍👧 2', '日本 trip', '🐶'].map(printable)).toEqual(['Coffee', 'ครอบครัว  2', '?? trip', '?'])
  })
  test('RPT-09, THA-17 it fits one page, also with every category in use', async () => {
    const all = nov.categories.filter((c) => c.kind === 'expense')
    expect(all).toHaveLength(17)
    const full = { ...nov, transactions: [...nov.transactions, ...all.map((c, i) => entry({ id: 1000 + i, happened_on: TODAY, category_id: c.id, amount: 12_345_678 }))] }
    expect(await make(nov, 'november')).toBe(1)
    expect(await make(full, 'full')).toBe(1)
    const long = { ...full, categories: full.categories.map((c) => (c.id === CATEGORY['Family and giving'] ? { ...c, name: 'ค่าใช้จ่ายสำหรับครอบครัวและการทำบุญ' } : c)) }
    expect(await make(long, 'thai', 'th')).toBe(1)
    const many = Array.from({ length: 30 }, (_, i) => ({ ...all[0]!, id: 500 + i, name: `Everything for the workshop, part ${i}` }))
    const crowded = { ...nov, categories: [...nov.categories, ...many], transactions: [...full.transactions, ...many.map((c, i) => entry({ id: 2000 + i, happened_on: TODAY, category_id: c.id, amount: 99_999_999 }))] }
    expect(await make(crowded, 'many')).toBe(1)
  })
  const statement = async (ledger: Ledger, name: string, language: 'en' | 'th', chosen: number[] | null = null, range = NOVEMBER) => {
    const t = translator(language === 'th' ? th : {})
    const dates = dateFormats(language)
    const accounts = new Map(ledger.accounts.map((a) => [a.id, a.name]))
    const blob = await pdf(<StatementPdf statement={statementOf(ledger, range, chosen)} accounts={accounts} title={dates.monthYear(TODAY)} today={TODAY} words={{ t, tName: t as never, dates, entryName: ({ name }) => name }} />).toBlob()
    const bytes = Buffer.from(await blob.arrayBuffer())
    if (process.env.KEEP_FILES) writeFileSync(`${process.env.KEEP_FILES}/${name}.pdf`, bytes)
    return bytes.toString('latin1').match(/\/Type \/Page\b(?!s)/g)!.length
  }
  test('RPT-22, THA-17 the statement takes as many pages as it needs, also with words without an end', async () => {
    expect(await statement(nov, 'statement', 'en')).toBe(3)
    expect(await statement(nov, 'statement-chosen', 'th', [CATEGORY.Shopping!])).toBe(1)
    const long = nov.transactions.map((e, i) => ({ ...e, ...(i % 3 === 0 && { name: 'x'.repeat(120) }), ...(i % 4 === 0 && { note: 'กินข้าวกับเพื่อนที่\nตลาดน้ำหลังเลิกเรียน'.repeat(5) }), amount: e.amount + 99_999_999 }))
    expect(await statement({ ...nov, transactions: long }, 'statement-long', 'th')).toBeGreaterThan(3)
  })
  test('RPT-23 years of entries do not take minutes', async () => {
    const years = Array.from({ length: 40 }, (_, m) => nov.transactions.map((e) => ({ ...e, id: m * 100 + e.id, happened_on: addMonths('2023-08-01', m).slice(0, 8) + e.happened_on.slice(8) }))).flat()
    const many = Array.from({ length: 50 }, (_, i) => ({ ...nov.categories[0]!, id: 500 + i, name: `Everything for the workshop, part ${i}` }))
    const ledger = { ...nov, categories: [...nov.categories, ...many], transactions: years.map((e, i) => (e.kind === 'expense' && i % 9 === 0 ? { ...e, category_id: 500 + (i % 50) } : e)) }
    const start = performance.now()
    expect(await statement(ledger, 'statement-years', 'en', null, { start: '2023-08-01', end: TODAY })).toBeGreaterThan(50)
    expect(performance.now() - start).toBeLessThan(15_000)
  }, 40_000)
})
