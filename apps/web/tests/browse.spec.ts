import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { addVia } from './addMenu'

const toast = (page: Page) => page.locator('.tb-toast-region')
const detail = (page: Page) => page.locator('.tb-split__detail')
const items = (page: Page) => page.locator('.tb-result')
const bar = (page: Page) => page.locator('.tb-browsebar')
const addMenu = addVia

async function open(page: Page) {
  await page.goto('#/browse')
  await expect(page.getByRole('heading', { name: 'Browse', level: 1 })).toBeVisible()
  await expect(items(page).first()).toBeVisible()
}

test('lists every term of the glossary, grouped A to Z with a letter header each', async ({ page }) => {
  await open(page)
  await expect(page.getByText('410 terms', { exact: true })).toBeVisible()
  expect(await items(page).count()).toBe(410)
  const letters = await page.locator('.tb-letter').allTextContents()
  expect(letters).toEqual([...letters].sort((a, b) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b))))
  // every term sits under the header of its own first letter
  const wrong = await page.evaluate(() =>
    [...document.querySelectorAll('.tb-letter-group')].filter(g => {
      const letter = g.querySelector('.tb-letter')?.textContent ?? ''
      return [...g.querySelectorAll('.tb-term')].some(t => {
        const c = (t.textContent ?? '')[0] ?? ''
        return (/[a-z]/i.test(c) ? c.toUpperCase() : '#') !== letter
      })
    }).length,
  )
  expect(wrong).toBe(0)
})

test('a term is shown on the right from the start, and clicking another opens it', async ({ page }) => {
  await open(page)
  const first = await items(page).first().locator('.tb-term').textContent()
  await expect(detail(page).locator('h2, h3').first()).toContainText(first ?? '')
  await items(page).nth(3).click()
  await expect(items(page).nth(3)).toHaveAttribute('aria-current', 'true')
  const third = (await items(page).nth(3).locator('.tb-term').textContent()) ?? ''
  await expect(detail(page)).toContainText(third)
})

test('jumping to a letter scrolls to it', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Jump to M' }).click()
  await expect(page.locator('.tb-letter', { hasText: /^M$/ })).toBeInViewport()
})

test('choosing another glossary or all of them changes the list', async ({ page }) => {
  await open(page)
  await page.getByRole('combobox').selectOption({ label: 'Cybersecurity' })
  await expect(page.getByText('674 terms', { exact: true })).toBeVisible()
  await page.getByRole('combobox').selectOption('all')
  await expect(page.getByText('3,326 terms', { exact: true })).toBeVisible()
  await expect(items(page).first().locator('.tb-tag--source')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('combobox')).toHaveValue('all')
})

test('a new term appears in its place in the list; edit and delete work from here', async ({ page }) => {
  await open(page)
  await addMenu(page, 'Add term')
  await page.getByRole('dialog').getByLabel('Term *').fill('Aaardvark')
  await page.getByRole('dialog').getByLabel('Definition *').fill('An animal')
  await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('411 terms', { exact: true })).toBeVisible()
  const mine = items(page).filter({ hasText: 'Aaardvark' })
  await expect(mine).toHaveCount(1)
  await mine.click()
  await detail(page).getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('dialog').getByLabel('Definition *').fill('A burrowing animal')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(mine).toContainText('A burrowing animal')
  await detail(page).getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(toast(page)).toContainText('Deleted “Aaardvark”')
  await expect(page.getByText('410 terms', { exact: true })).toBeVisible()
})

test('an empty glossary says so and offers Add term', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Empty')
  await page.getByRole('button', { name: 'Create' }).click()
  await page.goto('#/browse')
  await expect(page.getByText('No terms loaded.')).toBeVisible()
  await page.getByRole('button', { name: 'Add term', exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('Adding to: Empty')
})

test('the header button opens Browse', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'Browse all terms A–Z' }).click()
  await expect(page).toHaveURL(/#\/browse$/)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })
  test('open a term, go back to the same list, nothing scrolls sideways', async ({ page }) => {
    await open(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    const name = (await items(page).nth(2).locator('.tb-term').textContent()) ?? ''
    await items(page).nth(2).click()
    await expect(page.getByText(name).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible()
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(items(page).first()).toBeVisible()
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: scheme, baseURL: 'http://localhost:5174/termbox/web/' })
    const page = await ctx.newPage()
    await open(page)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await ctx.close()
  })
}

test('after scrolling far down, the glossary, count, Add menu and letters are still in view', async ({ page }) => {
  await open(page)
  await page.mouse.wheel(0, 9000)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(3000)
  const b = bar(page)
  await expect(b.getByRole('combobox')).toBeInViewport()
  await expect(b.getByText('410 terms', { exact: true })).toBeInViewport()
  await expect(b.getByRole('button', { name: 'Add terms' })).toBeInViewport()
  await expect(b.locator('.tb-letters__btn').first()).toBeInViewport()
  // the bar is a few lines high, not a third of the window
  expect((await b.boundingBox())?.height ?? 999).toBeLessThan(160)
  // the letters are one row
  const tops = await b.locator('.tb-letters__btn').evaluateAll(els => new Set(els.map(e => Math.round(e.getBoundingClientRect().top))).size)
  expect(tops).toBe(1)
})

test('the letter being read is marked, and a letter jumps to its heading just below the bar', async ({ page }) => {
  await open(page)
  await bar(page).getByRole('button', { name: 'Jump to M' }).click()
  await expect(bar(page).getByRole('button', { name: 'Jump to M' })).toHaveAttribute('aria-current', 'true')
  const gap = await page.evaluate(() => {
    const h = document.querySelector('.tb-letter-group:has(.tb-letter:is([id$="-M"])) .tb-letter')!.getBoundingClientRect().top
    return h - document.querySelector('.tb-browsebar')!.getBoundingClientRect().bottom
  })
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThan(60)
  await expect(bar(page).locator('[aria-current="true"]')).toHaveCount(1)
})

test('Back to top shows after a long scroll and returns to the start', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('button', { name: 'Back to top' })).toHaveCount(0)
  await page.mouse.wheel(0, 9000)
  await page.getByRole('button', { name: 'Back to top' }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await expect(page.getByRole('button', { name: 'Back to top' })).toHaveCount(0)
})

test('the Add menu offers Add term and Add many, and both work from far down the list', async ({ page }) => {
  await open(page)
  await page.mouse.wheel(0, 9000)
  await addMenu(page, 'Add many')
  await expect(page.getByRole('dialog', { name: 'Add many terms' })).toBeVisible()
  await page.keyboard.press('Escape')
  await addMenu(page, 'Add term')
  await expect(page.getByRole('dialog')).toContainText('Adding to:')
})

test('on a wide screen the bar runs across the whole width and the opened term starts below it', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await open(page)
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!
  const b = await box('.tb-browsebar')
  const list = await box('.tb-split__list')
  const d = await box('.tb-split__detail')
  // the bar is wider than the list column and spans past the detail column
  expect(b.width).toBeGreaterThan(list.width + d.width)
  expect(d.y).toBeGreaterThanOrEqual(b.y + b.height - 1)
  await page.evaluate(() => window.scrollTo({ top: 1500 }))
  const b2 = await box('.tb-browsebar')
  const d2 = await box('.tb-split__detail')
  expect(d2.y).toBeGreaterThanOrEqual(b2.y + b2.height - 1)
  expect(d2.y).toBeLessThan(b2.y + b2.height + 40)
})
