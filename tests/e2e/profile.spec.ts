import type { Page } from '@playwright/test'
import { expect, openDemo, signIn, test } from './site'

const menuPhoto = (page: Page) => page.locator('.user-menu .avatar')
const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible()
}
/** A real picture of one colour, made by the browser. */
async function picture(page: Page, kind: 'jpeg' | 'png' | 'webp', colour: string) {
  const address = await page.evaluate(([type, fill]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 600 })
    const context = canvas.getContext('2d')!
    context.fillStyle = fill!
    context.fillRect(0, 0, 800, 600)
    return canvas.toDataURL(`image/${type}`)
  }, [kind, colour])
  return { name: `photo.${kind}`, mimeType: `image/${kind}`, buffer: Buffer.from(address.split(',')[1]!, 'base64') }
}
/** What is shown: the size of the photo in the menu, and its colour in the middle. */
const shown = (page: Page) =>
  menuPhoto(page).locator('img').evaluate(async (img: HTMLImageElement) => {
    await img.decode().catch(() => {}) // fails when the photo is replaced meanwhile; the caller asks again
    const context = document.createElement('canvas').getContext('2d')!
    context.drawImage(img, 0, 0)
    const colour = context.getImageData(100, 100, 1, 1).data
    return { width: img.naturalWidth, height: img.naturalHeight, main: ['red', 'green', 'blue'][[0, 1, 2].reduce((a, i) => (colour[i]! > colour[a]! ? i : a))] }
  })

test('SET-01 the name can be changed', async ({ page }) => {
  await openDemo(page, 'profile')
  const name = page.getByLabel('Name shown in the app')
  await name.fill('Pim')
  await save(page)
  await page.getByRole('button', { name: 'Your profile and settings' }).click()
  await expect(page.locator('.user-menu')).toContainText('Pim')
  await name.fill('')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Enter a name.')).toBeVisible()
  await name.fill('x'.repeat(61))
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('.user-menu')).toContainText('Pim')
})
test('SET-02 the sentence under the goal follows the goal', async ({ page }) => {
  await openDemo(page, 'profile')
  await expect(page.locator('.pace')).toHaveText('You are on pace to save ฿838 this month, ฿162 short of this goal.')
  await page.getByLabel('Monthly saving goal, baht').fill('800')
  await expect(page.locator('.pace')).toHaveText('You are on pace to save ฿838 this month, so this goal is within reach.')
})
test('SET-04 a photo can be added, changed and removed', async ({ page }) => {
  await openDemo(page, 'profile')
  const file = page.locator('input[type=file]')
  await file.setInputFiles(await picture(page, 'jpeg', 'red'))
  for (const [kind, colour] of [['png', 'blue'], ['webp', 'green']] as const) {
    await expect(page.getByText('Photo updated.')).toBeVisible()
    await file.setInputFiles(await picture(page, kind, colour))
    await expect.poll(() => shown(page)).toEqual({ width: 320, height: 320, main: colour })
  }
  await file.setInputFiles({ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('only words') })
  await expect(page.getByText('Choose a JPG, PNG or WebP picture.')).toBeVisible()
  await page.getByRole('button', { name: 'Remove photo' }).click()
  await expect(menuPhoto(page)).toHaveText('P')
})
test('SET-12 several paydays can be set', async ({ page }) => {
  await openDemo(page, 'profile')
  const day = page.getByLabel('Day of the month')
  await day.fill('15')
  await day.press('Enter')
  await page.getByRole('button', { name: 'Remove day 1', exact: true }).click()
  await day.fill('15')
  await expect(page.getByText('That day is already there.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add day' })).toBeDisabled()
  await day.fill('32')
  await expect(page.getByText('Choose a day from 1 to 31.')).toBeVisible()
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(day).toBeFocused()
  // a day that was typed but not added counts as well
  await day.fill('25')
  await save(page)
  await page.reload()
  await expect(page.locator('.payday')).toHaveText(['Day 15', 'Day 20', 'Day 25'])
})
test('AUT-18 deleting the account needs a clear confirmation', async ({ page }) => {
  await openDemo(page, 'profile')
  await expect(page.getByText('This cannot be undone, so download a copy of your entries first.')).toBeVisible()
  await page.getByRole('button', { name: 'Delete account' }).click()
  await page.getByRole('button', { name: 'Keep my account' }).click()
  await expect(page.getByText('Delete everything for good?')).toHaveCount(0)
  await page.getByRole('button', { name: 'Delete account' }).click()
  await page.getByRole('button', { name: 'Yes, delete' }).click()
  await expect(page.getByText('This is a sample account, so nothing was deleted.')).toBeVisible()
})
test('what was typed stays when it could not be saved', async ({ page, context }) => {
  await signIn(page)
  await page.goto('/profile')
  const name = page.getByLabel('Name shown in the app')
  await name.fill('Pim')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Not saved. Check your connection and try again.')).toBeVisible()
  await expect(name).toHaveValue('Pim')
  await context.setOffline(false)
  await save(page)
  await page.reload()
  await expect(name).toHaveValue('Pim')
})
test('SET-06 AUT-17 a photo is kept for its owner, and goes with the account', async ({ page, browser }) => {
  await signIn(page)
  await page.goto('/profile')
  const file = page.locator('input[type=file]')
  await file.setInputFiles(await picture(page, 'png', 'red'))
  await expect.poll(() => shown(page)).toEqual({ width: 320, height: 320, main: 'red' })
  await page.reload()
  await expect.poll(() => shown(page)).toEqual({ width: 320, height: 320, main: 'red' })
  const address = (await menuPhoto(page).locator('img').getAttribute('src'))!
  expect((await page.request.get(address)).status()).toBe(200)

  const other = await browser.newPage()
  await signIn(other)
  expect((await other.request.get(address)).status()).toBe(404)
  await other.close()

  await file.setInputFiles(await picture(page, 'jpeg', 'blue'))
  await expect.poll(() => shown(page)).toEqual({ width: 320, height: 320, main: 'blue' })
  // the old one is not kept
  expect((await page.request.get(`${address}&again`)).status()).toBe(404)

  const phone = await (await browser.newContext({ storageState: await page.context().storageState() })).newPage()
  await phone.goto('/overview')
  await expect(phone).toHaveURL('/overview')

  await page.getByRole('button', { name: 'Delete account' }).click()
  await page.getByRole('button', { name: 'Yes, delete' }).click()
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await page.goto('/profile')
  await expect(page).toHaveURL('/?next=%2Fprofile')
  // another device that was still signed in
  await phone.goto('/accounts')
  await expect(phone.getByRole('button', { name: 'Continue with Google' })).toBeVisible()
  await phone.context().close()
})
