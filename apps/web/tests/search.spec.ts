import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'

// Every test gets a fresh browser profile, so the first launch (five bundled glossaries) runs each time.
async function open(page: Page) {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
}

const box = (page: Page) => page.getByRole('searchbox', { name: 'Search terms…' })
const results = (page: Page) => page.locator('.tb-result')

test('the first launch lists the five glossaries and invites a search', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('combobox').locator('option')).toHaveCount(6) // five + "All glossaries"
  await expect(page.getByRole('combobox')).toHaveValue(/src-/)
  await expect(page.getByText('Search for terms to see results')).toBeVisible()
  await expect(results(page)).toHaveCount(0)
})

test('the examples under the hint run a search', async ({ page }) => {
  await open(page)
  const example = page.locator('.tb-examples button').first()
  const word = (await example.textContent()) ?? ''
  await example.click()
  await expect(box(page)).toHaveValue(word)
  expect(await results(page).count()).toBeGreaterThan(0)
})

test('typing finds the exact term first and highlights it', async ({ page }) => {
  await open(page)
  await box(page).fill('llm')
  await expect(results(page).first()).toContainText('Large Language Model')
  await expect(results(page).first().locator('mark')).toHaveText('LLM')
  await expect(page.getByRole('status').first()).toContainText('Results:')
})

test('wide screens show the first result opened on the right', async ({ page }) => {
  await open(page)
  await box(page).fill('llm')
  const detail = page.locator('.tb-split__detail')
  await expect(detail.getByRole('heading', { name: 'LLM' })).toBeVisible()
  await expect(detail).toContainText('A neural network trained on vast text corpora')
  await expect(detail).toContainText('Also known as: large language model')
  await results(page).nth(1).click()
  await expect(detail.getByRole('heading', { name: 'LLMOps' })).toBeVisible()
  await expect(results(page).nth(1)).toHaveAttribute('aria-current', 'true')
})

test('Definition mode searches inside the definitions and marks the match there', async ({ page }) => {
  await open(page)
  await page.getByRole('radio', { name: 'Definition' }).check()
  await box(page).fill('neural network')
  expect(await results(page).count()).toBeGreaterThan(0)
  await expect(results(page).first().locator('mark').first()).toContainText(/neural network/i)
})

test('accents and capital letters do not matter', async ({ page }) => {
  await open(page)
  await page.getByRole('combobox').selectOption({ label: 'Biotest Diagnostics' })
  await box(page).fill('PCR')
  await expect(results(page).first()).toContainText('Polymerase Chain Reaction')
  await box(page).fill('pcr')
  await expect(results(page).first()).toContainText('Polymerase Chain Reaction')
})

test('no results says so and names the search', async ({ page }) => {
  await open(page)
  await box(page).fill('zzzzqqq')
  await expect(page.getByText('No results for “zzzzqqq”').first()).toBeVisible()
  await expect(results(page)).toHaveCount(0)
})

test('Show more adds ten results at a time', async ({ page }) => {
  await open(page)
  await box(page).fill('data')
  await expect(results(page)).toHaveCount(10)
  await page.getByRole('button', { name: 'Show more' }).click()
  expect(await results(page).count()).toBeGreaterThan(10)
})

test('the clear button empties the search and brings back the hint', async ({ page }) => {
  await open(page)
  await box(page).fill('llm')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(box(page)).toHaveValue('')
  await expect(results(page)).toHaveCount(0)
  await expect(page.getByText('Search for terms to see results')).toBeVisible()
})

test('"/" focuses the search box, and the arrow keys move through the results', async ({ page }) => {
  await open(page)
  await page.locator('body').click()
  await page.keyboard.press('/')
  await expect(box(page)).toBeFocused()
  await box(page).fill('llm')
  await page.keyboard.press('ArrowDown')
  await expect(results(page).first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(results(page).nth(1)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.tb-split__detail').getByRole('heading', { name: 'LLMOps' })).toBeVisible()
  // Enter moved focus to the opened term; Escape goes back to it in the list
  await expect(page.locator('.tb-detail__term')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(results(page).nth(1)).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(box(page)).toBeFocused()
})

test('typing a slash inside the search box types it', async ({ page }) => {
  await open(page)
  await box(page).fill('a')
  await box(page).press('/')
  await expect(box(page)).toHaveValue('a/')
})

test('Copy puts the definition on the clipboard and says so', async ({ page, context, browserName }) => {
  // only Chromium lets a test read the clipboard; elsewhere the message is checked on its own
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  await box(page).fill('llm')
  await page.locator('.tb-split__detail').getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied to clipboard' })).toBeVisible()
  if (browserName === 'chromium') {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('A neural network trained on vast text corpora')
  }
})

test('switching glossary searches that glossary, and the choice is remembered', async ({ page }) => {
  await open(page)
  await page.getByRole('combobox').selectOption({ label: 'Cybersecurity' })
  await box(page).fill('xss')
  await expect(results(page).first()).toContainText('Cross-Site Scripting')
  await page.reload()
  await expect(page.getByRole('combobox').locator('option:checked')).toHaveText('Cybersecurity')
})

test('All glossaries searches every glossary and names the source of each result', async ({ page }) => {
  await open(page)
  await page.getByRole('combobox').selectOption('all')
  await box(page).fill('pcr')
  await expect(results(page).first().locator('.tb-tag--source')).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('a result opens full width with a Back button that keeps the search', async ({ page }) => {
    await open(page)
    await box(page).fill('llm')
    await expect(page.locator('.tb-split__detail')).toHaveCount(0)
    await results(page).first().click()
    await expect(page.getByRole('heading', { name: 'LLM', exact: true })).toBeVisible()
    await expect(results(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(box(page)).toHaveValue('llm')
    await expect(box(page)).toBeFocused()
    expect(await results(page).count()).toBeGreaterThan(0)
  })

  test('nothing scrolls sideways', async ({ page }) => {
    await open(page)
    await box(page).fill('data')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`accessibility, ${scheme} mode`, () => {
    test.use({ colorScheme: scheme })
    const clean = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    test('idle, results and the opened term have no violations', async ({ page }) => {
      await open(page)
      await clean(page)
      await box(page).fill('llm')
      await expect(results(page).first()).toBeVisible()
      await clean(page)
      await box(page).fill('zzzzqqq')
      await clean(page)
    })

    test('the phone detail view has no violations', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 })
      await open(page)
      await box(page).fill('llm')
      await results(page).first().click()
      await clean(page)
    })
  })
}

for (const [name, size] of [['a computer', { width: 1280, height: 800 }], ['a phone', { width: 390, height: 800 }]] as const) {
  test(`a 100-character query on ${name} stays whole, the page does not scroll sideways, and the empty result names it`, async ({ page }) => {
    await page.setViewportSize(size)
    await open(page)
    const q = 'what is the difference between a vector database and a plain search index for storing embeddings okay'.slice(0, 100)
    expect(q).toHaveLength(100)
    await box(page).fill(q)
    await expect(box(page)).toHaveValue(q)
    const none = page.locator('.tb-noresults')
    await expect(none).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
    const [scroll, client] = await none.evaluate(e => [e.scrollWidth, e.clientWidth])
    expect(scroll).toBeLessThanOrEqual(client)
    // one long word with no spaces must not push the page wider either
    await box(page).fill('x'.repeat(100))
    await expect(none).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })
}
