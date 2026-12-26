import type { Page } from '@playwright/test'
import { expect, openDemo, test } from './site'

const list = (page: Page) => page.locator('.account-list')
const account = (page: Page, name: string) => list(page).getByRole('button').filter({ has: page.getByText(name, { exact: true }).locator('visible=true') })
const panel = (page: Page) => page.locator('.account-panel')
const dialog = (page: Page) => page.getByRole('dialog')
const choose = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option }).click()
}
const adjustTo = async (page: Page, name: string, amount: string) => {
  await account(page, name).click()
  await page.getByRole('button', { name: 'Adjust balance' }).click()
  await page.getByLabel('What is really in it now, baht').fill(amount)
  await page.getByRole('button', { name: 'Save balance' }).click()
}
const removeCash = async (page: Page) => {
  await adjustTo(page, 'Cash', '0')
  await page.getByRole('button', { name: 'Remove account' }).click()
  await dialog(page).getByRole('button', { name: 'Remove account' }).click()
}

test.beforeEach(({ page }) => openDemo(page, 'accounts'))

test('ACC-01 ACC-02 the page adds up every account and card', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You have ฿4,121 and owe ฿640')
  await expect(page.getByText('That leaves ฿3,481 across your accounts and cards.')).toBeVisible()
  await expect(list(page).getByRole('button')).toContainText(['฿3,330', '฿411', '฿380', '-฿640'])
})

test('ACC-03 every kind of account can be added', async ({ page }) => {
  for (const [name, kind] of [['Savings', 'Bank account'], ['Rabbit', 'E-wallet'], ['Coin jar', 'In hand']] as const) {
    await page.getByRole('button', { name: 'Add account' }).click()
    await page.getByLabel('Account name').fill(name)
    if (kind !== 'Bank account') await choose(page, 'Kind', kind)
    await page.getByRole('button', { name: 'Save account' }).click()
    await expect(account(page, name)).toContainText(kind)
  }
  await page.getByRole('button', { name: 'Add card' }).click()
  await page.getByLabel('Card name').fill('Second card')
  await page.getByLabel('Last 4 digits').fill('9999')
  await choose(page, 'Pays from', 'Monthly bill, credit card')
  await page.getByLabel('Bill due on day').fill('5')
  await page.getByRole('button', { name: 'Save card' }).click()
  await expect(account(page, 'Second card')).toContainText('Credit card')
  await expect(page.getByRole('button', { name: 'Show Second card ending 9999' }).first()).toBeVisible()
})

test('ACC-05 a debit card takes money from an account and has no balance of its own', async ({ page }) => {
  await page.getByRole('button', { name: 'Add card' }).click()
  await page.getByLabel('Card name').fill('Campus card')
  await page.getByLabel('Last 4 digits').fill('1234')
  await page.getByRole('button', { name: 'Save card' }).click()
  await expect(page.getByRole('button', { name: 'Show Campus card ending 1234' }).first()).toBeVisible()
  await expect(page.getByText('That leaves ฿3,481')).toBeVisible()
  await expect(list(page).getByRole('button')).toHaveCount(4)
})

test('ACC-06 removing a debit card keeps the account and its entries', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Student debit' }).click()
  await dialog(page).getByRole('button', { name: 'Remove card' }).click()
  await expect(dialog(page)).toContainText('Everyday keeps its money and all its entries.')
  await dialog(page).getByRole('button', { name: 'Remove card' }).click()
  await expect(page.getByRole('button', { name: /Show Student debit/ })).toHaveCount(0)
  await expect(account(page, 'Everyday')).toContainText('฿3,330')
  await expect(page.locator('.latest-entries li')).toHaveCount(5)
})

test('ACC-07 a new account name shows everywhere', async ({ page }) => {
  await account(page, 'Wallet').click()
  await panel(page).getByRole('button', { name: 'Edit Wallet' }).click()
  await dialog(page).getByLabel('Account name').fill('Daily wallet')
  await dialog(page).getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog(page)).toBeHidden()
  await expect(account(page, 'Daily wallet')).toContainText('฿411')
  await expect(panel(page).getByRole('heading', { name: 'Daily wallet' })).toBeVisible()
  await page.getByRole('button', { name: /Show Wallet card/ }).last().click()
  await expect(page.getByRole('button', { name: /Show Wallet card/ }).first()).toContainText('Daily wallet')
})

test('ACC-10 no form asks for a full card number, expiry date or CVV', async ({ page }) => {
  await page.getByRole('button', { name: 'Add account' }).click()
  await page.getByRole('button', { name: 'Add card' }).click()
  await choose(page, 'Pays from', 'Monthly bill, credit card')
  const labels = async () => (await page.locator('label > span').allTextContents()).filter((label) => /number|digit|expir|cvv|cvc|pin\b/i.test(label))
  expect(await labels()).toEqual(['Last 4 digits'])
  await page.getByRole('button', { name: 'Cancel' }).last().click()
  await page.getByRole('button', { name: 'Edit Student debit' }).click()
  expect(await labels()).toEqual(['Last 4 digits'])
  await page.keyboard.press('Escape')
  await account(page, 'Credit card').first().click()
  await panel(page).getByRole('button', { name: 'Edit Credit card' }).click()
  expect(await labels()).toEqual(['Last 4 digits'])
})

test('ACC-12 ACC-14 only a credit card asks for a bill day, and needs one', async ({ page }) => {
  await page.getByRole('button', { name: 'Add account' }).click()
  const billDay = page.getByLabel('Bill due on day')
  for (const kind of ['E-wallet', 'In hand', 'Bank account']) {
    await choose(page, 'Kind', kind)
    await expect(billDay).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Add card' }).click()
  await expect(billDay).toHaveCount(0)
  await page.getByLabel('Card name').fill('Second card')
  await page.getByLabel('Last 4 digits').fill('9999')
  await choose(page, 'Pays from', 'Monthly bill, credit card')
  await page.getByRole('button', { name: 'Save card' }).click()
  await expect(billDay).toHaveAccessibleDescription('Enter the day of the month your card bill is due, from 1 to 31.')
  await expect(account(page, 'Second card')).toHaveCount(0)
})

test('ACC-17 an account that still holds money cannot be removed', async ({ page }) => {
  await account(page, 'Cash').click()
  await page.getByRole('button', { name: 'Remove account' }).click()
  await expect(dialog(page)).toContainText('There is still ฿380 in it. Transfer it to another account, or adjust the balance to 0.')
  await expect(dialog(page).getByRole('button', { name: 'Remove account' })).toHaveCount(0)
})

test('ACC-19 ACC-20 removing asks first, and the past stays', async ({ page }) => {
  await adjustTo(page, 'Cash', '0')
  await page.getByRole('button', { name: 'Remove account' }).click()
  await expect(dialog(page)).toContainText('You can bring this one back from there any time.')
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(account(page, 'Cash')).toBeVisible()
  await page.getByRole('button', { name: 'Remove account' }).click()
  await dialog(page).getByRole('button', { name: 'Remove account' }).click()
  await expect(account(page, 'Cash')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add card' }).click()
  await page.getByRole('combobox', { name: 'Pays from' }).click()
  await expect(page.getByRole('option')).toHaveText(['Everyday', 'Wallet', 'Monthly bill, credit card'])
})

test('ACC-22 the main account cannot be removed', async ({ page }) => {
  await adjustTo(page, 'Everyday', '0')
  await page.getByRole('button', { name: 'Remove account' }).click()
  await expect(dialog(page)).toContainText('Choose another main account first')
  await expect(dialog(page).getByRole('button', { name: 'Remove account' })).toHaveCount(0)
})

test('ACC-23 a removed account can be brought back', async ({ page }) => {
  await removeCash(page)
  await page.getByRole('button', { name: 'Account history (1)' }).click()
  await expect(dialog(page)).toContainText('In hand. Removed 22 November.')
  await dialog(page).getByRole('button', { name: 'Bring back Cash' }).click()
  await expect(dialog(page)).toContainText('Cash is back in your accounts.')
  await dialog(page).getByRole('button', { name: 'Close' }).click()
  await account(page, 'Cash').click()
  await expect(page.locator('.latest-entries')).toContainText('Iced tea')
})

test('ACC-24 ACC-25 the name of a removed account can be used again', async ({ page }) => {
  await removeCash(page)
  await page.getByRole('button', { name: 'Add account' }).click()
  await page.getByLabel('Account name').fill('cash')
  await expect(page.getByText('You removed an account with this name.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Bring back Cash' })).toBeVisible()
  await page.getByLabel('Account name').fill('Cash')
  await page.getByRole('button', { name: 'Save account' }).click()
  await page.getByRole('button', { name: 'Account history (1)' }).click()
  await dialog(page).getByRole('button', { name: 'Bring back Cash' }).click()
  await dialog(page).getByLabel(/New name for the old account/).fill('Old cash')
  await page.keyboard.press('Enter')
  await dialog(page).getByRole('button', { name: 'Close' }).click()
  await expect(account(page, 'Old cash')).toBeVisible()
  await expect(account(page, 'Cash')).toBeVisible()
})

test('ACC-30 the same balance records nothing', async ({ page }) => {
  await account(page, 'Wallet').click()
  await page.getByRole('button', { name: 'Adjust balance' }).click()
  await page.getByLabel('What is really in it now, baht').fill('411')
  await expect(page.getByText('It already matches.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save balance' })).toBeDisabled()
})

test("ACC-33 choosing a card shows that card's entries", async ({ page }) => {
  await page.getByRole('button', { name: /Show Credit card/ }).last().click()
  await expect(page.locator('.latest-entries li')).toHaveText(['18 NovShoes-฿575', '7 NovLunch-฿65'])
})

test('paying the credit card is a transfer that can be undone', async ({ page }) => {
  await account(page, 'Credit card').first().click()
  await page.getByRole('button', { name: 'Pay ฿640 from Everyday' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You have ฿3,481')
  await page.getByRole('button', { name: 'Undo payment' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You have ฿4,121 and owe ฿640')
})

test('a list can be used with the keyboard alone', async ({ page }) => {
  await page.getByRole('button', { name: 'Add account' }).click()
  const kind = page.getByRole('combobox', { name: 'Kind' })
  await kind.focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'Bank account' })).toBeFocused()
  await page.keyboard.press('i')
  await page.keyboard.press('Enter')
  await expect(kind).toHaveText('In hand')
  await expect(kind).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(kind).toBeFocused()
})
