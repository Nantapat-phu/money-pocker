import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { daysBetween } from '@/domain/dates'
import { NOTICE_DAYS } from '@/domain/reports/notices'
import { NoticeBar } from '@/features/notices/notice-bar'
import { NOTICES } from '@/features/notices/notices'
import { I18nProvider } from '@/i18n/provider'

/**
 * Every version of the terms: the day it counts from, and the print of its text.
 * Changing the text breaks the test. To repair it, post a notice first, wait for its day, then add a line here.
 */
const TERMS = [{ since: '2026-12-24', print: '3aadf1b5c43e7642' }]

const shown = (today: string) =>
  renderToStaticMarkup(
    <I18nProvider language="en" dictionary={{}}>
      <NoticeBar today={today} notices={[{ posted: '2027-01-01', starts: '2027-01-08', text: 'The site keeps receipts too.' }]} />
    </I18nProvider>,
  ).replace(/<[^>]+>/g, '')

test('WEB-20 a big change is announced before it counts, and for a while after', () => {
  expect(shown('2026-12-31')).toBe('')
  expect(shown('2027-01-01')).toBe('From 8 January 2027 The site keeps receipts too.')
  expect(shown('2027-01-08')).toBe('Since 8 January 2027 The site keeps receipts too.')
  expect(shown('2027-02-07')).toContain('Since')
  expect(shown('2027-02-08')).toBe('')
})
test('WEB-21 the terms do not change without a notice of 7 days', () => {
  for (const { posted, starts } of NOTICES) expect(daysBetween(posted, starts)).toBeGreaterThanOrEqual(NOTICE_DAYS)
  const words = /<h2>[\s\S]*<\/p>/.exec(readFileSync('src/app/(public)/terms/page.tsx', 'utf8'))![0]
  expect(createHash('sha256').update(words).digest('hex').slice(0, 16), 'the terms changed').toBe(TERMS.at(-1)!.print)
  for (const { since } of TERMS.slice(1)) expect(NOTICES.map((notice) => notice.starts)).toContain(since)
})
