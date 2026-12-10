import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'

const welcome = (page: Page) => page.getByRole('region', { name: 'Welcome to TermBox' })

test('a first visit shows the three-step welcome; Start searching hides it for good', async ({ page }) => {
  await page.goto('')
  await expect(welcome(page)).toBeVisible()
  await expect(welcome(page).getByRole('listitem')).toHaveCount(3)
  await expect(welcome(page)).toContainText('Search')
  await expect(welcome(page)).toContainText('Add your own')
  await expect(welcome(page)).toContainText('Back up')
  await welcome(page).getByRole('button', { name: 'Start searching' }).click()
  await expect(welcome(page)).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => new Promise<string>(r => { const o = indexedDB.open('termbox-web', 1); o.onsuccess = () => { const g = o.result.transaction('kv').objectStore('kv').get('termbox_prefs'); g.onsuccess = () => r(JSON.stringify(g.result)) } }))).toContain('"welcomeSeen":true')
  await page.reload()
  await expect(page.getByRole('combobox')).toBeVisible()
  await expect(welcome(page)).toHaveCount(0)
})

test('the welcome does not block the page: searching works with it open', async ({ page }) => {
  await page.goto('')
  await expect(welcome(page)).toBeVisible()
  await page.getByRole('searchbox').fill('llm')
  await expect(page.locator('.tb-result').first()).toBeVisible()
})

test('Open Help in the welcome dismisses it and opens Help', async ({ page }) => {
  await page.goto('')
  await welcome(page).getByRole('button', { name: 'Open Help' }).click()
  await expect(page).toHaveURL(/#\/help$/)
  await expect(page.getByRole('heading', { name: 'Help', level: 1 })).toBeVisible()
  await page.goto('#/')
  await expect(page.getByRole('combobox')).toBeVisible()
  await expect(welcome(page)).toHaveCount(0)
})

test('Help can bring the welcome back', async ({ page }) => {
  await page.goto('')
  await welcome(page).getByRole('button', { name: 'Start searching' }).click()
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Help' }).click()
  await page.getByRole('button', { name: 'Show the welcome again' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(welcome(page)).toBeVisible()
})

test('Help covers the main topics and the CSV columns', async ({ page }) => {
  await page.goto('#/help')
  for (const h of ['Searching', 'Browsing A–Z', 'Adding glossaries and terms', 'CSV file format', 'PIN protection', 'Your data and backups', 'Languages and display', 'Keyboard']) {
    await expect(page.getByRole('heading', { name: h, level: 2 })).toBeVisible()
  }
  await expect(page.getByRole('cell', { name: 'full_form' })).toBeVisible()
  await expect(page.getByText('nobody can recover the data')).toBeVisible()
  await page.getByRole('link', { name: 'Keyboard' }).click()
  await expect(page.getByRole('heading', { name: 'Keyboard', level: 2 })).toBeInViewport()
})

test('About shows the version, licence, links and the credits of the glossaries in use', async ({ page }) => {
  await page.goto('#/about')
  await expect(page.getByRole('heading', { name: 'TermBox', level: 1 })).toBeVisible()
  await expect(page.getByText(/^Version \d+\.\d+\.\d+/)).toBeVisible()
  await expect(page.getByText('MIT')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', /PRIVACY\.md$/)
  await expect(page.getByRole('link', { name: 'fuatyazar.com/termbox' })).toHaveAttribute('href', 'https://fuatyazar.com/termbox')
  // every outside link opens in a new tab without handing over the page
  for (const l of await page.getByRole('main').getByRole('link').all()) {
    await expect(l).toHaveAttribute('rel', /noopener/)
    await expect(l).toHaveAttribute('target', '_blank')
  }
})

test('a glossary with an author is credited on About', async ({ page }) => {
  await page.goto('#/glossaries')
  const csv = '# author: Jane Doe\n# url: https://example.com/jane\nterm,definition\nZED,A made-up term\n'
  await page.locator('input[type=file]').setInputFiles({ name: 'jane.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await expect(page.locator('.tb-toast-region')).toContainText('Added')
  await page.goto('#/about')
  await expect(page.getByText('Jane Doe')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Visit source' })).toHaveAttribute('href', 'https://example.com/jane')
})

test('the More menu has Help and About', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'About TermBox' }).click()
  await expect(page).toHaveURL(/#\/about$/)
})

test('the add-a-glossary card says which CSV columns are needed, and PIN setup explains itself', async ({ page }) => {
  await page.goto('#/glossaries')
  await expect(page.getByText('term and definition are needed')).toBeVisible()
  await rowAction(page, 'Cybersecurity', 'Add PIN protection')
  await expect(page.getByRole('dialog')).toContainText('not a password manager')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } })
  test('welcome, help and about do not scroll sideways', async ({ page }) => {
    for (const hash of ['#/', '#/help', '#/about']) {
      await page.goto(hash)
      await page.waitForTimeout(400)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), hash).toBeLessThanOrEqual(360)
    }
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    for (const hash of ['#/', '#/help', '#/about']) {
      await page.goto(hash)
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
      await page.waitForTimeout(400)
      expect((await new AxeBuilder({ page }).analyze()).violations, hash).toEqual([])
    }
  })
}
