import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, openDemo, signIn, test } from './site'

const openShare = async (page: Page) => {
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const window = page.getByRole('dialog', { name: 'Share November 2026' })
  await expect(window.getByRole('group', { name: 'How it looks' })).toHaveAttribute('aria-busy', 'false')
  return window
}
/** The size of a PNG is in its first bytes. */
const sizeOf = (path: string) => {
  const bytes = readFileSync(path)
  return [bytes.toString('latin1', 1, 4), bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

test('RPT-15 a month can be saved as five pictures or as one', async ({ page }) => {
  const requests: string[] = []
  await openDemo(page, 'overview')
  const window = await openShare(page)
  page.on('request', (request) => request.method() !== 'GET' && requests.push(request.url()))
  await expect(window.getByRole('img')).toHaveCount(5)
  await expect(window.getByRole('img').first()).toHaveAttribute('alt', /My November money.*57 entries so far/)

  const names: string[] = []
  page.on('download', (file) => names.push(file.suggestedFilename()))
  const first = page.waitForEvent('download')
  await window.getByRole('button', { name: 'Save 5 pictures' }).click()
  expect(sizeOf(await (await first).path())).toEqual(['PNG', 1080, 1920])
  await expect.poll(() => names.sort()).toEqual(['1-start', '2-most', '3-days', '4-often', '5-kept'].map((name) => `money-pocker-2026-11-${name}.png`))

  await window.getByRole('button', { name: 'One picture' }).click()
  await expect(window.getByRole('img')).toHaveCount(1)
  const [one] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Save picture' }).click()])
  expect(one.suggestedFilename()).toBe('money-pocker-2026-11-month.png')
  expect(sizeOf(await one.path())).toEqual(['PNG', 1080, 1350])
  expect(requests).toEqual([])
})
test('RPT-17 only the chosen pictures are saved', async ({ page }) => {
  await openDemo(page, 'overview')
  const window = await openShare(page)
  await window.getByRole('checkbox', { name: 'Picture 2 of 5' }).uncheck()
  await window.getByRole('img').nth(3).click()
  await expect(window).toContainText('3 of 5 pictures chosen')
  const names: string[] = []
  page.on('download', (file) => names.push(file.suggestedFilename()))
  await window.getByRole('button', { name: 'Save 3 pictures' }).click()
  await expect.poll(() => names.sort()).toEqual(['1-start', '3-days', '5-kept'].map((name) => `money-pocker-2026-11-${name}.png`))

  // a new drawing keeps the choice
  await window.getByRole('checkbox', { name: 'Show amounts in baht' }).check()
  await expect(window.getByRole('checkbox', { name: 'Picture 2 of 5' })).not.toBeChecked()
  await window.getByRole('button', { name: 'Choose none' }).click()
  await expect(window.getByRole('button', { name: 'Save picture' })).toBeDisabled()
  await window.getByRole('button', { name: 'Choose all' }).click()
  await expect(window.getByRole('button', { name: 'Save 5 pictures' })).toBeEnabled()
})
test('RPT-13 amounts are left out until they are asked for', async ({ page }) => {
  await openDemo(page, 'overview')
  const window = await openShare(page)
  const kept = window.getByRole('img').last()
  await expect(kept).toHaveAttribute('alt', /I kept so far\. 24%/)
  await expect(kept).not.toHaveAttribute('alt', /฿/)
  await window.getByRole('checkbox', { name: 'Show amounts in baht' }).check()
  await expect(kept).toHaveAttribute('alt', /฿3,001/)
})
test('RPT-16 the pictures go to another app from a phone', async ({ page }) => {
  await page.addInitScript(() => {
    const sent: string[] = []
    Object.assign(globalThis, { sent })
    navigator.canShare = () => true
    navigator.share = async (data) => void sent.push(...data!.files!.map(({ name, type }) => `${name} ${type}`))
  })
  await openDemo(page, 'overview')
  const window = await openShare(page)
  await window.getByRole('checkbox', { name: 'Picture 1 of 5' }).uncheck()
  await window.getByRole('button', { name: 'Share', exact: true }).click()
  await expect.poll(() => page.evaluate(() => (globalThis as unknown as { sent: string[] }).sent.length)).toBe(4)
})
test('RPT-15 pictures that could not be made can be tried again', async ({ page }) => {
  await openDemo(page, 'overview')
  await page.route('**/logo.svg', (route) => route.abort())
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const window = page.getByRole('dialog')
  await expect(window.getByRole('alert')).toHaveText('The pictures could not be made. Check your connection.')
  await page.unroute('**/logo.svg')
  await window.getByRole('button', { name: 'Try again' }).click()
  await expect(window.getByRole('img')).toHaveCount(5)
  await expect(window.getByRole('alert')).toBeHidden()
})
test('RPT-14 a month without spending has no picture, and says so', async ({ page }) => {
  await signIn(page)
  await page.goto('/overview')
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const window = page.getByRole('dialog')
  await expect(window).toContainText('Nothing was spent in this month')
  await expect(window.getByRole('img')).toHaveCount(0)
})
