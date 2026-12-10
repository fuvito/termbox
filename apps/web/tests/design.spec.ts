import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

async function openGallery(page: import('@playwright/test').Page) {
  await page.goto('#/design')
  await expect(page.getByTestId('gallery')).toBeVisible()
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme })

    test('the gallery has no accessibility violations', async ({ page }) => {
      await openGallery(page)
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })

    test('the open dialog has no accessibility violations', async ({ page }) => {
      await openGallery(page)
      await page.getByRole('button', { name: 'Delete' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })

    test('the open menu has no accessibility violations', async ({ page }) => {
      await openGallery(page)
      await page.getByRole('button', { name: 'More' }).click()
      await expect(page.getByRole('menu')).toBeVisible()
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })
  })
}

test('the page follows the system dark setting', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' })
  const page = await ctx.newPage()
  await page.goto('#/design')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await ctx.close()
})

test('the More menu switches to dark mode', async ({ page }) => {
  await page.goto('#/design')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Dark mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('every icon-only button has a name', async ({ page }) => {
  await openGallery(page)
  for (const name of ['Browse all terms A–Z', 'Manage sources', 'More', 'Switch to light mode', 'Download']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }
})

test('a tooltip shows on keyboard focus', async ({ page, browserName }) => {
  // Safari's Tab key skips buttons unless the person turned on "Press Tab to highlight each item"
  test.skip(browserName === 'webkit', 'Tab does not reach buttons in Safari by default')
  await openGallery(page)
  const download = page.getByRole('button', { name: 'Download' })
  await download.focus()
  await page.keyboard.press('Shift+Tab') // move away and back with the keyboard, so focus-visible applies
  await page.keyboard.press('Tab')
  await expect(download).toBeFocused()
  expect(await download.evaluate(el => getComputedStyle(el, '::after').display)).toBe('block')
  // and takes no room while hidden
  await page.getByRole('button', { name: 'Switch to light mode' }).focus()
  await page.getByRole('heading', { name: 'Design gallery' }).click()
  expect(await download.evaluate(el => getComputedStyle(el, '::after').display)).toBe('none')
})

test('the menu works with the keyboard and gives focus back', async ({ page }) => {
  await openGallery(page)
  const more = page.getByRole('button', { name: 'More' })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem').first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem').nth(1)).toBeFocused()
  const count = await page.getByRole('menuitem').count()
  for (let i = 2; i < count + 1; i++) await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem').first()).toBeFocused() // wraps around
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(more).toBeFocused()
})

test('clicking outside closes the menu', async ({ page }) => {
  await openGallery(page)
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('heading', { name: 'Design gallery' }).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
})

test('the dialog closes with Esc and with Cancel, and focus returns to its button', async ({ page }) => {
  await openGallery(page)
  const del = page.getByRole('button', { name: 'Delete', exact: true })
  await del.click()
  await expect(page.getByRole('dialog', { name: 'Delete this term?' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(del).toBeFocused()
  await del.click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Copy shows a confirmation that screen readers announce, then it goes away', async ({ page }) => {
  await openGallery(page)
  await page.getByRole('button', { name: 'Copy' }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Copied to clipboard')
  await expect(status).toBeEmpty({ timeout: 6_000 })
})

test('the search field clears with its button', async ({ page }) => {
  await openGallery(page)
  const field = page.getByRole('searchbox', { name: 'Search terms' })
  await expect(field).toHaveValue('pcr')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(field).toHaveValue('')
  await expect(page.getByRole('button', { name: 'Clear search' })).toHaveCount(0)
})

test('Term and Definition switch with the arrow keys', async ({ page }) => {
  await openGallery(page)
  const term = page.getByRole('radio', { name: 'Term' })
  await term.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Definition' })).toBeChecked()
})

test('wide screens show two columns, phones show one', async ({ page }) => {
  await openGallery(page)
  const cards = page.locator('.tb-split > .tb-card')
  await page.setViewportSize({ width: 1100, height: 800 })
  const [a, b] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()]
  expect(b?.x).toBeGreaterThan((a?.x ?? 0) + (a?.width ?? 0) - 1)
  await page.setViewportSize({ width: 390, height: 800 })
  const [c, d] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()]
  expect(d?.y).toBeGreaterThan((c?.y ?? 0) + (c?.height ?? 0) - 1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})


test('the header shows the TermBox icon before the name, and the whole brand is one link to search', async ({ page }) => {
  await page.goto('#/about')
  const brand = page.getByRole('link', { name: /TermBox\s*on the web/ })
  await expect(brand.locator('svg.tb-header__logo')).toBeVisible()
  const logo = await brand.locator('svg.tb-header__logo').boundingBox()
  const text = await brand.locator('span').first().boundingBox()
  expect((logo?.x ?? 0) + (logo?.width ?? 0)).toBeLessThanOrEqual(text?.x ?? 0) // the icon sits before the words
  await brand.click()
  await expect(page).toHaveURL(/#\/$/)
  // it reacts to the pointer, so it reads as clickable
  await brand.hover()
  await page.waitForTimeout(250)
  const bg = await brand.evaluate(el => getComputedStyle(el).backgroundColor)
  expect(bg).not.toBe('rgba(0, 0, 0, 0)')
})
