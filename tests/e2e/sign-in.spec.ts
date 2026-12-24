import { expect, openDemo, SECTIONS, signIn, test } from './site'

const EVERY_ADDRESS = ['overview', 'transactions', 'accounts', 'goals', 'upcoming', 'loans', 'add', 'import', 'profile', 'settings']

test('AUT-01 AUT-03 anyone can sign up, stays signed in, and Back shows nothing after signing out', async ({ page, context }) => {
  await signIn(page)
  await expect(page.locator('main h1')).toBeVisible()
  const again = await context.newPage()
  await again.goto('/')
  await expect(again).toHaveURL(/\/overview$/)
  await again.close()

  await page.getByRole('button', { name: 'Your profile and settings' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
})
test('AUT-25 a tab that was left open does not stay in after signing out in another', async ({ page, context }) => {
  await signIn(page)
  const other = await context.newPage()
  await other.goto('/overview')
  await other.getByRole('button', { name: 'Your profile and settings' }).click()
  await other.getByRole('button', { name: 'Sign out' }).click()
  await expect(other.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
})
test('AUT-26 a tab of one person does not touch the data of the next one', async ({ page, context }) => {
  await signIn(page)
  await page.goto('/add')
  const other = await context.newPage()
  await other.goto('/overview')
  await other.getByRole('button', { name: 'Your profile and settings' }).click()
  await other.getByRole('button', { name: 'Sign out' }).click()
  await context.clearCookies({ name: 'google' })
  await other.getByRole('button', { name: 'Continue with Google' }).click()
  await other.waitForURL('**/overview')
  // the first tab does not know yet
  await page.getByLabel('Amount in baht').fill('75')
  await page.getByLabel('Item name').fill('Lunch')
  await page.getByRole('button', { name: 'Save transaction' }).click()
  await expect(page.locator('.form-error')).toBeVisible()
  await other.goto('/transactions')
  await expect(other.locator('main')).not.toContainText('Lunch')
  // coming back to it shows the pages of whoever is signed in now
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await expect(page.getByLabel('Item name')).toHaveValue('')
})
test('AUT-02 cancelling at Google returns to Sign in with a message', async ({ page }) => {
  await page.route('**/google?*', (route) => {
    const back = new URL(route.request().url()).searchParams.get('redirect_uri')
    return route.fulfill({ contentType: 'text/html', body: `<form method="post" action="${back}"><input name="error" value="access_denied"></form><script>document.forms[0].submit()</script>` })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await expect(page.getByText('You stopped at Google, so nothing was made.')).toBeVisible()
  await expect(page).toHaveURL(/\?problem=cancelled$/)
})
test('AUT-22 a token that was made for another browser does not sign in', async ({ page, request }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL('**/overview')
  const id = (await page.context().cookies('http://localhost:54399')).find((c) => c.name === 'google')!.value
  for (const cookie of ['', 'google-sign-in=another /overview']) {
    const answer = await request.post('/auth/google', { form: { id_token: `${id} stolen` }, headers: { cookie }, maxRedirects: 0 })
    expect([answer.status(), new URL(answer.headers().location!).search]).toEqual([303, '?problem=sign-in'])
    expect(answer.headers()['set-cookie'] ?? '').not.toContain('auth-token=')
  }
})
test('AUT-21 no script can read the session or call another site', async ({ page }) => {
  await signIn(page)
  expect(await page.evaluate(() => document.cookie)).not.toContain('auth')
  expect((await page.context().cookies()).filter((c) => c.name.includes('auth-token')).every((c) => c.httpOnly)).toBe(true)
  const isSent = await page.evaluate(() => fetch('http://localhost:54399/auth/v1/user', { mode: 'no-cors' }).then(() => true, () => false))
  expect(isSent).toBe(false)
})
test('AUT-04 every page sends a signed-out visitor to Sign in', async ({ request }) => {
  for (const section of EVERY_ADDRESS) {
    const answer = await request.get(`/${section}`, { maxRedirects: 0 })
    expect([section, answer.status(), answer.headers().location]).toEqual([section, 307, `/?next=%2F${section}`])
    expect(await answer.text()).not.toMatch(/ledger|฿/)
  }
})
test('AUT-05 a server action refuses a signed-out visitor', async ({ page, request }) => {
  await page.clock.setSystemTime(new Date('2026-11-22T15:00:00+07:00'))
  await signIn(page)
  // the greeting knows the hour once the page listens
  await expect(page.locator('main h2').first()).toContainText('Good afternoon')
  const called = page.waitForRequest((r) => Boolean(r.headers()['next-action']))
  await page.evaluate(() => {
    // the visitor went away for a while, so the site asks for the newest data
    const go = (hidden: boolean) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }
    go(true)
    const now = Date.now
    Date.now = () => now() + 3_600_000
    go(false)
  })
  const sent = await called
  const again = { headers: { 'next-action': sent.headers()['next-action']!, 'content-type': 'text/plain;charset=UTF-8' }, data: sent.postData() ?? '[]' }
  const answer = await request.post('/overview', again)
  expect(answer.status()).toBe(401)
  expect(await answer.text()).not.toMatch(/saving_goal|Everyday/)
})
test('AUT-07 AUT-08 the demo opens every page without signing in, and says it is a demo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Watch demo' }).click()
  await expect(page).toHaveURL(/\/demo\/overview$/)
  for (const section of SECTIONS) {
    await openDemo(page, section)
    await expect(page.getByText('You are in the demo.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  }
})
test('AUT-19 the privacy page is open to everyone and says what is kept', async ({ page }) => {
  await page.goto('/privacy')
  for (const words of ['What we store', 'Who can', 'delete']) await expect(page.getByText(words, { exact: false }).first()).toBeVisible()
})
test('AUT-23 the button in the demo opens Google at once', async ({ page }) => {
  await openDemo(page, 'accounts')
  const google = page.waitForRequest('**/google?*')
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  expect(new URL((await google).url()).searchParams.get('redirect_uri')).toMatch(/\/auth\/google$/)
  await expect(page).toHaveURL(/\/overview$/)
  await expect(page.getByText('You are in the demo.')).toBeHidden()
  // somebody who is signed in already goes straight to their own pages
  await openDemo(page)
  await page.route('**/google?*', (route) => route.abort())
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(page).toHaveURL(/\d\/overview$/)
})
test('AUT-24 the terms are open to everyone and one press away', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Terms' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of service' })).toBeVisible()
  await page.getByRole('link', { name: 'What we store' }).first().click()
  await expect(page).toHaveURL(/\/privacy$/)
})
test('AUT-20 the slides move by themselves, stop, and can be turned by hand', async ({ page }) => {
  await page.goto('/')
  const heading = page.locator('main h1')
  await expect(heading).toHaveText('See which days cost you the most.')
  await page.clock.runFor(3100)
  await expect(heading).toHaveText('See how much you log each day.')
  await page.getByRole('button', { name: 'Stop moving on its own' }).click()
  await page.clock.runFor(6100)
  await expect(heading).toHaveText('See how much you log each day.')
  await page.getByRole('button', { name: 'Next feature' }).click()
  await expect(heading).toHaveText('Every card and account in one place.')
  await page.getByRole('button', { name: 'Previous feature' }).click()
  await expect(heading).toHaveText('See how much you log each day.')
})
test('ACC-16 what was saved is there after signing in again, without a second set', async ({ page }) => {
  await signIn(page)
  await page.goto('/accounts')
  await page.getByRole('button', { name: 'Add account' }).click()
  await page.getByLabel('Account name').fill('Savings')
  await page.getByLabel('Money in it now, baht').fill('1,250.50')
  await page.getByRole('button', { name: 'Save account' }).click()
  await expect(page.locator('.account-list')).toContainText('Savings')
  await page.getByRole('button', { name: 'Your profile and settings' }).click()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await signIn(page)
  await page.goto('/accounts')
  await expect(page.locator('.account-list').getByRole('button')).toContainText(['Everyday', 'Cash', 'Savings'])
  await expect(page.locator('.account-list')).toContainText('฿1,251')
})
