import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

const SID = 'a11y-src'
const source = { id: SID, name: 'Test Glossary', type: 'file', url: null, termCount: 2, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null }
const terms = [
  { id: `${SID}_0`, term: 'API', fullForm: 'Application Programming Interface', definition: 'A set of rules for software communication', domain: 'Software', sourceReference: null, aliases: ['interface'], sourceId: SID },
  { id: `${SID}_1`, term: 'PCR', fullForm: 'Polymerase Chain Reaction', definition: 'A technique used to amplify DNA segments', domain: 'Biology', sourceReference: 'Textbook', aliases: [], sourceId: SID },
]

async function open(page: Page, dark = false) {
  await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' })
  await page.addInitScript(({ source, terms }) => {
    localStorage.setItem('__termbox_termbox_sources', JSON.stringify([source]))
    localStorage.setItem(`__termbox_termbox_terms_${source.id}`, JSON.stringify(terms))
    localStorage.setItem('__termbox_termbox_prefs', JSON.stringify({ activeSourceId: source.id }))
  }, { source, terms })
  await page.goto('/popup.html?noinit')
}

async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return violations.map(v => `${v.id}: ${v.nodes.map(n => `${n.target.join(' ')} ${v.id === 'color-contrast' ? n.any[0]?.message : ''}`).slice(0, 3).join(' | ')}`)
}

for (const dark of [false, true]) {
  test.describe(dark ? 'dark' : 'light', () => {
    test('search view has no accessibility violations', async ({ page }) => {
      await open(page, dark)
      await page.getByPlaceholder('Search terms…').fill('api')
      await page.locator('li').first().click()
      expect(await violations(page)).toEqual([])
    })

    // the clipboard has to be allowed, or nothing is ever marked as copied
    test('a copied definition stays readable', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await open(page, dark)
      await page.getByPlaceholder('Search terms…').fill('api')
      await page.locator('li').first().click()
      await expect(page.getByText('Copied to clipboard')).toBeVisible()
      expect(await violations(page)).toEqual([])
      await page.getByTitle('Browse all terms A–Z').click()
      await page.getByText('PCR', { exact: true }).click()
      await expect(page.getByText('Copied to clipboard')).toBeVisible()
      expect(await violations(page)).toEqual([])
    })

    test('menu, sources, browse and about have no violations', async ({ page }) => {
      await open(page, dark)
      await page.getByTitle('More', { exact: true }).click()
      expect(await violations(page)).toEqual([])
      await page.keyboard.press('Escape')
      await page.getByTitle('Manage glossaries').click()
      expect(await violations(page)).toEqual([])
      await page.getByRole('button', { name: 'Back', exact: true }).click()
      await page.getByTitle('Browse all terms A–Z').click()
      expect(await violations(page)).toEqual([])
      await page.getByRole('button', { name: 'Back', exact: true }).click()
      await page.getByTitle('More', { exact: true }).click()
      await page.getByTitle('About TermBox').click()
      expect(await violations(page)).toEqual([])
    })

    test('language dialog has no violations', async ({ page }) => {
      await open(page, dark)
      await page.getByTitle('More', { exact: true }).click()
      await page.getByTitle('Language').click()
      await expect(page.getByRole('dialog')).toBeVisible()
      expect(await violations(page)).toEqual([])
    })
  })
}

test.describe('keyboard and screen readers', () => {
  test('a result can be opened from the keyboard', async ({ page }) => {
    await open(page)
    await page.getByPlaceholder('Search terms…').fill('api')
    await page.keyboard.press('Tab')    // the clear button
    await page.keyboard.press('Tab')    // Term / Definition: Term
    await page.keyboard.press('Tab')    // Definition
    await page.keyboard.press('Tab')    // the result
    await expect(page.locator('li').first()).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible()
  })

  test('the number of results is announced', async ({ page }) => {
    await open(page)
    await page.getByPlaceholder('Search terms…').fill('api')
    await expect(page.getByRole('status').filter({ hasText: 'Results: 1' })).toBeVisible()
    await page.getByPlaceholder('Search terms…').fill('zzzz')
    await expect(page.getByRole('status', { name: '' }).filter({ hasText: 'No results' })).toBeVisible()
  })

  test('the current search mode is exposed', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('button', { name: 'Term', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Definition' }).click()
    await expect(page.getByRole('button', { name: 'Definition' })).toHaveAttribute('aria-pressed', 'true')
  })
})
