import AxeBuilder from '@axe-core/playwright'
import type { Locator } from '@playwright/test'
import { expect, openDemo, SECTIONS, signIn, test, useThai } from './site'

const PAGES = ['/', '/privacy', '/terms', ...SECTIONS.map((section) => `/demo/${section}`)]
const WIDTHS = [320, 360, 390, 768, 1024, 1050, 1440]

const LANGUAGES = [{ language: 'English', pages: PAGES }, { language: 'Thai', pages: PAGES.filter((address) => address.startsWith('/demo')) }] // prettier-ignore

for (const { language, pages } of LANGUAGES)
  test(`WEB-03 no page scrolls sideways or cuts text, in ${language}`, async ({ page }) => {
    test.slow()
    if (language === 'Thai') await useThai(page)
    const wrong: string[] = []
    for (const address of pages) {
      await page.goto(address)
      await expect(page.locator('main h1')).toBeVisible()
      for (const size of address.startsWith('/demo') ? ['small', 'large'] : ['']) {
        if (size) await page.evaluate((s) => (document.documentElement.dataset.size = s), size)
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 800 })
          // the mark of a picked choice slides to its new place first
          const isWide = await page.waitForFunction(() => document.documentElement.scrollWidth === document.documentElement.clientWidth, null, { timeout: 1500 }).then(() => false, () => true) // prettier-ignore
          const cut = await page.evaluate(cutTexts)
          if (isWide || cut.length) wrong.push(`${address} ${size} ${width}: ${isWide ? 'too wide ' : ''}${cut.join(' | ')}`)
        }
      }
    }
    expect(wrong).toEqual([])
  })
/** Runs in the page: the texts that are wider than the box they are in. */
function cutTexts() {
  return [...document.querySelectorAll<HTMLElement>('body *')]
    .filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
    .filter((e) => getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1 && !e.closest('[aria-hidden], .sr-only, svg'))
    .map((e) => e.textContent!.trim().slice(0, 60))
}
test.describe('in a Thai browser', () => {
  test.use({ locale: 'th-TH' })
  test('WEB-05 the first visit is in English', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('main h1')).toHaveText('See which days cost you the most.')
    await openDemo(page)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})
test('WEB-11 no page uses the pickers of the browser', async ({ page }) => {
  for (const address of PAGES) {
    await page.goto(address)
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.locator('select, input[type=date], input[type=time], input[type=month]')).toHaveCount(0)
  }
})
for (const { language, pages } of LANGUAGES)
  test(`WEB-13 every page passes the accessibility check, in ${language}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (language === 'Thai') await useThai(page)
    for (const address of pages) {
      await page.goto(address)
      await expect(page.locator('main h1')).toBeVisible()
      // a day's label says "2 November, spending ฿810" where the square shows "2" and "810"
      const { violations } = await new AxeBuilder({ page }).disableRules('label-content-name-mismatch').analyze()
      const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact!)).map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)
      expect([address, serious]).toEqual([address, []])
    }
  })
test('WEB-14 with reduced motion nothing moves, and everything is still shown', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const address of PAGES) {
    await page.goto(address)
    await expect(page.locator('main h1')).toBeVisible()
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
    expect([address, moving]).toEqual([address, 0])
    const hidden = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => getComputedStyle(e).opacity === '0' && e.checkVisibility() && !e.closest('[aria-hidden]')).length)
    expect([address, hidden]).toEqual([address, 0])
  }
})
test('WEB-15 a wrong address and a broken page have their own pages', async ({ page }) => {
  for (const address of ['/no/such/page', '/nothing', '/demo/nothing']) {
    expect((await page.goto(address))!.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'This page is not here.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Go to the first page' })).toBeVisible()
  }
})

test('WEB-17 Cancel goes back to where the visitor came from', async ({ page, context }) => {
  await openDemo(page, 'accounts')
  await page.locator('.account-list').getByRole('button', { name: 'Wallet' }).click()
  await page.getByRole('link', { name: 'Transfer money' }).click()
  await page.getByRole('link', { name: 'Cancel' }).click()
  await expect(page).toHaveURL(/\/demo\/accounts/)
  await expect(page.locator('.account-panel h2')).toHaveText('Wallet')

  // the + of a phone is there on the form too. The same page twice in a row counts as one step
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/demo/accounts')
  await page.getByRole('link', { name: 'Transfer money' }).click()
  await expect(page).toHaveURL(/kind=transfer/)
  await page.locator('.tab-add').click()
  await expect(page).not.toHaveURL(/kind=transfer/)
  await page.getByRole('link', { name: 'Cancel' }).click()
  await expect(page).toHaveURL(/\/demo\/accounts/)

  const direct = await context.newPage()
  await openDemo(direct, 'add')
  await direct.getByRole('link', { name: 'Cancel' }).click()
  await expect(direct).toHaveURL(/\/demo\/overview/)
})

test('WEB-18 coins come out of what was pressed', async ({ page }) => {
  /** Presses `button` and checks that the first coin starts inside `source`, where it was at that moment. */
  const throwFrom = async (button: Locator, source = button) => {
    const start = source.evaluate((element) => new Promise<[number, number]>((resolve) => {
      let box: DOMRect
      addEventListener('click', () => (box = element.getBoundingClientRect()), { capture: true, once: true })
      new MutationObserver((_, watch) => {
        const coin = document.querySelector('.coin')
        if (!coin) return
        watch.disconnect()
        const from = (coin.getAnimations()[0]!.effect as KeyframeEffect).getKeyframes()[0]!.transform as string
        const [x, y] = from.match(/-?[\d.]+(?=px)/g)!.map(Number) as [number, number]
        resolve([(x - box.x) / box.width, (y - box.y) / box.height])
      }).observe(document.body, { childList: true })
    }))
    await button.click()
    for (const part of await start) {
      expect(part).toBeGreaterThan(0)
      expect(part).toBeLessThan(1)
    }
    expect(await page.locator('.coins:popover-open').count()).toBeGreaterThan(0)
    await expect(page.locator('.coin')).toHaveCount(0)
  }
  await openDemo(page)
  await throwFrom(page.getByRole('button', { name: 'Hear something else' }), page.locator('.pocker img'))
  await openDemo(page, 'goals')
  await throwFrom(page.getByRole('button', { name: /Set it to reach/ }), page.locator('.plan-result .huge'))
  await openDemo(page, 'upcoming')
  await page.getByRole('button', { name: /Credit card/ }).first().click()
  await throwFrom(page.getByRole('button', { name: 'Mark as paid: Credit card' }))
})
for (const width of [390, 1440]) test(`WEB-23 a signed-in page opens without waiting for the server, ${width} wide`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 })
  await signIn(page)
  const pages = ['transactions', 'accounts', 'goals', 'upcoming', 'loans', 'add']
  const ready = new Set<string>()
  page.on('requestfinished', (request) => ready.add(new URL(request.url()).pathname.slice(1)))
  await page.reload()
  await expect.poll(() => pages.filter((name) => !ready.has(name))).toEqual([])
  // from here on the server does not answer any more
  await page.route((url) => url.searchParams.has('_rsc'), () => {})
  for (const name of ['Transactions', 'Goals', 'Upcoming']) {
    if (width < 641 && name === 'Upcoming') await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page).toHaveURL(new RegExp(name.toLowerCase()))
  }
})
test('WEB-19 printing shows the cards that were never scrolled to', async ({ page }) => {
  await openDemo(page)
  await page.emulateMedia({ media: 'print' })
  for (const card of await page.locator('.cards > *').all()) await expect(card).toHaveCSS('opacity', '1')
})

test('WEB-24 every number that is worked out says how, and it fits on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const found: Record<string, number> = {}
  for (const section of ['overview', 'insights', 'goals', 'upcoming', 'loans', 'accounts', 'add']) {
    await openDemo(page, section)
    const buttons = page.getByRole('button', { name: /^How it is worked out: / })
    found[section] = await buttons.count()
    for (const button of await buttons.all()) {
      await button.click()
      const tip = page.locator('.how-panel:popover-open')
      await expect(tip).toHaveCount(1)
      await expect(tip).toBeInViewport({ ratio: 1 })
      expect(await tip.innerText()).toMatch(/\w{3}/)
      await page.keyboard.press('Escape')
    }
  }
  expect(found).toEqual({ overview: 4, insights: 4, goals: 4, upcoming: 4, loans: 2, accounts: 1, add: 1 })
})
test('WEB-25 Pocker stays with the thought, and a tick box with its first line', async ({ page }) => {
  for (const width of [1920, 1280, 820, 390, 360]) {
    await page.setViewportSize({ width, height: 900 })
    await openDemo(page)
    const [card, pocker, cloud] = await Promise.all(['.greeting', '.pocker img', '.pocker-cloud'].map(async (part) => (await page.locator(part).boundingBox())!))
    // beside Pocker on a phone, over its shoulder everywhere else, and never far or over the face
    if (width <= 640) {
      expect(cloud!.x - (pocker!.x + pocker!.width), `at ${width}`).toBeLessThan(cloud!.width / 3)
      expect(cloud!.x, `at ${width}`).toBeGreaterThanOrEqual(pocker!.x + pocker!.width)
    } else {
      expect(cloud!.x, `at ${width}`).toBeGreaterThan(pocker!.x + pocker!.width / 2)
      expect(cloud!.x, `at ${width}`).toBeLessThan(pocker!.x + pocker!.width)
      expect(cloud!.y + cloud!.height, `at ${width}`).toBeLessThan(pocker!.y + pocker!.height / 4)
      expect(cloud!.width / pocker!.width, `at ${width}`).toBeGreaterThan(0.8)
      expect(cloud!.y, `at ${width}`).toBeGreaterThanOrEqual(card!.y)
    }
    expect(cloud!.x + cloud!.width, `at ${width}`).toBeLessThanOrEqual(card!.x + card!.width)
  }
  await openDemo(page, 'settings')
  for (const line of await page.locator('.email-alerts .lines > li').all()) {
    const [tick, title] = [(await line.locator('.check').boundingBox())!, (await line.locator('label b').boundingBox())!]
    // the letters start a little below the top of their line
    expect(tick.y - title.y).toBeGreaterThan(2)
    expect(tick.y - title.y).toBeLessThan(title.height / 3)
  }
})

test('WEB-26 a chosen button keeps the color of its words under the mouse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const color = async (button: Element) => {
    await Promise.all(button.getAnimations().map((change) => change.finished))
    return getComputedStyle(button).color
  }
  let found = 0
  for (const section of SECTIONS) {
    await openDemo(page, section)
    // how often a mail comes can only be chosen once it is on
    if (section === 'settings') for (const mail of ['Money summary', 'Backup file']) await page.getByRole('checkbox', { name: mail }).check()
    for (const button of await page.locator('.segmented button[aria-pressed="true"]:enabled:visible').all()) {
      await page.mouse.move(0, 0)
      const before = await button.evaluate(color)
      await button.hover()
      expect(await button.evaluate(color), `${section}, ${await button.innerText()}`).toBe(before)
      found += 1
    }
  }
  expect(found).toBeGreaterThan(8)
})

test('WEB-27 a page that stays open past midnight shows the new day', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-11-22T23:59:30+07:00'))
  await openDemo(page)
  await expect(page.locator('.day-card h2')).toHaveText('Today, 22 November')
  await page.clock.runFor(61_000)
  await expect(page.locator('.day-card h2')).toHaveText('Yesterday, 22 November')
})

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`WEB-28 every page ends with the same line, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const footer = page.getByRole('contentinfo')
    const isAtTheEnd = async (address: string) => {
      await page.goto(address)
      await expect(footer.getByRole('link')).toHaveText(['Money Pocker', 'Privacy', 'Terms'])
      await expect(footer).toContainText('Free to use')
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      // a covered link cannot be pressed, and on a short page the line is still at the bottom
      for (const link of await footer.getByRole('link').all()) await link.click({ trial: true })
      const { y, height: tall } = (await footer.boundingBox())!
      expect(y + tall, address).toBeGreaterThan(height - 130)
    }
    for (const section of SECTIONS) await isAtTheEnd(`/demo/${section}`)
    for (const address of ['/privacy', '/terms']) await isAtTheEnd(address)
    await openDemo(page, 'goals')
    await footer.getByRole('link', { name: 'Privacy' }).click()
    await page.waitForURL('**/privacy')
    await page.getByRole('link', { name: 'Back', exact: true }).click()
    await page.waitForURL('**/demo/goals')
  })
}
test('WEB-33 what is chosen is as heavy as the rest, so nothing moves', async ({ page }) => {
  const isEven = async (parts: string, chosen: string) => {
    const weights = await page.locator(parts).evaluateAll((all, chosen) => all.filter((e) => !e.matches('.is-today')).map((e) => [e.matches(chosen), getComputedStyle(e).fontWeight] as const), chosen)
    expect(weights.filter(([is]) => is).length, parts).toBeGreaterThan(0)
    expect(new Set(weights.map(([, weight]) => weight)).size, parts).toBe(1)
  }
  const pressed = '[aria-pressed=true]'
  await openDemo(page, 'transactions')
  await isEven('.main-nav a', '[aria-current]')
  await page.getByRole('button', { name: 'Month, November 2026' }).click()
  await isEven('.month-grid button', pressed)
  await openDemo(page, 'add')
  await page.getByRole('button', { name: /^Date/ }).first().click()
  await page.locator('.date-grid button:not(.is-today):enabled').first().click()
  await page.getByRole('button', { name: /^Date/ }).first().click()
  await isEven('.date-grid button', pressed)
  await openDemo(page, 'settings')
  await page.getByRole('combobox', { name: 'Week starts on' }).click()
  await isEven('.picker-list:popover-open [role=option]', '[aria-selected=true]')
  await page.keyboard.press('Escape')
  await page.locator('.alert-time button:enabled').first().or(page.locator('#mail-log')).first().scrollIntoViewIfNeeded()
  if (!(await page.locator('#mail-log').isChecked())) await page.locator('#mail-log').check()
  await page.locator('.alert-time button').first().click()
  await isEven('.time-grid button', pressed)
  await page.setViewportSize({ width: 390, height: 844 })
  await openDemo(page, 'transactions')
  await isEven('.tab-bar > :is(a, button):not(.tab-add)', '[aria-current]')
  await openDemo(page, 'upcoming')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await isEven('.tab-more a', '[aria-current]')
})
test('WEB-34 an explanation waits until somebody stops at its icon, and the next one does not', async ({ page }) => {
  await openDemo(page)
  const [first, second] = [page.getByRole('button', { name: 'How it is worked out: Forecast saving' }), page.getByRole('button', { name: /^How it is worked out: / }).last()]
  const open = page.locator('.how-panel:popover-open')
  await second.scrollIntoViewIfNeeded()
  await second.hover()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(600)
  await expect(open).toHaveCount(0)
  await first.scrollIntoViewIfNeeded()
  await first.hover()
  await page.waitForTimeout(100)
  await expect(open).toHaveCount(0, { timeout: 1 })
  await expect(open).toHaveCount(1)
  await page.mouse.move(0, 0)
  await expect(open).toHaveCount(0)
  await second.scrollIntoViewIfNeeded()
  await second.hover()
  await expect(open).toHaveCount(1, { timeout: 200 })
  // a press does not wait
  await page.mouse.move(0, 0)
  await expect(open).toHaveCount(0)
  await page.waitForTimeout(700)
  await first.press('Enter')
  await expect(open).toHaveCount(1, { timeout: 200 })
})
test('WEB-35 a panel grows out of its button', async ({ page }) => {
  /** How far the point it grows from is from the middle of the button, and from the edge beside it. */
  const growsFrom = (button: Locator) =>
    button.evaluate((element) => {
      const panel = document.querySelector<HTMLElement>(':popover-open')!
      const [from, box] = [element.getBoundingClientRect(), panel.getBoundingClientRect()]
      const [x, y] = getComputedStyle(panel).transformOrigin.split(' ').map(parseFloat)
      return { aside: Math.abs(box.left + x! - (from.left + from.width / 2)), away: Math.min(Math.abs(box.top + y! - from.bottom), Math.abs(box.top + y! - from.top)) }
    })
  /** The cards rise when a page opens, and the panel grows. */
  const isStill = () => expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity).length)).toBe(0)
  const check = async (button: Locator) => {
    await button.scrollIntoViewIfNeeded()
    await isStill()
    await button.click()
    await expect(page.locator(':popover-open')).toHaveCount(1)
    await isStill()
    const { aside, away } = await growsFrom(button)
    expect(aside).toBeLessThan(2)
    expect(away).toBeLessThan(12)
    await page.keyboard.press('Escape')
  }
  await openDemo(page, 'settings')
  const list = page.getByRole('combobox', { name: 'Month starts on' })
  await list.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  await check(list)
  await list.evaluate((element) => element.scrollIntoView({ block: 'end' }))
  await check(list)
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await openDemo(page, 'transactions')
    await check(page.getByRole('button', { name: 'Month, November 2026' }))
    await openDemo(page)
    await check(page.getByRole('button', { name: 'How it is worked out: Forecast saving' }))
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('.user-menu > button').click()
  const [menu, item] = [page.locator('.user-menu-list > div'), page.locator('.user-menu-list :is(a, button)').first()]
  // the corner of the menu is the corner of an item and the space around it
  const pixels = (part: Locator, name: string) => part.evaluate((element, name) => parseFloat(getComputedStyle(element).getPropertyValue(name)), name)
  expect(await pixels(menu, 'border-top-left-radius')).toBe((await pixels(item, 'border-top-left-radius')) + (await pixels(menu, 'padding-top')))
})
test('WEB-36 names and links beside each other have space between them, and no dot or line', async ({ page }) => {
  await openDemo(page, 'upcoming')
  const friends = page.locator('.friend-shares').filter({ has: page.locator('.friend + .friend') }).first().locator('.friend')
  await page.goto('/')
  const links = page.locator('.sign-in-links')
  await expect(links).toHaveText('What we storeTerms')
  const apart = async (parts: Locator) => {
    const [one, two] = await Promise.all([0, 1].map(async (i) => parts.nth(i).evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const { left, right } = range.getBoundingClientRect()
      return { left, right, after: getComputedStyle(element, '::after').content }
    })))
    expect(one!.after).toBe('none')
    expect(two!.left - one!.right).toBeGreaterThanOrEqual(12)
  }
  await apart(links.getByRole('link'))
  await openDemo(page, 'upcoming')
  await apart(friends)
})
test('WEB-37 the title stands at the same height on every page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const heights: Record<string, number> = {}
  for (const section of SECTIONS) {
    await openDemo(page, section)
    heights[section] = await page.locator('main h1').evaluate((title) => {
      const words = document.createRange()
      words.selectNodeContents(title)
      return Math.round(words.getClientRects()[0].top)
    })
  }
  expect(new Set(Object.values(heights)).size, JSON.stringify(heights)).toBe(1)
})
