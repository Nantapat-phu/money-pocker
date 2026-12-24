import { expect, openDemo, SECTIONS, test } from './site'

test('the profile menu opens with the keyboard, and Escape closes it', async ({ page }) => {
  await openDemo(page)
  const opener = page.getByRole('button', { name: 'Your profile and settings' })
  await opener.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Leave demo' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Profile' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await expect(page.getByRole('link', { name: 'Leave demo' })).toBeHidden()
})
test('the skip link is the first thing the keyboard reaches', async ({ page }) => {
  await openDemo(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to the content' })).toBeFocused()
})
test('WEB-30 pressing beside the menu of a phone only closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openDemo(page)
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  const accounts = page.locator('.tab-more').getByRole('link', { name: 'Accounts' })
  await menu.click()
  await expect(accounts).toBeVisible()
  const under = (await page.locator('.page-head').getByRole('button', { name: 'Previous month' }).boundingBox())!
  await page.mouse.click(under.x + under.width / 2, under.y + under.height / 2)
  await expect(accounts).toHaveCount(0)
  await expect(page.locator('.page-head')).toContainText('November 2026')
  await menu.click()
  await page.locator('.tab-bar').getByRole('link', { name: 'Transactions' }).click()
  await expect(page).toHaveURL(/transactions$/)
  await expect(accounts).toHaveCount(0)
})
test('WEB-31 a phone does not zoom in on a field', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const section of SECTIONS) {
    await openDemo(page, section)
    const small = await page.locator('main :is(input:not([type=checkbox], [type=file], [type=radio]), textarea)').evaluateAll((fields) => fields.filter((f) => parseFloat(getComputedStyle(f).fontSize) < 16).map((f) => f.outerHTML))
    expect(small, section).toEqual([])
  }
})
test('WEB-32 the demo opens in English when the Thai words do not load', async ({ page }) => {
  await openDemo(page, 'settings')
  const words = page.waitForResponse(async (file) => file.url().endsWith('.js') && (await file.text()).includes('จ่ายมากที่สุดกับ'))
  await page.getByRole('group', { name: 'Language', exact: true }).getByRole('button', { name: 'ไทย' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await page.route((await words).url(), (route) => route.abort())
  await page.goto('/demo/goals')
  await expect(page.locator('main h1')).toHaveText('Save ฿1,000 this month')
})
test('AUT-09 leaving the demo throws away what was done in it', async ({ page }) => {
  await openDemo(page)
  await page.evaluate(() => {
    const kept = JSON.parse(sessionStorage.getItem('demo') ?? 'null')
    sessionStorage.setItem('demo', JSON.stringify(kept ?? { made: 'up' }))
  })
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await page.waitForURL(/\d\/overview$/)
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('demo'))).toBeNull()
})
