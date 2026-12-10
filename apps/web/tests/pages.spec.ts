import { expect, test } from '@playwright/test'

// Page titles, focus on a page change, long text and unknown addresses.

test('a very long word does not make the page scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  await expect(page.getByRole('searchbox')).toBeVisible()
  for (const q of ['x'.repeat(120), `https://example.com/${'a'.repeat(80)}`]) {
    await page.getByRole('searchbox').fill(q)
    await expect(page.locator('.tb-noresults')).toBeVisible()
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(extra).toBe(0)
  }
})

test('opening Glossaries directly never shows an unfinished screen', async ({ page }) => {
  const seen = new Set<string>()
  await page.exposeFunction('seen', (text: string) => seen.add(text))
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const t = document.querySelector('main')?.textContent ?? ''
      if (t) (window as unknown as { seen: (s: string) => void }).seen(t.includes('not built yet') ? 'placeholder' : 'ok')
    }).observe(document, { childList: true, subtree: true, characterData: true })
  })
  await page.goto('#/glossaries')
  await expect(page.getByRole('heading', { name: 'Your glossaries' })).toBeVisible()
  expect([...seen]).not.toContain('placeholder')
})

test('every screen has its own page title', async ({ page }) => {
  const expected: Record<string, string> = {
    '#/': 'TermBox',
    '#/browse': 'Browse – TermBox',
    '#/glossaries': 'Your glossaries – TermBox',
    '#/settings': 'Settings – TermBox',
    '#/help': 'Help – TermBox',
    '#/about': 'About TermBox – TermBox',
    '#/import': 'Add from URL – TermBox',
  }
  for (const [hash, title] of Object.entries(expected)) {
    await page.goto(hash)
    await expect(page).toHaveTitle(title)
  }
})

test('changing screen moves focus to the page heading, and the first load does not', async ({ page }) => {
  await page.goto('#/help')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeFocused()
  await expect(page).toHaveTitle('Settings – TermBox')
})

test('an address that matches no screen goes back to search', async ({ page }) => {
  await page.goto('#/nonsense')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('searchbox')).toBeVisible()
})

test('on a phone the first visit shows the search box without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')
  const box = await page.getByRole('searchbox').boundingBox()
  expect(box && box.y + box.height).toBeLessThan(844)
  await page.getByRole('button', { name: 'Start searching' }).click()
  await expect(page.getByRole('button', { name: 'Start searching' })).toHaveCount(0)
})

test('on a computer the header names Browse and Glossaries; on a phone it shows icons only', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('#/help')
  const browse = page.getByRole('button', { name: 'Browse all terms A–Z' })
  await expect(browse).toContainText('Browse')
  await expect(page.getByRole('button', { name: 'Glossaries' })).toContainText('Glossaries')
  await page.setViewportSize({ width: 390, height: 800 })
  expect((await browse.boundingBox())?.width).toBeLessThan(60)
})

test('the Help menu item has its own icon, not the Glossaries one', async ({ page }) => {
  await page.goto('')
  const glossaries = await page.getByRole('button', { name: 'Glossaries' }).locator('svg').innerHTML()
  await page.getByRole('button', { name: 'More' }).click()
  const help = await page.getByRole('menuitem', { name: 'Help' }).locator('svg').innerHTML()
  expect(help).not.toBe(glossaries)
})

test('at tablet width the opened term keeps its buttons on one line', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1000 })
  await page.goto('')
  await page.getByRole('searchbox').fill('llm')
  await page.locator('.tb-result').first().click()
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
  const tops = await page.locator('.tb-split__detail .tb-btn').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBeLessThanOrEqual(1)
})

test('the Help contents links are at least 32px tall', async ({ page }) => {
  await page.goto('#/help')
  const heights = await page.locator('.tb-linkrow a').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(32)
})

test('a long result list says how many there are in all', async ({ page }) => {
  await page.goto('')
  await page.getByRole('searchbox').fill('ai')
  await expect(page.getByText(/^Showing 10 of \d+$/)).toBeVisible()
  await page.getByRole('button', { name: /Show more/i }).click()
  await expect(page.getByText(/^Showing 2\d of \d+$|^Showing \d+ of \d+$/)).toBeVisible()
})

test('the / key hint shows on a computer and not on a phone', async ({ page }) => {
  await page.goto('')
  await expect(page.locator('.tb-search__hint')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 800 })
  await expect(page.locator('.tb-search__hint')).toBeHidden()
})

test('when the browser offers to install the app, the More menu has an Install item', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'More' }).click()
  await expect(page.getByRole('menuitem', { name: 'Install' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt') as Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> }
    e.prompt = async () => {
      ;(window as unknown as { __prompted: boolean }).__prompted = true
    }
    e.userChoice = Promise.resolve({ outcome: 'accepted' })
    window.dispatchEvent(e)
  })
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Install' }).click()
  expect(await page.evaluate(() => (window as unknown as { __prompted?: boolean }).__prompted)).toBe(true)
})
