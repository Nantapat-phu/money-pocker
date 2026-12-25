import { describe, expect, test } from 'vitest'
import { applyChanges } from '@/domain/apply-changes'
import { adjustBalance } from '@/domain/commands/accounts'
import { editEntry } from '@/domain/commands/entries'
import { importEntries, moveImported, tickAllImported, tickImported, undoImport } from '@/domain/commands/imports'
import { readAmount, readDay, type Cell } from '@/domain/import/cells'
import { guessFields, hasMixedAmounts, hasPlainAmounts, missingFields, tableIn, withField, type Field } from '@/domain/import/columns'
import { pastImports } from '@/domain/import/history'
import { fileGroup, MOST_BYTES, readRows, weightOf } from '@/domain/import/rows'
import { accountBalances, entriesIn, totalOf } from '@/domain/ledger/ledger'
import { ACCOUNT, B, CATEGORY, entry, november, refusal, TODAY } from '../../support/november'

const nov = november()
const HEADER = ['Day', 'Detail', 'Group', 'Baht', 'From', 'Memo']
const FIELDS: Field[] = ['day', 'name', 'category', 'amount', 'account', 'note']
const said = (item: { message: string } | null | undefined) => item?.message ?? null
/** The preview of some rows in the example columns. */
const preview = (rows: Cell[][], more: Partial<Parameters<typeof readRows>[0]> = {}) =>
  readRows({ ledger: nov, today: TODAY, table: { header: HEADER, rows }, fields: FIELDS, plainKind: 'expense', accountFor: {}, chosen: {}, ...more })
const one = (row: Cell[], more?: Parameters<typeof preview>[1]) => preview([row], more)[0]!

describe('columns', () => {
  test('IMP-02 columns are matched by their names', () => {
    expect(guessFields({ header: HEADER, rows: [] })).toEqual(FIELDS)
    expect(guessFields({ header: ['Transaction date', 'Description', 'Amount (THB)', 'Balance', 'Paid from'], rows: [] })).toEqual(['day', 'name', 'amount', 'none', 'account'])
    expect(guessFields({ header: ['วันที่', 'รายการ', 'หมวดหมู่', 'จำนวนเงิน (บาท)', 'บัญชี'], rows: [] })).toEqual(['day', 'name', 'category', 'amount', 'account'])
  })
  test('a title that only holds a short word is not money in or out', () => {
    expect(guessFields({ header: ['Date', 'Item', 'Amount in THB'], rows: [] })).toEqual(['day', 'name', 'amount'])
    expect(guessFields({ header: ['Date', 'In', 'Out'], rows: [] })).toEqual(['day', 'moneyIn', 'moneyOut'])
  })
  test('one column for money in and out is a signed amount or the kind', () => {
    for (const title of ['Debit/Credit', 'ถอนเงิน/ฝากเงิน', 'Money in/out']) expect(guessFields({ header: ['Date', title], rows: [['1/11/2026', -65]] })).toEqual(['day', 'amount'])
    expect(guessFields({ header: ['Date', 'Amount', 'Income/Expense'], rows: [['1/11/2026', 65, 'Expense']] })).toEqual(['day', 'amount', 'kind'])
    // an amount is there already
    expect(guessFields({ header: ['Date', 'Amount', 'Total income'], rows: [] })).toEqual(['day', 'amount', 'none'])
  })
  test('a column called Type is what it holds', () => {
    expect(guessFields({ header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Expense', 5], ['2/11/2026', 'Income', 6]] })).toEqual(['day', 'kind', 'amount'])
    expect(guessFields({ header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Food', 5]] })).toEqual(['day', 'category', 'amount'])
  })
  test('IMP-03 what is chosen for one column is taken from another', () => {
    expect(withField(FIELDS, 5, 'name')).toEqual(['day', 'none', 'category', 'amount', 'account', 'name'])
    // one amount, or money in and money out
    expect(withField(FIELDS, 5, 'moneyIn')).toEqual(['day', 'name', 'category', 'none', 'account', 'moneyIn'])
    expect(withField(['day', 'moneyIn', 'moneyOut', 'none'], 3, 'amount')).toEqual(['day', 'none', 'none', 'amount'])
    expect(withField(FIELDS, 2, 'none')).toEqual(['day', 'name', 'none', 'amount', 'account', 'note'])
  })
  test('IMP-35 a column of notes is matched by its name', () => {
    for (const title of ['Memo', 'Notes', 'หมายเหตุ', 'Remarks (optional)']) expect(guessFields({ header: ['Date', 'Amount', title], rows: [] })).toEqual(['day', 'amount', 'note'])
    // the day something was written down is not a note about it
    expect(guessFields({ header: ['Date', 'Amount', 'เวลาที่บันทึก'], rows: [] })).toEqual(['day', 'amount', 'none'])
  })
  test('IMP-04 a file without a date or an amount says what is missing', () => {
    expect(missingFields(guessFields({ header: ['Detail', 'Group'], rows: [] }))).toEqual(['day', 'amount'])
    expect(missingFields(FIELDS)).toEqual([])
    expect(missingFields(['day', 'moneyOut'])).toEqual([])
  })
  test('the names of the columns can be under a title', () => {
    const cells = [['My money 2026', null, null], [null, null, null], ['Date', 'Item', 'Amount'], ['1/11/2026', 'Tea', -45], [null, '', null]]
    expect(tableIn(cells)).toEqual({ header: ['Date', 'Item', 'Amount'], rows: [['1/11/2026', 'Tea', -45]] })
    expect(tableIn([['Detail', 'Group'], ['Tea', 'Drinks']])).toEqual({ header: ['Detail', 'Group'], rows: [['Tea', 'Drinks']] })
    expect(tableIn([])).toBeNull()
    // without names the first row is an entry like the others
    expect(tableIn([['1/11/2026', 'Tea', '-45'], ['2/11/2026', 'Pen', '-5']])).toEqual({ header: ['', '', ''], rows: [['1/11/2026', 'Tea', '-45'], ['2/11/2026', 'Pen', '-5']] })
    // a column without a name still has one to choose it by
    expect(tableIn([['Date', null, 'Amount'], ['1/11/2026', 'Tea', -45]])!.header).toEqual(['Date', '', 'Amount'])
  })
})

describe('dates', () => {
  const day = (cell: Cell) => readDay(cell, TODAY).day
  test('IMP-07 dates are read day first', () => {
    expect(day('03/04/2026')).toBe('2026-04-03')
    expect(['22 Nov 2026', '22-Nov-26', 'Sunday 22 November 2026', '2026-11-22', '2026/11/22', '22.11.2026', '22/11/26', '22/11/2026 14:30', '2026-11-22T14:30:00', 'Nov 22, 2026', ' 22 พ.ย. 2569 ', '๒๒/๑๑/๒๕๖๙'].map(day)).toEqual(Array(12).fill(TODAY))
    expect(day(new Date('2026-11-22T14:30:00Z'))).toBe(TODAY)
  })
  test('the time after a date without a year is not its year', () => {
    for (const cell of ['22/11 14:30', '22 Nov 14:30', '22/11 09.15']) expect(refusal(() => day(cell))).toBe('This date cannot be read.')
  })
  test('IMP-16 a wrong date says why', () => {
    expect(refusal(() => day('31/02/2026'))).toBe('This date does not exist.')
    expect(refusal(() => day('11/22/2026'))).toBe('This date does not exist.')
    expect(refusal(() => day(''))).toBe('The date is empty.')
    expect(refusal(() => day(null))).toBe('The date is empty.')
    for (const cell of ['yesterday-ish', '22/11', 46348, true, '22/11/0026', new Date(NaN)] as Cell[]) expect(refusal(() => day(cell))).toBe('This date cannot be read.')
  })
  test('IMP-18 a Buddhist year is read as the same year in the common calendar', () => {
    expect(readDay('22/11/2569', TODAY)).toEqual({ day: TODAY, isBuddhist: true })
    expect(readDay('22/11/2026', TODAY)).toEqual({ day: TODAY, isBuddhist: false })
    expect(readDay(new Date('2569-11-22T00:00:00Z'), TODAY)).toEqual({ day: TODAY, isBuddhist: true })
    expect(said(one(['22/11/2569', 'Tea', '', -45, '', '']).notes[0])).toBe('The year was changed from {from} to {to}.')
  })
  test('IMP-17 a date in the future is left out', () => {
    expect(said(one(['23/11/2026', 'Tea', '', -45, '', '']).problem)).toBe('This date has not come yet.')
    expect(one(['22/11/2026', 'Tea', '', -45, '', '']).problem).toBeNull()
  })
})

describe('amounts', () => {
  const satang = (cell: Cell) => readAmount(cell).satang
  test('IMP-08 amounts written in common ways are read', () => {
    expect(['1,290.50', '฿65', '65 THB', '65 baht', '65 บาท', '-65', '−65', '(65)', '-฿65', '฿-65', '+500', ' 65.5 ', '๖๕', 62.5, -65, 0.1 + 0.2].map((cell) => satang(cell) / B)).toEqual([1290.5, 65, 65, 65, 65, -65, -65, -65, -65, -65, 500, 65.5, 65, 62.5, -65, 0.3])
  })
  test('IMP-09 amounts with more than 2 decimals are rounded in the open', () => {
    expect(readAmount('12.345')).toEqual({ satang: 1235, isRounded: true })
    expect(readAmount(-1.005)).toEqual({ satang: -101, isRounded: true })
    expect(readAmount('65.000')).toEqual({ satang: 6500, isRounded: false })
    expect(refusal(() => satang('-9999999999.999'))).toBe('This amount cannot be read.')
    expect(readAmount(0.1 + 0.2).isRounded).toBe(false)
    expect(one(['1/11/2026', 'Tea', '', '-12.345', '', '']).notes).toEqual([{ message: 'The amount was rounded from {from}.', params: { from: '-12.345' } }])
  })
  test('IMP-19 a row with no usable amount is left out with its reason', () => {
    expect(preview([0, 'abc', '', null, '$65', '99999999999'].map((amount) => ['1/11/2026', 'Tea', '', amount, '', ''])).map((row) => said(row.problem))).toEqual([
      'The amount is 0.', 'This amount cannot be read.', 'The amount is empty.', 'The amount is empty.', 'This amount cannot be read.', 'The largest amount is 9,999,999,999.99.',
    ]) // prettier-ignore
  })
  test('IMP-05 two amount columns, or a minus sign, tell income from spending', () => {
    const kinds = (rows: { kind: string; amount: number }[]) => rows.map(({ kind, amount }) => [kind, amount / B])
    const apart = { table: { header: ['Date', 'Money in', 'Money out'], rows: [['1/11/2026', 500, ''], ['1/11/2026', 0, 65], ['1/11/2026', 5, 5], ['1/11/2026', '', '']] as Cell[][] }, fields: ['day', 'moneyIn', 'moneyOut'] as Field[] }
    expect(guessFields(apart.table)).toEqual(apart.fields)
    const rows = preview([], apart)
    expect(kinds(rows.slice(0, 2))).toEqual([['income', 500], ['expense', 65]])
    expect(said(rows[2]!.problem)).toBe('This row has money in and money out.')
    expect(said(rows[3]!.problem)).toBe('The amount is empty.')
    expect(kinds(preview([['1/11/2026', 'A', '', 500, '', ''], ['1/11/2026', 'B', '', -65, '', '']]))).toEqual([['income', 500], ['expense', 65]])
  })
  test('IMP-06 a file with no minus signs asks what the amounts are', () => {
    const rows: Cell[][] = [65, 45, 120].map((amount) => ['1/11/2026', 'A', '', amount, '', ''])
    const table = { header: HEADER, rows }
    expect(hasPlainAmounts(table, FIELDS)).toBe(true)
    expect(hasPlainAmounts(table, ['day', 'name', 'none', 'moneyOut', 'none', 'none'])).toBe(false)
    expect(preview(rows).map((row) => row.kind)).toEqual(['expense', 'expense', 'expense'])
    expect(preview(rows, { plainKind: 'income' }).map((row) => row.kind)).toEqual(['income', 'income', 'income'])
    // a category that is only for income says it by itself
    expect(one(['1/11/2026', 'From home', 'Allowance', 8000, '', '']).kind).toBe('income')
    // these two can be either
    expect(one(['1/11/2026', 'Stamps', 'Other', 65, '', ''])).toMatchObject({ kind: 'expense', isUnsure: true })
    expect(one(['1/11/2026', 'Mug for Mint', 'Gift', 300, '', '']).kind).toBe('expense')
  })
  test('IMP-29 one refund does not turn a file around', () => {
    const rowsOf = (...amounts: number[]) => amounts.map((amount): Cell[] => ['1/11/2026', 'A', '', amount, '', ''])
    const [mostly, bank] = [rowsOf(65, 45, 120, 80, -45), rowsOf(-65, -45, 500)]
    expect([mostly, bank].map((rows) => hasPlainAmounts({ header: HEADER, rows }, FIELDS))).toEqual([true, false])
    expect(preview(mostly).map((row) => row.kind)).toEqual(['expense', 'expense', 'expense', 'expense', 'income'])
    expect(preview(mostly, { plainKind: 'income' }).map((row) => row.kind)).toEqual(['income', 'income', 'income', 'income', 'expense'])
    // the few signs could also be right, so the user has to say it
    expect([mostly, rowsOf(65, 45), bank].map((rows) => hasMixedAmounts({ header: HEADER, rows }, FIELDS))).toEqual([true, false, false])
    expect(preview(bank).map((row) => row.kind)).toEqual(['expense', 'expense', 'income'])
    // more money in than out, and every sign is right
    expect(preview(rowsOf(500, 300, 200, -65, -45)).map((row) => row.kind)).toEqual(['income', 'income', 'income', 'expense', 'expense'])
    const typed = { header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Expense', -65], ['1/11/2026', 'Expense', -45], ['1/11/2026', '', 500]] as Cell[][] }
    expect(preview([], { table: typed, fields: ['day', 'kind', 'amount'] }).map((row) => row.kind)).toEqual(['expense', 'expense', 'income'])
  })
  test('IMP-30 income below zero is money out', () => {
    const rows = preview([], { table: { header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Income', -500], ['1/11/2026', 'Expense', -65]] }, fields: ['day', 'kind', 'amount'] })
    expect(rows.map((row) => [row.kind, row.amount / B])).toEqual([['expense', 500], ['expense', 65]])
  })
  test('a column that says income or spending is followed', () => {
    const fields: Field[] = ['day', 'kind', 'amount']
    const rows = preview([], { table: { header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Income', 500], ['1/11/2026', 'รายจ่าย', 65], ['1/11/2026', 'Transfer', 10], ['1/11/2026', '', -5]] }, fields })
    expect(rows.map((row) => (row.problem ? row.problem.message : row.kind))).toEqual(['income', 'expense', 'Only income and spending come in. Add this one by hand.', 'expense'])
  })
  test('a row without a kind, in a file without minus signs, is what the user says', () => {
    const fields: Field[] = ['day', 'kind', 'amount']
    const table = { header: ['Date', 'Type', 'Amount'], rows: [['1/11/2026', 'Income', 500], ['1/11/2026', '', 70]] as Cell[][] }
    expect(hasPlainAmounts(table, fields)).toBe(true)
    expect(preview([], { table, fields }).map((row) => row.kind)).toEqual(['income', 'expense'])
    expect(hasPlainAmounts({ ...table, rows: table.rows.slice(0, 1) }, fields)).toBe(false)
  })
  test('less than nothing in Money in is money out', () => {
    const table = { header: ['Date', 'In', 'Out'], rows: [['1/11/2026', -65, ''], ['1/11/2026', '', -45]] as Cell[][] }
    expect(preview([], { table, fields: ['day', 'moneyIn', 'moneyOut'] }).map((row) => [row.kind, row.amount])).toEqual([['expense', 6500], ['expense', 4500]])
  })
})

describe('categories and accounts', () => {
  test('IMP-12 categories come from the file, from the name, or are not sure', () => {
    const rows = preview([
      ['1/11/2026', 'Something', 'entertainment', -5, '', ''],
      ['1/11/2026', 'Something', 'Taxi', -5, '', ''],
      ['1/11/2026', 'Iced tea', '', -5, '', ''],
      ['1/11/2026', 'Xyzzy', '', -5, '', ''],
      ['1/11/2026', 'Xyzzy', 'Qwerty', 5, '', ''],
      ['1/11/2026', 'Something', 'อาหาร', -5, '', ''],
    ], { nameOf: (text) => (text === 'อาหาร' ? 'Food' : text) }) // prettier-ignore
    const c = CATEGORY
    expect(rows.map((row) => [row.categoryId, row.isUnsure])).toEqual([[c.Entertainment, false], [c.Transport, false], [c.Drinks, false], [c.Food, true], [c.Other, true], [c.Food, false]])
  })
  test('IMP-12 a category that was chosen stays', () => {
    expect(one(['1/11/2026', 'Xyzzy', '', -5, '', ''], { chosen: { 0: CATEGORY.Pets! } })).toMatchObject({ categoryId: CATEGORY.Pets })
    // not when the row turned out to be income
    expect(one(['1/11/2026', 'Xyzzy', '', 5, '', ''], { chosen: { 0: CATEGORY.Pets! }, plainKind: 'income' })).toMatchObject({ categoryId: CATEGORY.Other })
  })
  test('IMP-31 a category in the file that is called a little differently is still found', () => {
    const model = () => ({ category: 'Education', sureness: 0.9 })
    const found = (category: string, more = {}) => {
      const row = one(['1/11/2026', 'Xyzzy', category, -5, '', ''], more)
      return [row.categoryId, row.isUnsure]
    }
    const c = CATEGORY
    expect(['Transportation', 'Entertainment & Social', 'Food & Drinks', 'IT & Gadgets', 'Pet food'].map((name) => found(name))).toEqual([c.Transport, c.Entertainment, c.Food, c.Shopping, c.Pets].map((id) => [id, false]))
    expect(found('Other Expense')).toEqual([c.Food, true])
    // the model knows names of things that were bought, so it is asked about the item and not about the category
    const asked: string[] = []
    found('Other Expense', { model: (name: string) => (asked.push(name), model()) })
    expect(asked).toEqual(['xyzzy'])
  })
  test('IMP-32 one choice counts for every entry with that category in the file', () => {
    const c = CATEGORY
    const cells = ['Top up', 'Top up', 'top up ', 'Food'].map((category): Cell[] => ['1/11/2026', 'Xyzzy', category, -5, '', ''])
    const found = (more: object) => preview(cells, more).map((row) => [row.categoryId, row.isUnsure])
    expect(found({})).toEqual([[c.Food, true], [c.Food, true], [c.Food, true], [c.Food, false]])
    const categoryFor = { [fileGroup({ kind: 'expense', fileCategory: 'Top up' })]: c.Phone! }
    expect(found({ categoryFor, chosen: { 1: c.Shopping! } })).toEqual([[c.Phone, false], [c.Shopping, false], [c.Phone, false], [c.Food, false]])
    // income with the same name is another question
    expect(one(['1/11/2026', 'Xyzzy', 'Top up', 5, '', ''], { categoryFor, plainKind: 'income' })).toMatchObject({ categoryId: c.Other, isUnsure: true })
  })
  test('IMP-34 a new category for income does not turn a refund into spending', () => {
    const cells = [500, 300, 200, 100, 60, -50].map((amount): Cell[] => ['1/11/2026', 'Xyzzy', amount < 0 ? 'Kickback' : 'Food', amount, '', ''])
    const ledger = { ...nov, categories: [...nov.categories, { ...nov.categories.find((c) => c.kind === 'income')!, id: 900, name: 'Kickback' }] }
    expect(preview(cells, { ledger, firstCategories: nov.categories }).at(-1)).toMatchObject({ kind: 'income', categoryId: 900, isUnsure: false })
  })
  test('IMP-33 a balance that is put right after an import belongs to the file', () => {
    const row = (day: string, accountId: number) => ({ day, name: 'Pen', amount: 100 * B, kind: 'expense' as const, categoryId: CATEGORY.Food!, accountId, note: '' })
    const after = applyChanges(nov, importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: [row('2026-08-03', ACCOUNT.Cash), row('2026-08-09', ACCOUNT.Everyday), row('2026-09-01', ACCOUNT.Everyday)] }, TODAY))
    const batchId = after.import_batches.at(-1)!.id
    const adjusted = (balance: string) => applyChanges(after, adjustBalance(after, { id: ACCOUNT.Everyday, balance, batchId }, TODAY))
    // money the file did not know of was there before its first entry, and what is missing is only known today
    expect(adjusted('9000').transactions.at(-1)).toMatchObject({ kind: 'adjustment', happened_on: '2026-08-09', import_batch_id: batchId, to_check: false })
    expect(adjusted('1').transactions.at(-1)).toMatchObject({ kind: 'adjustment', happened_on: TODAY })
    expect(accountBalances(adjusted('9000')).get(ACCOUNT.Everyday)).toBe(9000 * B)
    const undone = applyChanges(adjusted('9000'), undoImport(adjusted('9000'), { id: batchId }))
    expect(accountBalances(undone)).toEqual(accountBalances(nov))
  })
  test('IMP-13 an odd amount gets a warning and still comes in', () => {
    const row = one(['1/11/2026', 'Dinner party', 'Food', -4800, '', ''])
    expect(row.problem).toBeNull()
    expect(said(row.notes[0])).toBe('About {times} times your usual {amount}. Check for an extra 0.')
  })
  test('IMP-22 an account the site does not know goes to the main account, and says so', () => {
    const cells: Cell[] = ['1/11/2026', 'Tea', '', -45, 'SCB', '']
    expect(one(cells)).toMatchObject({ accountId: ACCOUNT.Everyday, unknownAccount: 'SCB' })
    expect(one(cells, { accountFor: { SCB: ACCOUNT.Cash } })).toMatchObject({ accountId: ACCOUNT.Cash, unknownAccount: 'SCB' })
    const known = ['cash', 'KBank', 'กสิกร', 'Wallet card', ''].map((from) => one(['1/11/2026', 'Tea', '', -45, from, '']))
    expect(known.map((row) => [row.accountId, row.unknownAccount])).toEqual([[ACCOUNT.Cash, null], [ACCOUNT.Everyday, null], [ACCOUNT.Everyday, null], [ACCOUNT.Wallet, null], [ACCOUNT.Everyday, '']])
    expect(one(['1/11/2026', 'Tea', '', -45, '', ''], { accountFor: { '': ACCOUNT.Cash } }).accountId).toBe(ACCOUNT.Cash)
  })
  test('the name of an account goes before the bank of another', () => {
    const ledger = { ...nov, accounts: nov.accounts.map((a) => (a.id === ACCOUNT.Cash ? { ...a, name: 'KBank' } : a)) }
    expect(one(['1/11/2026', 'Tea', '', -45, 'KBank', ''], { ledger }).accountId).toBe(ACCOUNT.Cash)
  })
})

describe('rows that are there already', () => {
  test('IMP-14 a row that is already in the site is left out', () => {
    const rows = preview([['22/11/2026', 'chicken rice ', '', -65, '', ''], ['21/11/2026', 'chicken rice', '', -65, '', '']])
    expect(rows.map((row) => said(row.problem))).toEqual(['Already in your entries.', null])
  })
  test('IMP-15 two equal rows inside one file both come in, with a note', () => {
    const bts: Cell[] = ['23/10/2026', 'BTS', '', -45, '', '']
    const rows = preview([bts, bts])
    expect(rows.map((row) => [row.problem, said(row.notes[0])])).toEqual(Array(2).fill([null, 'Another row in this file looks the same.']))
  })
  test('IMP-24 a row without a name is known again, also when its category was changed', () => {
    const rows = preview([['1/11/2026', '', '', -65, '', '']], { chosen: { 0: CATEGORY.Shopping! } })
    expect(rows[0]).toMatchObject({ name: 'Shopping', problem: null })
    const after = applyChanges(nov, importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: rows.map(asInput) }, TODAY))
    expect(said(one(['1/11/2026', '', '', -65, '', ''], { ledger: after }).problem)).toBe('Already in your entries.')
  })
  test('IMP-24 the same file again adds nothing, and one more of the same does', () => {
    const bts: Cell[] = ['23/10/2026', 'BTS', '', -45, '', '']
    const ready = preview([bts, bts])
    const after = applyChanges(nov, importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: ready.map(asInput) }, TODAY))
    expect(preview([bts, bts], { ledger: after }).map((row) => said(row.problem))).toEqual(Array(2).fill('Already in your entries.'))
    expect(preview([bts, bts, bts], { ledger: after }).map((row) => said(row.problem))).toEqual(['Already in your entries.', 'Already in your entries.', null])
  })
  test('a row without a name is called after its category, and a long name is cut', () => {
    expect(one(['1/11/2026', '', 'Food', -5, '', '']).name).toBe('Food')
    expect([...one(['1/11/2026', '🍜'.repeat(200), 'Food', -5, '', '']).name]).toHaveLength(120)
  })
})

const asInput = (row: ReturnType<typeof one>) => ({ day: row.day!, name: row.name, amount: row.amount, kind: row.kind, categoryId: row.categoryId!, accountId: row.accountId, note: row.note })

describe('saving', () => {
  const rows = preview([['1/11/2026', 'Pen', 'Education', -100, 'Everyday', ''], ['1/11/2026', 'Snack', 'Food', -45, 'Cash', '']]).map(asInput)
  const after = applyChanges(nov, importEntries(nov, { fileName: 'my-money.csv', lastBatchId: 0, rows }, TODAY))
  const added = after.transactions.slice(57)
  test('IMP-20 balances and spending change', () => {
    const balances = accountBalances(after)
    expect([balances.get(ACCOUNT.Everyday), balances.get(ACCOUNT.Cash)]).toEqual([3230 * B, 335 * B])
    expect(totalOf(entriesIn(after.transactions, { start: '2026-11-01', end: '2026-11-30' }), 'expense')).toBe(9644 * B)
    expect(after.import_batches).toMatchObject([{ file_name: 'my-money.csv', row_count: 2 }])
    expect(added.map((t) => [t.import_batch_id, t.to_check])).toEqual([[1, true], [1, true]])
  })
  test('IMP-26 undoing takes every entry of the file, also one that was changed', () => {
    const changed = applyChanges(after, moveImported(after, { opened: added[0]!, categoryId: CATEGORY.Shopping! }))
    expect(changed.transactions[57]).toMatchObject({ category_id: CATEGORY.Shopping, to_check: true })
    const undone = applyChanges(changed, undoImport(changed, { id: 1 }))
    expect(undone.transactions).toEqual(nov.transactions)
    expect(undone.import_batches).toEqual([])
  })
  test('IMP-25 entries are ticked one by one, taken back, or all at once', () => {
    const [first] = added
    const ticked = applyChanges(after, tickImported(after, { id: first!.id, isRight: true }))
    expect(ticked.transactions.filter((t) => t.to_check)).toHaveLength(1)
    expect(applyChanges(ticked, tickImported(ticked, { id: first!.id, isRight: false })).transactions.filter((t) => t.to_check)).toHaveLength(2)
    expect(applyChanges(ticked, tickAllImported(ticked, { id: 1 })).transactions.filter((t) => t.to_check)).toHaveLength(0)
    expect(refusal(() => tickImported(nov, { id: 1, isRight: false }))).not.toBeNull()
  })
  test('what the server is sent is checked like a form', () => {
    const send = (changed: object, today = TODAY) => refusal(() => importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: [rows[0]!, { ...rows[1]!, ...changed }] as typeof rows }, today))
    expect(send({})).toBeNull()
    expect(send({ day: '2026-11-23' })).toContain('future')
    expect(send({ amount: 0 })).not.toBeNull()
    expect(send({ amount: -5 })).not.toBeNull()
    expect(send({ amount: 1.5 })).not.toBeNull()
    expect(send({ categoryId: CATEGORY.Wages })).toBe('Choose a category.')
    expect(send({ accountId: 99 })).not.toBeNull()
    expect(send({ kind: 'transfer' })).not.toBeNull()
    expect(send({ name: '' })).not.toBeNull()
    expect(refusal(() => importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: [] }, TODAY))).toBe('There is nothing to import.')
    expect(refusal(() => importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: Array(5001).fill(rows[0]) }, TODAY))).toBe('Up to {max} are allowed.')
  })
  test('a file that came in already is not saved a second time', () => {
    expect(refusal(() => importEntries(after, { fileName: 'my-money.csv', lastBatchId: 0, rows }, TODAY))).toContain('Another file came in just now.')
    expect(refusal(() => importEntries(after, { fileName: 'my-money.csv', lastBatchId: 1, rows }, TODAY))).toBeNull()
  })
  test('spending of today takes the mark of a day without it, and older marks stay for an undo', () => {
    const quiet = { ...nov, no_spend_days: [{ day: '2026-11-01' }, { day: TODAY }] }
    const rows = preview([['1/11/2026', 'Pen', 'Education', -100, '', ''], ['22/11/2026', 'Snack', 'Food', -45, '', '']]).map(asInput)
    expect(applyChanges(quiet, importEntries(quiet, { fileName: 'a.csv', lastBatchId: 0, rows }, TODAY)).no_spend_days).toEqual([{ day: '2026-11-01' }])
  })
  test('IMP-28 5,000 rows are read quickly', () => {
    const ledger = { ...nov, transactions: [...nov.transactions, ...Array.from({ length: 3000 }, (_, i) => entry({ id: 100 + i, name: `Thing ${i}` }))] }
    const many: Cell[][] = Array.from({ length: 5000 }, (_, i) => [`${(i % 28) + 1}/10/2026`, `Item ${i}`, '', -1 - i, '', ''])
    const start = performance.now()
    expect(preview(many, { ledger }).filter((row) => !row.problem)).toHaveLength(5000)
    expect(performance.now() - start).toBeLessThan(4000)
  })
})
describe('IMP-35 notes come in with the entries', () => {
  const memo = (text: Cell, more?: Parameters<typeof preview>[1]) => one(['21/11/2026', 'Lunch', 'Food', -70, 'Cash', text], more)
  test('the text of the column is the note of the entry', () => {
    const row = memo(' with Mint\nshe pays next time ')
    expect([row.note, row.notes]).toEqual(['with Mint\nshe pays next time', []])
    const after = applyChanges(nov, importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: [asInput(row), asInput(memo(null))] }, TODAY))
    expect(after.transactions.slice(-2).map((e) => e.note)).toEqual(['with Mint\nshe pays next time', null])
  })
  test('a long one is cut and says so, and a column that is not used brings nothing', () => {
    const long = memo('n'.repeat(600))
    expect([long.note.length, long.notes.map(said), long.problem]).toEqual([500, ['The note was cut at {max} characters.'], null])
    expect(memo('with Mint', { fields: withField(FIELDS, 5, 'none') }).note).toBe('')
  })
  test('thousands of long ones are too much for one request, and thousands of names are not', () => {
    const rows = (note: string) => Array.from({ length: 5000 }, () => ({ ...asInput(memo('')), name: 'ก'.repeat(100), note }))
    expect(weightOf(rows(''))).toBeLessThan(MOST_BYTES)
    expect(weightOf(rows('ก'.repeat(250)))).toBeGreaterThan(MOST_BYTES)
  })
  test('the server refuses one that is too long', () => {
    expect(refusal(() => importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: [{ ...asInput(memo('x')), note: 'n'.repeat(501) }] }, TODAY))).toBe('Use up to {max} characters.')
  })
})
test('IMP-38 an entry can be ticked while it is being changed', () => {
  const after = applyChanges(nov, importEntries(nov, { fileName: 'a.csv', lastBatchId: 0, rows: preview([['1/11/2026', 'Pen', 'Education', -100, 'Cash', '']]).map(asInput) }, TODAY))
  const opened = after.transactions.at(-1)!
  const ticked = applyChanges(after, tickImported(after, { id: opened.id, isRight: true }))
  for (const ledger of [after, ticked]) {
    const saved = applyChanges(ledger, editEntry(ledger, { opened, kind: 'expense', name: 'Pens', amount: '55', categoryId: opened.category_id, accountId: opened.account_id, day: opened.happened_on, note: '' }, TODAY))
    expect(saved.transactions.at(-1)).toMatchObject({ name: 'Pens', amount: 55 * B, to_check: false })
  }
})
test('IMP-36 files that came in before are listed, the newest first', () => {
  expect(pastImports(nov)).toEqual([])
  const load = (ledger: typeof nov, fileName: string, rows: Cell[][]) => applyChanges(ledger, importEntries(ledger, { fileName, lastBatchId: Math.max(0, ...ledger.import_batches.map((b) => b.id)), rows: preview(rows).map(asInput) }, TODAY))
  const first = load(nov, 'one.csv', [['3/10/2026', 'Pen', 'Education', -100, 'Cash', ''], ['1/11/2026', 'Pay', 'Wages', 500, 'Cash', '']])
  const checked = applyChanges(first, tickAllImported(first, { id: 1 }))
  // a balance that was put right goes with the file, and is not one of its entries
  const right = applyChanges(checked, adjustBalance(checked, { id: ACCOUNT.Cash, balance: '1000', batchId: 1 }, TODAY))
  const both = load(right, 'two.csv', [['5/11/2026', 'Tea', 'Drinks', -45, 'Cash', '']])
  expect(pastImports(both).map(({ batch, entries, waiting, start, end, spent, received }) => [batch.file_name, entries.length, waiting, start, end, spent, received])).toEqual([
    ['two.csv', 1, 1, '2026-11-05', '2026-11-05', 45 * B, 0],
    ['one.csv', 2, 0, '2026-10-03', '2026-11-01', 100 * B, 500 * B],
  ])
  // every entry of it can be deleted one by one
  expect(pastImports({ ...first, transactions: [] })).toMatchObject([{ entries: [], waiting: 0, start: null, end: null }])
})
