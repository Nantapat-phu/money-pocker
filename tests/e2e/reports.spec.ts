import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import readExcel from 'read-excel-file/node'
import { expect, openDemo, signIn, test } from './site'

const openExport = async (page: Page, name = 'Export') => {
  await page.getByRole('button', { name, exact: true }).click()
  return page.getByRole('dialog', { name: 'Export' })
}
const download = async (page: Page, format: RegExp) => (await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: format }).click()]))[0]
const pickDay = async (page: Page, label: string, day: string) => {
  await page.getByRole('button', { name: new RegExp(`^${label}, `) }).click()
  await page.getByRole('button', { name: day, exact: false }).last().click()
}

test('RPT-01 a date range can be downloaded as Excel', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await expect(window.getByRole('status')).toHaveText('57 entries')
  const file = await download(page, /^Excel/)
  expect(file.suggestedFilename()).toBe('money-pocker-2026-11-01-to-2026-11-22.xlsx')
  const [sheet] = await readExcel(await file.path())
  expect(sheet!.data).toHaveLength(58)
  await expect(window).toBeHidden()
})
test('RPT-08 the report can be downloaded as PDF, from Overview', async ({ page }) => {
  await openDemo(page, 'overview')
  await openExport(page)
  const file = await download(page, /^PDF/)
  expect(file.suggestedFilename()).toBe('money-pocker-2026-11-01-to-2026-11-22.pdf')
  const bytes = readFileSync(await file.path(), 'latin1')
  expect(bytes.startsWith('%PDF-')).toBe(true)
  // both weights of the font are in the file
  expect(bytes.match(/\/FontFile2/g)!.length).toBeGreaterThanOrEqual(2)
})
test('RPT-06 and RPT-07 days without entries, or in the wrong order, say so', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await pickDay(page, 'Last day', 'Sunday 1 November')
  await expect(window.getByRole('status')).not.toContainText('before')
  await pickDay(page, 'First day', 'Tuesday 3 November')
  await expect(window.getByRole('status')).toHaveText('The last day is before the first.')
  await expect(page.getByRole('button', { name: /^Excel/ })).toBeDisabled()
  await expect(page.getByRole('button', { name: /^PDF/ })).toBeDisabled()
})
test('RPT-06 a new user has nothing to export, and is told', async ({ page }) => {
  await signIn(page)
  await page.goto('/settings')
  const window = await openExport(page)
  await expect(window.getByRole('status')).toHaveText('There are no entries in these days.')
  await expect(page.getByRole('button', { name: /^Excel/ })).toBeDisabled()
})
test('AUT-18 a copy of everything can be downloaded before the account is deleted', async ({ page }) => {
  await openDemo(page, 'profile')
  const window = await openExport(page, 'Download a copy')
  await expect(window.getByRole('status')).toContainText(/\d{3} entries/)
  const file = await download(page, /^Excel/)
  const [sheet] = await readExcel(await file.path())
  expect(sheet!.data.length).toBeGreaterThan(300)
})
test('a file that cannot be made says so, and the window stays', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await page.route('**/_next/static/**', (route) => route.abort())
  await page.getByRole('button', { name: /^PDF/ }).click()
  await expect(window.getByRole('alert')).toHaveText('The file could not be made. Check your connection and try again.')
})
