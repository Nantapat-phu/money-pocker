import { describe, expect, test } from 'vitest'
import { readLine } from '@/domain/reading/read-line'
import type { Ledger } from '@/domain/types'
import { B, november, TODAY } from '../../support/november'

const nov = november()
const read = (text: string, today = TODAY, ledger: Ledger = nov) => {
  const { name, amount, day, accountId, categoryId, kind, problem } = readLine(text, ledger, today)
  return {
    name, amount: amount && amount / B, day, kind, problem: problem?.message ?? null,
    account: ledger.accounts.find((a) => a.id === accountId)?.name,
    category: ledger.categories.find((c) => c.id === categoryId)?.name ?? null,
  } // prettier-ignore
}

describe('English lines', () => {
  test('QCK-01 one line gives name, amount, date, account and category', () => {
    expect(read('coffee 65 yesterday KBank')).toEqual({ name: 'Coffee', amount: 65, day: '2026-11-21', account: 'Everyday', category: 'Drinks', kind: 'expense', problem: null })
  })
  test('QCK-02 with no date or account it uses today and the main account', () => {
    expect(read('coffee 65')).toMatchObject({ name: 'Coffee', amount: 65, day: TODAY, account: 'Everyday', category: 'Drinks' })
  })
  test('QCK-03 "N days ago" is not read as the amount', () => {
    expect(read('lunch 120 3 days ago cash')).toMatchObject({ name: 'Lunch', amount: 120, day: '2026-11-19', account: 'Cash', category: 'Food' })
  })
  test('QCK-04 "day before yesterday" is two days ago', () => {
    expect(read('coffee 65 day before yesterday')).toMatchObject({ name: 'Coffee', day: '2026-11-20' })
  })
  test('QCK-05 a weekday means the last one, and today counts', () => {
    expect(['friday', 'monday', 'sunday'].map((day) => read(`BTS 45 ${day}`).day)).toEqual(['2026-11-20', '2026-11-16', '2026-11-22'])
  })
  test('QCK-06 a day and month is a date, and a comma in the amount is allowed', () => {
    expect(read('concert ticket 1,500 20 Oct')).toMatchObject({ name: 'Concert ticket', amount: 1500, day: '2026-10-20', category: 'Entertainment' })
    expect(read('concert ticket 1,500 20 Oct 2026')).toMatchObject({ name: 'Concert ticket', amount: 1500, day: '2026-10-20' })
    expect(read('concert ticket 20 Oct 1500')).toMatchObject({ name: 'Concert ticket', amount: 1500, day: '2026-10-20' })
    expect(read('Oct 20 concert ticket 1500')).toMatchObject({ name: 'Concert ticket', amount: 1500, day: '2026-10-20' })
  })
  test('QCK-07 satang and a full month name are read', () => {
    expect(read('shoes 1,290.50 baht 15 November')).toMatchObject({ name: 'Shoes', amount: 1290.5, day: '2026-11-15', category: 'Shopping' })
  })
  test('QCK-08 in January, a December date means last year', () => {
    expect(read('dinner 150 28 Dec', '2027-01-05')).toMatchObject({ day: '2026-12-28', problem: null })
  })
  test('QCK-09 a date in the future is not guessed', () => {
    expect(read('dinner 150 20 Dec')).toMatchObject({ day: null, problem: 'This date is in the future. Choose today or a day before.' })
    expect(read('dinner 150 tomorrow')).toMatchObject({ name: 'Dinner', problem: 'This date is in the future. Choose today or a day before.' })
  })
  test('QCK-10 a date that does not exist is refused', () => {
    expect(read('dinner 150 31 Feb')).toMatchObject({ day: null, problem: 'There is no such date.' })
  })
  test('QCK-11 a plus sign means income', () => {
    expect(read('+500 gift')).toMatchObject({ name: 'Gift', amount: 500, kind: 'income', category: 'Gift' })
  })
  test('QCK-12 "received" means income', () => {
    expect(read('received 4500 wages')).toMatchObject({ name: 'Wages', amount: 4500, kind: 'income', category: 'Wages' })
  })
  test('QCK-13 a number that is part of the name stays in the name', () => {
    expect(read('7-Eleven 50')).toMatchObject({ name: '7-Eleven', amount: 50, category: null, problem: null })
    expect(read('2 coffees 90')).toMatchObject({ name: '2 coffees', amount: 90 })
  })
  test('QCK-14 the number beside "baht" is the amount', () => {
    expect(read('water 10 baht 2 bottles')).toMatchObject({ name: 'Water 2 bottles', amount: 10 })
  })
  test('QCK-15 a credit card can be named in the line', () => {
    expect(read('shoes 890 with credit card')).toMatchObject({ name: 'Shoes', amount: 890, account: 'Credit card', category: 'Shopping' })
  })
  test("QCK-16 a wallet app name matches the user's e-wallet", () => {
    expect(read('Dinner 120 via truemoney')).toMatchObject({ name: 'Dinner', amount: 120, account: 'Wallet', category: 'Food' })
  })
  test('QCK-17 a bank with two accounts uses the main one', () => {
    const savings = { ...nov.accounts[0]!, id: 9, name: 'Savings', is_main: false }
    const two = { ...nov, accounts: [savings, ...nov.accounts] }
    expect(read('coffee 65 KBank', TODAY, two).account).toBe('Everyday')
    expect(read('coffee 65 savings', TODAY, two)).toMatchObject({ name: 'Coffee', account: 'Savings' })
  })
  test('QCK-18 a line with no amount says so', () => {
    expect(read('coffee').problem).toBe('Add the amount, such as 65.')
    expect(read('coffee 0').problem).toBe('Add the amount, such as 65.')
    expect(read('coffee 12.345').problem).toBe('Use up to 2 decimals.')
  })
  test('QCK-19 a line with no name says so', () => {
    expect(read('65').problem).toBe('Add what it was for, such as coffee.')
  })
  test('money cannot go into an account that was removed, or a bank the user does not have', () => {
    const accounts = nov.accounts.map((a) => (a.name === 'Cash' ? { ...a, removed_at: '2026-11-01T00:00:00Z' } : a))
    expect(read('lunch 60 cash', TODAY, { ...nov, accounts }).account).toBe('Everyday')
    expect(read('coffee 65 SCB')).toMatchObject({ name: 'Coffee SCB', account: 'Everyday' })
  })
})

describe('lines that can be read in two ways', () => {
  test('commas between the parts are not part of the amount', () => {
    expect(read('coffee 65, yesterday, KBank')).toMatchObject({ name: 'Coffee', amount: 65, day: '2026-11-21', account: 'Everyday', problem: null })
    expect(read('coffee,65')).toMatchObject({ name: 'Coffee', amount: 65 })
  })
  test('a short year after the date is not the amount', () => {
    expect(read('coffee 65 20 Nov 26')).toMatchObject({ name: 'Coffee', amount: 65, day: '2026-11-20' })
    expect(read('กาแฟ 65 20 พ.ย. 69')).toMatchObject({ name: 'กาแฟ', amount: 65, day: '2026-11-20' })
    expect(read('concert 20 Oct 65')).toMatchObject({ amount: 65, day: '2026-10-20' })
  })
  test('a year only counts right after the date', () => {
    expect(read('2 shirts 2025 20 Oct')).toMatchObject({ name: '2 shirts', amount: 2025, day: '2026-10-20' })
  })
  test('a date with a slash is a date', () => {
    expect(read('coffee 65 20/10')).toMatchObject({ name: 'Coffee', amount: 65, day: '2026-10-20' })
    expect(read('coffee 65 20/10/2569')).toMatchObject({ name: 'Coffee', amount: 65, day: '2026-10-20' })
    expect(read('coffee 65 10/20')).toMatchObject({ day: null, problem: 'There is no such date.' })
    expect(read('coffee 20/10').problem).toBe('Add the amount, such as 65.')
  })
  test('an amount before a month and a day is not taken for the day', () => {
    expect(read('coffee 65 Nov 20')).toMatchObject({ name: 'Coffee', amount: 65, day: '2026-11-20', problem: null })
    expect(read('coffee 12.50 Nov 20')).toMatchObject({ name: 'Coffee', amount: 12.5, day: '2026-11-20' })
    expect(read('coffee 15 baht Nov 20')).toMatchObject({ name: 'Coffee', amount: 15, day: '2026-11-20' })
    expect(read('coffee 15 Nov 20 baht')).toMatchObject({ name: 'Coffee', amount: 20, day: '2026-11-15' })
    expect(read('coffee 15 Nov 20').problem).toBe('Write baht after the amount, so it is not read as the date.')
  })
  test('buying a gift is spending', () => {
    expect(read('birthday gift 500')).toMatchObject({ name: 'Birthday gift', kind: 'expense', category: 'Family and giving' })
    expect(read('received gift 500')).toMatchObject({ name: 'Gift', kind: 'income', category: 'Gift' })
  })
  test('a thing that is called like an account stays in the name', () => {
    expect(read('leather wallet 500')).toMatchObject({ name: 'Leather wallet', account: 'Everyday' })
    expect(read('dinner 120 wallet')).toMatchObject({ name: 'Dinner', account: 'Wallet' })
    expect(read('dinner from wallet 120')).toMatchObject({ name: 'Dinner', account: 'Wallet' })
    expect(read('lunch cash 60')).toMatchObject({ name: 'Lunch', account: 'Cash' })
  })
})

describe('Thai lines', () => {
  test('THA-01 a Thai line gives name, amount, date, account and category', () => {
    for (const bank of ['KBank', 'กสิกร'])
      expect(read(`กาแฟ 65 เมื่อวาน ${bank}`)).toEqual({ name: 'กาแฟ', amount: 65, day: '2026-11-21', account: 'Everyday', category: 'Drinks', kind: 'expense', problem: null })
  })
  test('THA-02 "N days ago" in Thai is not read as the amount', () => {
    expect(read('ข้าวมันไก่ 50 3 วันก่อน เงินสด')).toMatchObject({ name: 'ข้าวมันไก่', amount: 50, day: '2026-11-19', account: 'Cash', category: 'Food' })
  })
  test('THA-03 Thai digits and the word for baht are read', () => {
    expect(read('ชานม ๔๕ บาท')).toMatchObject({ name: 'ชานม', amount: 45, day: TODAY, category: 'Drinks' })
  })
  test('THA-04 two days ago has its own Thai word', () => {
    expect(read('ก๋วยเตี๋ยว 60 เมื่อวานซืน')).toMatchObject({ day: '2026-11-20', category: 'Food' })
  })
  test('THA-05 a Thai weekday means the last one', () => {
    expect(read('BTS 45 วันศุกร์')).toMatchObject({ name: 'BTS', day: '2026-11-20', category: 'Transport' })
  })
  test('THA-06 a Thai short month is a date, not part of the name', () => {
    expect(read('ค่าไฟ 580 20 ต.ค.')).toMatchObject({ name: 'ค่าไฟ', amount: 580, day: '2026-10-20', category: 'Utilities' })
  })
  test('THA-07 "on the 5th" in Thai means the last 5th', () => {
    expect(read('ค่าน้ำ 120 วันที่ 5')).toMatchObject({ day: '2026-11-05', category: 'Utilities' })
    expect(read('ค่าน้ำ 120 วันที่ 5', '2026-11-03').day).toBe('2026-10-05')
  })
  test('THA-08 the Thai word for "got" means income', () => {
    expect(read('ได้ 500 ของขวัญ')).toMatchObject({ name: 'ของขวัญ', amount: 500, kind: 'income' })
  })
  test('THA-09 a count in the name is not the amount', () => {
    expect(read('น้ำเปล่า 2 ขวด 14')).toMatchObject({ name: 'น้ำเปล่า 2 ขวด', amount: 14, category: 'Drinks' })
  })
})
