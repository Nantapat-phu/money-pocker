import { test as base, expect, type Page } from '@playwright/test'

/** Every test runs on the evening of Sunday 22 November 2026, in Thailand, when the demo has entries for that day. */
export const test = base.extend({
  page: async ({ page }, runTest) => {
    await page.clock.install({ time: new Date('2026-11-22T20:30:00+07:00') })
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => message.type() === 'error' && /hydrat|React|key/i.test(message.text()) && problems.push(message.text()))
    await runTest(page)
    expect(problems).toEqual([])
  },
})
export { expect }

/** The pages that are in the menu so far, by their address. */
export const SECTIONS = ['overview', 'insights', 'transactions', 'add', 'accounts', 'goals', 'upcoming', 'loans', 'import', 'profile', 'settings']

export async function openDemo(page: Page, section = 'overview') {
  await page.goto(`/demo/${section}`)
  await expect(page.locator('main h1')).toBeVisible()
}
/** Signs in. Every test is somebody new, and stays that person. */
export async function signIn(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL('**/overview')
}

/** The demo stays in the language it was put in. */
export async function useThai(page: Page) {
  await openDemo(page, 'settings')
  await page.locator('.settings-side').getByRole('button', { name: 'ไทย' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
}
