import { expect, openDemo, test } from './site'

test('the profile menu opens with the keyboard, and Escape closes it', async ({ page }) => {
  await openDemo(page)
  const opener = page.getByRole('button', { name: 'Your profile and settings' })
  await opener.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Leave demo' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Leave demo' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await expect(page.getByRole('link', { name: 'Leave demo' })).toBeHidden()
})
test('the skip link is the first thing the keyboard reaches', async ({ page }) => {
  await openDemo(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to the content' })).toBeFocused()
})
test('AUT-09 leaving the demo throws away what was done in it', async ({ page }) => {
  await openDemo(page)
  await page.evaluate(() => {
    const kept = JSON.parse(sessionStorage.getItem('demo') ?? 'null')
    sessionStorage.setItem('demo', JSON.stringify(kept ?? { made: 'up' }))
  })
  await page.getByRole('link', { name: 'Sign in with Google' }).click()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('demo'))).toBeNull()
})
