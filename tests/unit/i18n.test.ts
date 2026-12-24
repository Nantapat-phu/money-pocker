import { expect, test } from 'vitest'
import { baht, bahtExact, bahtOf, dateFormats } from '@/i18n/format'
import { th } from '@/i18n/th'
import { translator } from '@/i18n/translate'
import { sourceTexts } from './texts'

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort()

test('WEB-04 every text exists in Thai, with the same placeholders, and none is left over', () => {
  const texts = sourceTexts()
  expect([...texts].filter((text) => !th[text]?.trim())).toEqual([])
  expect(Object.keys(th).filter((text) => !texts.has(text))).toEqual([])
  for (const text of texts) expect([text, placeholders(th[text]!)]).toEqual([text, placeholders(text)])
})
test('a text the user typed is not in the dictionary, so it stays as it is', () => {
  const t = translator({ Food: 'อาหาร', '{n} entries': '{n} รายการ' })
  expect([t('Food'), t('Books'), t('{n} entries', { n: 3 })]).toEqual(['อาหาร', 'Books', '3 รายการ'])
})
test('WEB-16 money is written the same way everywhere', () => {
  expect([1234.5, -640, 0, 0.4, -0.4].map((n) => baht(n * 100))).toEqual(['฿1,235', '-฿640', '฿0', '฿0', '฿0'])
  expect(bahtExact(123450)).toBe('฿1,234.50')
  expect([bahtOf(123450), bahtOf(123400)]).toEqual(['฿1,234.50', '฿1,234'])
})
test('THA-20 Thai pages show Thai month names and the Buddhist year', () => {
  const [thai, english] = [dateFormats('th'), dateFormats('en')]
  expect(thai.shortYear('2026-11-22')).toBe('22 พ.ย. 2569')
  expect(thai.full('2026-11-22')).toBe('วันอาทิตย์ที่ 22 พฤศจิกายน')
  expect([english.short('2026-11-22'), english.full('2026-11-22'), english.monthYear('2026-11-22')]).toEqual(['22 Nov', 'Sunday 22 November', 'November 2026'])
})
