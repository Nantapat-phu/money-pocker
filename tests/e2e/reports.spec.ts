import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import readExcel from 'read-excel-file/node'
import { expect, openDemo, signIn, test, useThai } from './site'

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
  await expect(window.getByRole('status')).toContainText('57 entries')
  const file = await download(page, /^Excel/)
  expect(file.suggestedFilename()).toBe('money-pocker-2026-11-01-to-2026-11-22.xlsx')
  const [sheet] = await readExcel(await file.path())
  expect(sheet!.data).toHaveLength(58)
  await expect(window).toBeHidden()
})
test('RPT-18 one month, chosen days or everything', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await window.getByRole('button', { name: 'Previous month' }).click()
  await expect(window.getByRole('button', { name: 'Month, October 2026' })).toBeVisible()
  const october = await download(page, /^Statement/)
  expect(october.suggestedFilename()).toBe('money-pocker-2026-10-01-to-2026-10-31.pdf')
  await openExport(page)
  await window.getByRole('button', { name: 'Choose days' }).click()
  await pickDay(page, 'First day', 'Saturday 21 November')
  await expect(window.getByRole('status')).toContainText('4 entries')
  await window.getByRole('button', { name: 'Everything' }).click()
  await expect(window.getByRole('status')).toContainText(/\d{3} entries/)
})
test('RPT-21 only the chosen categories', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await window.getByRole('button', { name: 'Some categories' }).click()
  const all = window.getByRole('group', { name: 'Categories' }).getByRole('button')
  await expect(all.and(page.locator('[aria-pressed=true]'))).toHaveCount(1)
  await all.first().click()
  await expect(window.getByRole('status')).toHaveText('Choose at least one category.')
  await expect(page.getByRole('button', { name: /^Statement/ })).toBeDisabled()
  await all.filter({ hasText: 'Shopping' }).click()
  await expect(window.getByRole('status')).toContainText('Out ฿690')
  const [sheet] = await readExcel(await (await download(page, /^Excel/)).path())
  expect(new Set(sheet!.data.slice(1).map((row) => row[3]))).toEqual(new Set(['Shopping']))
  await openExport(page)
  await window.getByRole('button', { name: 'Some categories' }).click()
  await all.filter({ hasText: 'Shopping' }).click()
  await all.first().click()
  // no shopping on the first day, so something else is chosen
  await window.getByRole('button', { name: 'Choose days' }).click()
  await pickDay(page, 'Last day', 'Sunday 1 November')
  await expect(all.and(page.locator('[aria-pressed=true]'))).toHaveCount(1)
  await expect(window.getByRole('status')).toContainText('฿1,500')
})
for (const language of ['English', 'Thai'])
  test(`RPT-24 the export window fits a narrow phone, in ${language}`, async ({ page }) => {
    if (language === 'Thai') await useThai(page)
    await openDemo(page, 'transactions')
    await page.locator('main').getByRole('button', { name: /^(Export|ส่งออก)/ }).click()
    const window = page.getByRole('dialog')
    await window.getByRole('button', { name: /^(Some categories|เลือกหมวด)/ }).click()
    for (const size of ['small', 'large'])
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 800 })
        await page.evaluate((s) => (document.documentElement.dataset.size = s), size)
        const out = await window.evaluate((box) => {
          const edge = box.getBoundingClientRect()
          return [...box.querySelectorAll('button, p, h2, input')].filter((e) => e.checkVisibility() && (e.getBoundingClientRect().right > edge.right || e.scrollWidth > e.clientWidth + 1)).map((e) => e.textContent)
        })
        expect(out, `${size} ${width}`).toEqual([])
      }
  })
test('RPT-08 the report can be downloaded as PDF, from Overview', async ({ page }) => {
  await openDemo(page, 'overview')
  await openExport(page)
  const file = await download(page, /^Summary/)
  expect(file.suggestedFilename()).toBe('money-pocker-2026-11-01-to-2026-11-22.pdf')
  const bytes = readFileSync(await file.path(), 'latin1')
  expect(bytes.startsWith('%PDF-')).toBe(true)
  // both weights of the font are in the file
  expect(bytes.match(/\/FontFile2/g)!.length).toBeGreaterThanOrEqual(2)
})
test('RPT-06 and RPT-07 days without entries, or in the wrong order, say so', async ({ page }) => {
  await openDemo(page, 'transactions')
  const window = await openExport(page)
  await window.getByRole('button', { name: 'Choose days' }).click()
  await pickDay(page, 'Last day', 'Sunday 1 November')
  await expect(window.getByRole('status')).not.toContainText('before')
  await pickDay(page, 'First day', 'Tuesday 3 November')
  await expect(window.getByRole('status')).toHaveText('The last day is before the first.')
  await expect(page.getByRole('button', { name: /^Excel/ })).toBeDisabled()
  await expect(page.getByRole('button', { name: /^Statement/ })).toBeDisabled()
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
  await page.getByRole('button', { name: /^Statement/ }).click()
  await expect(window.getByRole('alert')).toHaveText('The file could not be made. Check your connection and try again.')
})
