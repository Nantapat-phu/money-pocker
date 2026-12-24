import { readFileSync } from 'node:fs'
import { expect, openDemo, test } from './site'

test('AUT-10 the demo never talks to the database', async ({ page, baseURL }) => {
  const saving: string[] = []
  page.on('request', (request) => {
    const isOwn = /^(data|blob):/.test(request.url()) || request.url().startsWith(baseURL!)
    if (!isOwn || request.method() !== 'GET' || /\/(api|auth)\//.test(request.url())) saving.push(`${request.method()} ${request.url()}`)
  })
  await openDemo(page, 'add')
  await page.getByLabel('Amount in baht').fill('45')
  await page.getByLabel('Item name').fill('Iced tea')
  await page.getByRole('button', { name: 'Save transaction' }).click()
  await page.getByRole('link', { name: 'Transactions', exact: true }).first().click()
  await expect(page.locator('.list-pages')).toContainText('of 58 entries')

  await page.getByRole('button', { name: /^Edit Iced tea/ }).first().click()
  await page.getByLabel('Item name').fill('Iced lemon tea')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(page.getByText('Iced lemon tea').first()).toBeVisible()

  await page.getByRole('button', { name: 'Export', exact: true }).click()
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Excel/ }).click()])

  await page.getByRole('link', { name: 'Import', exact: true }).first().click()
  await page.locator('input[type=file]').setInputFiles({ name: 'my-money.csv', mimeType: 'text/csv', buffer: readFileSync('tests/fixtures/my-money.csv') })
  await page.getByRole('button', { name: 'Import 6 entries' }).click()
  await expect(page.getByRole('heading', { name: 'Imported 6 entries. Please check them yourself.' })).toBeVisible()
  expect(saving).toEqual([])
})

for (const day of ['2026-11-01', '2026-11-30', '2027-02-28'])
  test(`AUT-12 every card of the demo has something to show on ${day}`, async ({ page }) => {
    await page.clock.setSystemTime(new Date(`${day}T09:00:00+07:00`))
    for (const section of ['overview', 'insights', 'goals', 'upcoming']) {
      await openDemo(page, section)
      // what a card says when it has too little to show
      const empty = /Nothing to compare|second month of entries|No cards|Nothing is due|on wants yet|No goal yet|Log something you want|No spending/
      await expect(page.locator('main')).not.toContainText(empty)
      await expect(page.locator('main').getByRole('heading').nth(2)).toBeVisible()
    }
  })

test('WEB-12 an expense, the bell and a window work with the keyboard alone', async ({ page }) => {
  await openDemo(page, 'transactions')
  const focus = page.locator(':focus')
  /** Tab until this has the focus. Every stop on the way has to show where it is. */
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab')
      const stop = await focus.evaluate((e) => {
        const marks = [e, ...(e.closest('.time-field, .row, li, label') ? [e.closest('.time-field, .row, li, label')!] : [])].flatMap((m) => [getComputedStyle(m), getComputedStyle(m, '::after')])
        return { name: e.getAttribute('aria-label') ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.textContent ?? '', isMarked: marks.some((s) => (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none') }
      })
      expect(stop).toMatchObject({ isMarked: true })
      if (name.test(stop.name)) return
    }
    throw new Error(`${name} cannot be reached`)
  }
  await tabTo(/^Notifications/)
  await page.keyboard.press('Enter')
  const bell = page.getByRole('region', { name: 'Notifications' })
  await expect(bell).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(bell).toBeHidden()
  await expect(focus).toHaveAccessibleName(/^Notifications/)

  await tabTo(/^Export$/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(focus).toHaveAccessibleName('Export')

  await openDemo(page, 'add')
  await tabTo(/^Amount in baht/)
  await page.keyboard.type('45')
  await tabTo(/^Item name/)
  await page.keyboard.type('Iced tea')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toContainText('Saved. Drinks')
})
