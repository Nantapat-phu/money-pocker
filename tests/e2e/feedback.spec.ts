import type { Page } from '@playwright/test'
import pg from 'pg'
import { addressOf } from '../db/setup'
import { expect, openDemo, SECTIONS, signIn, test } from './site'

async function openFeedback(page: Page) {
  await page.getByRole('button', { name: 'Your profile and settings' }).click()
  await page.getByRole('button', { name: 'Feedback' }).click()
  return page.getByRole('dialog', { name: 'Send feedback' })
}

test('FBK-01 Feedback opens from the profile menu on every page', async ({ page }) => {
  for (const section of SECTIONS) {
    await openDemo(page, section)
    const form = await openFeedback(page)
    for (const kind of ['A problem', 'Hard to use', 'An idea']) await expect(form.getByRole('button', { name: kind })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(form).toBeHidden()
  }
})
test('FBK-03 the user sees what is attached before sending', async ({ page }) => {
  await openDemo(page, 'goals')
  const form = await openFeedback(page)
  await expect(form).toContainText('page name, your screen size and your browser')
  await expect(form).toContainText('Your money data is never included.')
})
test('FBK-02 the counter counts each face as one, and an empty or a long message is not sent', async ({ page }) => {
  await openDemo(page)
  const form = await openFeedback(page)
  const box = form.getByRole('textbox')
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(form).toContainText('Write a few words first.')
  await expect(box).toBeFocused()
  await box.fill('😀😀 hello')
  await expect(form).toContainText('8 / 1,000')
  await expect(form).not.toContainText('Write a few words first.')
  await box.fill('a'.repeat(1001))
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(form).toContainText('Use up to 1000 characters.')
})
test('FBK-05 closing the window keeps the text until the page changes', async ({ page }) => {
  await openDemo(page)
  let form = await openFeedback(page)
  await form.getByRole('button', { name: 'An idea' }).click()
  await form.getByRole('textbox', { name: 'What would you like to have?' }).fill('A dark theme')
  await form.getByRole('button', { name: 'Close' }).click()
  form = await openFeedback(page)
  await expect(form.getByRole('textbox', { name: 'What would you like to have?' })).toHaveValue('A dark theme')
  await page.keyboard.press('Escape')
  await page.locator('.main-nav').getByRole('link', { name: 'Goals' }).click()
  await expect(page).toHaveURL(/goals/)
  form = await openFeedback(page)
  await expect(form.getByRole('textbox', { name: 'What happened, and what did you expect?' })).toHaveValue('')
})
test('FBK-07 feedback from the demo is sent too, and belongs to nobody', async ({ page }) => {
  const db = new pg.Client(addressOf('money_pocker_e2e'))
  await db.connect()
  try {
    await openDemo(page, 'transactions?q=coffee')
    const message = `A dark theme ${crypto.randomUUID()}`
    let form = await openFeedback(page)
    await form.getByRole('textbox').fill(message)
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByRole('dialog', { name: 'Thank you' })).toContainText('Your feedback was sent.')
    await page.keyboard.press('Escape')
    form = await openFeedback(page)
    await expect(form.getByRole('textbox')).toHaveValue('')

    const { rows: [row] } = await db.query('select * from public.feedback where message = $1', [message])
    expect(row).toMatchObject({ user_id: null, kind: 'problem', page: 'Transactions', screen_size: expect.stringMatching(/^\d+x\d+$/), browser: expect.stringContaining('Mozilla') })
    expect(JSON.stringify(row)).not.toContain('coffee')

    await db.query(`insert into public.feedback (kind, message, page) select 'idea', 'x', 'Goals' from generate_series(1, 20 - (select count(*)::int from public.feedback where user_id is null))`)
    await form.getByRole('textbox').fill('One more')
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(form).toContainText('The demo has sent a lot of messages today. Please try again tomorrow.')
  } finally {
    await db.query('delete from public.feedback where user_id is null')
    await db.end()
  }
})
test('FBK-04 FBK-06 signed in it is saved without the search, and the 11th of a day is refused', async ({ page }) => {
  const db = new pg.Client(addressOf('money_pocker_e2e'))
  await db.connect()
  try {
    await signIn(page)
    await page.goto('/transactions?q=coffee')
    const message = `The list jumps ${crypto.randomUUID()}`
    let form = await openFeedback(page)
    await form.getByRole('textbox').fill(message)
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByRole('dialog', { name: 'Thank you' })).toContainText('Your feedback was sent.')
    await page.keyboard.press('Escape')

    const { rows: [row] } = await db.query('select * from public.feedback where message = $1', [message])
    expect(row).toMatchObject({ kind: 'problem', page: 'Transactions', screen_size: expect.stringMatching(/^\d+x\d+$/), browser: expect.stringContaining('Mozilla'), status: 'new' })
    expect(JSON.stringify(row)).not.toContain('coffee')

    await db.query(`insert into public.feedback (user_id, kind, message, page) select $1, 'idea', 'x', 'Goals' from generate_series(1, 9)`, [row.user_id])
    form = await openFeedback(page)
    await expect(form.getByRole('textbox')).toHaveValue('')
    await form.getByRole('textbox').fill('One more')
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(form).toContainText('You have sent 10 messages today. Please try again tomorrow.')
    await expect(form.getByRole('textbox')).toHaveValue('One more')
  } finally {
    await db.end()
  }
})

test('FBK-08 the window stays until the answer is there, and a message that did not go out is still in it', async ({ page }) => {
  await signIn(page)
  await page.goto('/goals')
  let answer = () => {}
  const waiting = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/goals', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    await waiting
    await route.abort()
  })
  const form = await openFeedback(page)
  const box = form.getByRole('textbox')
  await box.fill('The bars are hard to read')
  await form.getByRole('button', { name: 'Send' }).click()
  await expect(form.getByRole('button', { name: 'Close' })).toBeDisabled()
  await expect(box).not.toBeEditable()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.mouse.click(2, 2)
  await expect(form).toBeVisible()
  answer()
  await expect(form).toContainText('Not sent. Check your connection and try again.')
  await expect(box).toHaveValue('The bars are hard to read')
  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
})
