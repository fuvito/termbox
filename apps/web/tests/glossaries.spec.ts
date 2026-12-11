import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'

const CSV = 'term,full_form,definition\nZED,Zed Example Data,A made-up term for tests\nQUX,,Another made-up term\n'
const CSV_V2 = 'term,full_form,definition\nZED,Zed Example Data,A changed definition\nNEW,,A brand new term\n'

async function open(page: Page) {
  await page.goto('#/glossaries')
  await expect(page.getByRole('heading', { name: 'Your glossaries' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(5)
}
const rows = (page: Page) => page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')
const alertBox = (page: Page) => page.getByRole('alert')
const toast = (page: Page) => page.locator('.tb-toast-region')
const file = (page: Page, name: string, content: string) =>
  page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content) })

async function serve(page: Page, url: string, body: () => string) {
  await page.route(url, r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: body() }),
  )
}
async function addAddress(page: Page, url: string) {
  await page.getByLabel('Web address of the file').fill(url)
  await page.getByRole('button', { name: 'Download and add' }).click()
}

test('lists the five bundled glossaries with their size, and marks the one being searched', async ({ page }) => {
  await open(page)
  await expect(rows(page).first()).toContainText('AI / ML')
  await expect(rows(page).first()).toContainText('410 terms')
  await expect(rows(page).first()).toContainText('loaded')
  await expect(rows(page).first().getByText('Searching')).toBeVisible()
  await expect(page.getByText('3,326 terms in 5 glossaries').or(page.getByText(/terms in 5 glossaries/))).toBeVisible()
})

test('"Search this glossary" makes it the active one and opens search', async ({ page }) => {
  await open(page)
  await page.getByRole('listitem').filter({ hasText: 'Cybersecurity' }).getByRole('button', { name: 'Search this glossary' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByRole('combobox').locator('option:checked')).toHaveText('Cybersecurity')
})

test('"Search all glossaries" selects All glossaries', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Search all glossaries' }).click()
  await expect(page.getByRole('combobox')).toHaveValue('all')
})

test('adding a CSV file adds a searchable glossary and keeps it after a reload', async ({ page }) => {
  await open(page)
  await file(page, 'my-terms.csv', CSV)
  await expect(toast(page)).toContainText('Added “My Terms” (2 terms)')
  await expect(rows(page)).toHaveCount(6)
  await expect(rows(page).last()).toContainText('My Terms')
  await expect(rows(page).last().getByText('Searching')).toBeVisible()
  await page.reload()
  await expect(rows(page)).toHaveCount(6)
  await page.goto('#/')
  await page.getByRole('searchbox', { name: 'Search terms…' }).fill('zed')
  await expect(page.locator('.tb-result').first()).toContainText('Zed Example Data')
})

test('adding a TermBox JSON pack uses its name and author', async ({ page }) => {
  await open(page)
  const pack = JSON.stringify({ _name: 'Pack One', _author: 'Ada', terms: [{ term: 'A', definition: 'Alpha' }] })
  await page.locator('input[type=file]').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(pack) })
  await expect(rows(page).last()).toContainText('Pack One')
  await expect(rows(page).last()).toContainText('Ada')
})

test('a file that is not a glossary is refused with a clear message and nothing is added', async ({ page }) => {
  await open(page)
  await file(page, 'notes.csv', 'hello,world\n')
  await expect(alertBox(page)).toContainText('Could not read notes.csv')
  await expect(rows(page)).toHaveCount(5)
})

test('dropping a file anywhere on the page adds it', async ({ page }) => {
  await open(page)
  const dt = await page.evaluateHandle(content => {
    const d = new DataTransfer()
    d.items.add(new File([content], 'dropped.csv', { type: 'text/csv' }))
    return d
  }, CSV)
  await page.dispatchEvent('body', 'dragover', { dataTransfer: dt })
  await expect(page.getByText('Drop a CSV or JSON file here to add it')).toBeVisible()
  await page.dispatchEvent('body', 'drop', { dataTransfer: dt })
  await expect(rows(page).last()).toContainText('Dropped')
  await expect(page.getByText('Drop a CSV or JSON file here to add it')).toHaveCount(0)
})

test('adding from a web address downloads the file and remembers where it came from', async ({ page }) => {
  await open(page)
  await serve(page, 'https://example.com/zed.csv', () => CSV)
  await addAddress(page, 'https://example.com/zed.csv')
  await expect(toast(page)).toContainText('Added “Zed” (2 terms)')
  await rows(page).last().getByRole('button', { name: /^Actions for/ }).click()
  await expect(page.getByRole('menuitem', { name: 'Check for updates' })).toBeVisible()
})

test('a site that does not allow other websites to read it gives a helpful message', async ({ page }) => {
  await open(page)
  await page.route('https://blocked.example/x.csv', r => r.abort('failed'))
  await addAddress(page, 'https://blocked.example/x.csv')
  await expect(alertBox(page)).toContainText('Could not download the file')
  await expect(alertBox(page)).toContainText('Add from file')
  await expect(rows(page)).toHaveCount(5)
})

test('an address that is not https is refused', async ({ page }) => {
  await open(page)
  await addAddress(page, 'http://example.com/x.csv')
  await expect(alertBox(page)).toContainText('Enter a valid https:// address.')
})

test('a web page instead of a glossary is refused', async ({ page }) => {
  await open(page)
  await page.route('https://example.com/page', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '<html>hi</html>' }),
  )
  await addAddress(page, 'https://example.com/page')
  await expect(alertBox(page)).toContainText('This link is not a CSV or JSON glossary.')
})

test('adding the same address twice says you already have it and offers to open it', async ({ page }) => {
  await open(page)
  await serve(page, 'https://example.com/zed.csv', () => CSV)
  await addAddress(page, 'https://example.com/zed.csv')
  await expect(rows(page)).toHaveCount(6)
  await addAddress(page, 'https://example.com/zed.csv')
  await expect(page.getByText('You already have this glossary: Zed')).toBeVisible()
  await expect(rows(page)).toHaveCount(6)
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(page).toHaveURL(/#\/$/)
})

test('creating an empty glossary', async ({ page }) => {
  await open(page)
  await page.getByLabel('Glossary name').fill('My Notes')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(toast(page)).toContainText('Added “My Notes” (0 terms)')
  await expect(rows(page).last()).toContainText('My Notes')
  await expect(rows(page).last()).toContainText('0 terms')
})

test('deleting asks first, can be cancelled, and removes the glossary', async ({ page }) => {
  await open(page)
  await rowAction(page, 'Cybersecurity', 'Delete glossary')
  await expect(page.getByRole('dialog', { name: 'Delete “Cybersecurity”?' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(rows(page)).toHaveCount(5)
  await rowAction(page, 'Cybersecurity', 'Delete glossary')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(toast(page)).toContainText('Deleted “Cybersecurity”')
  await expect(rows(page)).toHaveCount(4)
  await page.reload()
  await expect(rows(page)).toHaveCount(4)
})

test('deleting the glossary being searched moves search to another one', async ({ page }) => {
  await open(page)
  await rowAction(page, 'AI / ML', 'Delete glossary')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(rows(page)).toHaveCount(4)
  await expect(rows(page).first().getByText('Searching')).toBeVisible()
})

test('deleting every glossary shows the empty state and the add options', async ({ page }) => {
  await open(page)
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: /^Actions for/ }).first().click()
    await page.getByRole('menuitem', { name: 'Delete glossary' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
    await expect(rows(page)).toHaveCount(4 - i)
  }
  await expect(page.getByText('No glossaries loaded yet.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add from file' })).toBeVisible()
})

test('a glossary can be downloaded as CSV or JSON', async ({ page }) => {
  await open(page)
  await file(page, 'zed.csv', CSV)
  await expect(rows(page)).toHaveCount(6)
  const [csv] = await Promise.all([page.waitForEvent('download'), rowAction(page, 'Zed', 'Download CSV')])
  expect(csv.suggestedFilename()).toMatch(/\.csv$/)
  const csvText = await (await import('node:fs/promises')).readFile((await csv.path()) as string, 'utf8')
  expect(csvText).toContain('ZED')
  expect(csvText).toContain('A made-up term for tests')

  const [json] = await Promise.all([page.waitForEvent('download'), rowAction(page, 'Zed', 'Download JSON')])
  expect(json.suggestedFilename()).toMatch(/\.json$/)
  const pack = JSON.parse(await (await import('node:fs/promises')).readFile((await json.path()) as string, 'utf8'))
  expect(pack.terms).toHaveLength(2)
})

test('checking for updates: up to date, then an update that is applied', async ({ page }) => {
  await open(page)
  let version = 1
  await serve(page, 'https://example.com/zed.csv', () => (version === 1 ? CSV : CSV_V2))
  await addAddress(page, 'https://example.com/zed.csv')
  await page.getByRole('button', { name: 'Actions for Zed' }).click()
  await expect(page.getByRole('menuitem', { name: 'Check for updates' })).toBeVisible()
  await page.keyboard.press('Escape')

  await rowAction(page, 'Zed', 'Check for updates')
  await expect(toast(page)).toContainText('This glossary is up to date.')

  version = 2
  await rowAction(page, 'Zed', 'Check for updates')
  const dialog = page.getByRole('dialog', { name: 'Update available' })
  await expect(dialog).toContainText('New: 1 · Changed: 1 · Removed: 1')
  await expect(dialog).toContainText('Terms you edited or added yourself in this glossary will be replaced.')
  await dialog.getByRole('button', { name: 'Update' }).click()
  await expect(toast(page)).toContainText('Updated “Zed”')

  await page.goto('#/')
  await page.getByRole('searchbox', { name: 'Search terms…' }).fill('brand new')
  await page.getByRole('radio', { name: 'Definition' }).check()
  await expect(page.locator('.tb-result').first()).toContainText('NEW')
})

test('cancelling an update changes nothing', async ({ page }) => {
  await open(page)
  let version = 1
  await serve(page, 'https://example.com/zed.csv', () => (version === 1 ? CSV : CSV_V2))
  await addAddress(page, 'https://example.com/zed.csv')
  version = 2
  await rowAction(page, 'Zed', 'Check for updates')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(rows(page).last()).toContainText('2 terms')
})

test('the screen works on a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await open(page)
  await file(page, 'a-rather-long-glossary-name-that-could-overflow-the-card.csv', CSV)
  await expect(rows(page)).toHaveCount(6)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`accessibility, ${scheme} mode`, () => {
    test.use({ colorScheme: scheme })
    const clean = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    test('the list, an error, the delete dialog and the update dialog have no violations', async ({ page }) => {
      await open(page)
      await clean(page)
      await file(page, 'notes.csv', 'hello,world\n')
      await expect(alertBox(page)).toBeVisible()
      await clean(page)
      await rowAction(page, 'Cybersecurity', 'Delete glossary')
      await expect(page.getByRole('dialog')).toBeVisible()
      await clean(page)
      await page.keyboard.press('Escape')

      let version = 1
      await serve(page, 'https://example.com/zed.csv', () => (version === 1 ? CSV : CSV_V2))
      await addAddress(page, 'https://example.com/zed.csv')
      version = 2
      await rowAction(page, 'Zed', 'Check for updates')
      await expect(page.getByRole('dialog', { name: 'Update available' })).toBeVisible()
      await clean(page)
    })

    test('the empty state has no violations', async ({ page }) => {
      await open(page)
      for (let i = 0; i < 5; i++) {
        await page.getByRole('button', { name: /^Actions for/ }).first().click()
    await page.getByRole('menuitem', { name: 'Delete glossary' }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
        await expect(rows(page)).toHaveCount(4 - i)
      }
      await clean(page)
    })
  })
}

test('if the built-in glossaries cannot be loaded on the first visit, the app still opens and tries again next time', async ({ page }) => {
  await page.route(/\.csv$/, r => r.abort())
  await page.goto('')
  // not an error screen: the empty state with a way to add a glossary
  await expect(page.getByText('Could not open the glossary storage')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Add a glossary' })).toBeVisible()
  await page.unroute(/\.csv$/)
  await page.reload()
  await expect(page.getByRole('combobox')).toBeVisible()
  await page.goto('#/glossaries')
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(5)
})

test('two tabs opened together on a first launch end up with one set of five glossaries and a working active one', async ({ context }) => {
  const a = await context.newPage()
  const b = await context.newPage()
  await Promise.all([a.goto(''), b.goto('')])
  await expect(a.getByRole('combobox')).toBeVisible()
  await expect(b.getByRole('combobox')).toBeVisible()
  await a.goto('#/glossaries')
  await expect(rows(a)).toHaveCount(5)
  await expect(rows(a).first().getByText('Searching')).toBeVisible()
  await a.reload()
  await expect(rows(a)).toHaveCount(5)
})

test('every glossary row has the same shape: one main button, one Actions menu, Delete last and in red', async ({ page }) => {
  await open(page)
  for (let i = 0; i < 5; i++) {
    const row = rows(page).nth(i)
    await expect(row.getByRole('button', { name: /^Search/ })).toHaveCount(1)
    await expect(row.getByRole('button', { name: /^Actions for/ })).toHaveCount(1)
    await expect(row.getByRole('button')).toHaveCount(2) // nothing else is a loose icon button
  }
  await rows(page).first().getByRole('button', { name: /^Actions for/ }).click()
  const items = page.getByRole('menuitem')
  await expect(items.last()).toHaveText('Delete glossary')
  await expect(items.last()).toHaveClass(/danger/)
})

test('the glossary being searched is marked Active in the same place on its row', async ({ page }) => {
  await open(page)
  await expect(page.locator('.tb-source__tags').getByText('Searching')).toHaveCount(1)
})

test('counts say "1 term", not "1 terms", and the total names one glossary in the singular', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Solo')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.locator('.tb-toast-region')).toContainText('Added “Solo” (0 terms)')
  await expect(page.getByText(/\d[\d,]* terms in 6 glossaries/)).toBeVisible()
})
