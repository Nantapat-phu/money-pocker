import { readFileSync } from 'node:fs'
import Papa from 'papaparse'
import { describe, expect, test } from 'vitest'
import { guessCategory, type NameModel } from '@/domain/reading/guess-category'
import nameModel from '@/domain/reading/name-model.json'
import { sureness } from '@/domain/reading/name-model'
import type { Ledger } from '@/domain/types'
import { entry, november } from '../../support/november'

const nov = november()
/** Without the sample entries, so that only the words count. */
const fresh: Ledger = { ...nov, transactions: [] }
const guessed = (name: string, { kind = 'expense', ledger = fresh, model }: { kind?: 'expense' | 'income'; ledger?: Ledger; model?: NameModel } = {}) => {
  const guess = guessCategory(ledger, name, kind, model)
  return guess && ledger.categories.find((c) => c.id === guess.categoryId)!.name
}
const model: NameModel = (name) => sureness(nameModel, name)

describe('from the words', () => {
  test('GES-01 a known word gives its category', () => {
    expect(['Tea', 'Movies', 'TAXI', 'Netflix'].map((name) => guessed(name))).toEqual(['Drinks', 'Entertainment', 'Transport', 'Subscriptions'])
  })
  test('GES-02 the longer match wins', () => {
    expect(['GrabFood lunch', 'Grab to campus', 'LINE MAN', 'LINE MAN Ride home'].map((name) => guessed(name))).toEqual(['Food', 'Transport', 'Food', 'Transport'])
  })
  test('GES-03 a word inside another word does not match', () => {
    expect(['Teapot', 'Barber'].map((name) => guessed(name))).toEqual([null, null])
  })
  test('GES-04 names that do not say what was bought are not guessed, not even by the model', () => {
    const sure = () => ({ category: 'Food', sureness: 1 })
    for (const name of ['7-Eleven', "Lotus's", 'Big C', 'Transfer']) expect(guessed(name, { model: sure }), name).toBeNull()
    expect(guessed('7-Eleven coffee', { model: sure })).toBe('Drinks')
  })
  test('THA-10 the longer Thai word wins', () => {
    expect(['น้ำเปล่า', 'น้ำหอม', 'ชานมไข่มุก', 'อาหารแมว'].map((name) => guessed(name))).toEqual(['Drinks', 'Personal care', 'Drinks', 'Pets'])
  })
  test('THA-11 a short Thai word inside another word does not match', () => {
    expect(guessed('ชาม')).toBeNull()
  })
  test('THA-12 words about giving come before the rest', () => {
    expect(['ทำบุญค่าไฟวัด', 'ค่าไฟ'].map((name) => guessed(name))).toEqual(['Family and giving', 'Utilities'])
  })
  test('THA-13 other everyday Thai names get the right category', () => {
    expect(['ผ่อนบ้าน', 'ให้ยาย', 'ซื้อยา'].map((name) => guessed(name, { model }))).toEqual(['Rent', 'Family and giving', 'Health'])
  })
  test('THA-14 money moving between accounts is not guessed', () => {
    const sure = () => ({ category: 'Food', sureness: 1 })
    expect(['โอนเงิน', 'จ่ายบัตรเครดิต', 'ถอนเงิน', 'คืนเพื่อน'].map((name) => guessed(name, { model: sure }))).toEqual([null, null, null, null])
  })
})

describe('from the starter model', () => {
  test('GES-05 it only counts when it is at least 45% sure', () => {
    expect(guessed('Xyzzy', { model: () => ({ category: 'Food', sureness: 0.44 }) })).toBeNull()
    expect(guessed('Xyzzy', { model: () => ({ category: 'Food', sureness: 0.45 }) })).toBe('Food')
    expect(guessed('Xyzzy', { model: () => ({ category: 'Food', sureness: 1 }), kind: 'income' })).toBeNull()
  })
  test('GES-05 the browser reads the model as Python wrote it', () => {
    const { data } = Papa.parse<{ name: string; category: string }>(readFileSync('ml/data/test-names.csv', 'utf8').trim(), { header: true })
    const answers = data.map(({ name, category }) => {
      const answer = model(name)!
      return { right: answer.category === category, isSure: answer.sureness >= 0.45 }
    })
    // what `python ml/train_name_model.py` prints
    expect({ right: answers.filter((a) => a.isSure && a.right).length, wrong: answers.filter((a) => a.isSure && !a.right).length }).toEqual({ right: 38, wrong: 2 })
  })
})

describe('from past entries', () => {
  const past = (...rows: Parameters<typeof entry>[0][]): Ledger => ({ ...nov, transactions: rows.map(entry) })
  const id = (name: string) => nov.categories.find((c) => c.name === name)!.id

  test('GES-06 a name logged before uses the last category chosen', () => {
    const ledger = past({ name: 'LINE MAN', category_id: id('Transport'), happened_on: '2026-11-12' }, { name: 'LINE MAN', category_id: id('Food'), happened_on: '2026-11-10' })
    expect(guessed('line man', { ledger })).toBe('Transport')
    expect(guessCategory(ledger, 'line man', 'expense')!.isOwn).toBe(true)
  })
  test('GES-08 income is never guessed as a spending category', () => {
    for (const name of ['Coffee refund', 'Iced tea', 'Coffee']) {
      const guess = guessCategory(nov, name, 'income', model)
      expect(guess && nov.categories.find((c) => c.id === guess.categoryId)!.kind).not.toBe('expense')
    }
  })
  test('GES-09 a hidden category is not guessed', () => {
    const categories = nov.categories.map((c) => (c.name === 'Drinks' ? { ...c, is_hidden: true } : c))
    expect(guessed('Tea', { ledger: { ...nov, categories }, model: () => ({ category: 'Drinks', sureness: 1 }) })).toBeNull()
  })
  test('GES-10 a renamed category still works for names logged before', () => {
    const categories = nov.categories.map((c) => (c.name === 'Drinks' ? { ...c, name: 'Cafe' } : c))
    expect(guessed('Iced tea', { ledger: { ...nov, categories } })).toBe('Cafe')
  })
})
