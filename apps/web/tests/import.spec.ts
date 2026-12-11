import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'

const CSV = 'term,full_form,definition\nZED,Zed Example Data,A made-up term for tests\nQUX,,Another made-up term\n'
const URL1 = 'https://glossaries.example.com/files/my-terms.csv'
const link = (url: string) => `#/import?url=${encodeURIComponent(url)}`
const toast = (page: Page) => page.locator('.tb-toast-region')

async function serve(page: Page, url: string, hits: { n: number }, body = CSV) {
  await page.route(url, r => {
    hits.n++
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body })
  })
}

test('a link shows the address and asks first: nothing is downloaded until Download and add', async ({ page }) => {
  const hits = { n: 0 }
  await serve(page, URL1, hits)
  await page.goto(link(URL1))
  await expect(page.getByRole('heading', { name: 'Add this glossary?' })).toBeVisible()
  await expect(page.getByTestId('import-address')).toContainText('glossaries.example.com')
  await expect(page.getByTestId('import-address')).toContainText('/files/my-terms.csv')
  await expect(page.getByText('Only add glossaries from sources you trust.')).toBeVisible()
  await page.waitForTimeout(500)
  expect(hits.n).toBe(0)
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(toast(page)).toContainText('Added “My Terms” (2 terms)')
  await expect(page).toHaveURL(/#\/$/)
  await page.getByRole('searchbox').fill('zed')
  await expect(page.locator('.tb-result').first()).toContainText('Zed Example Data')
  expect(hits.n).toBe(1)
})

test('an address with & and other special characters arrives intact', async ({ page }) => {
  const url = 'https://glossaries.example.com/get?id=1&key=a%20b&x=é'
  const seen: string[] = []
  await page.route('https://glossaries.example.com/get**', r => {
    seen.push(r.request().url())
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: CSV })
  })
  await page.goto(link(url))
  await expect(page.getByTestId('import-address')).toContainText('id=1&key=a%20b')
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page).toHaveURL(/#\/$/)
  expect(seen).toHaveLength(1)
  expect(new URL(seen[0] ?? '').searchParams.get('key')).toBe('a b')
  expect(new URL(seen[0] ?? '').searchParams.get('id')).toBe('1')
})

test('a GitHub file page is turned into the file itself and the person sees that address', async ({ page }) => {
  await page.goto(link('https://github.com/someone/repo/blob/main/glossary.csv'))
  await expect(page.getByTestId('import-address')).toContainText('raw.githubusercontent.com')
  await expect(page.getByTestId('import-address')).toContainText('/someone/repo/main/glossary.csv')
})

for (const bad of ['http://insecure.example.com/a.csv', 'ftp://x.example.com/a.csv', 'javascript:alert(1)', 'not a link', 'https://user:pw@example.com/a.csv']) {
  test(`a bad address is refused with a message and offers no download: ${bad}`, async ({ page }) => {
    await page.goto(link(bad))
    await expect(page.getByRole('alert')).toContainText('Enter a valid https:// address.')
    await expect(page.getByRole('button', { name: 'Download and add' })).toHaveCount(0)
    await expect(page.getByLabel('Web address of the file')).toBeVisible()
  })
}

test('a glossary you already have is offered for opening instead of adding twice', async ({ page }) => {
  const hits = { n: 0 }
  await serve(page, URL1, hits)
  await page.goto(link(URL1))
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await page.goto('#/glossaries')
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(6)
  await page.goto(link(URL1))
  await expect(page.getByText('You already have this glossary: My Terms')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download and add' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open' }).click()
  await expect(page).toHaveURL(/#\/$/)
  expect(hits.n).toBe(1)
})

test('a site that blocks the download gives the message that points to Add from file; Cancel goes to Glossaries', async ({ page }) => {
  await page.route('https://blocked.example.com/**', r => r.abort())
  await page.goto(link('https://blocked.example.com/a.csv'))
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page.getByRole('alert')).toContainText('Add from file')
  await expect(page.getByRole('button', { name: 'Download and add' })).toBeEnabled()
  await page.getByRole('link', { name: 'Cancel' }).click()
  await expect(page).toHaveURL(/#\/glossaries$/)
})

test('a link to a web page, not a glossary, is refused', async ({ page }) => {
  await page.route('https://page.example.com/**', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/html' }, body: '<html><body>Hello</body></html>' }),
  )
  await page.goto(link('https://page.example.com/a'))
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page.getByRole('alert')).toContainText('not a CSV or JSON glossary')
})

test('opening the link in a fresh browser works on first launch, after the built-in glossaries are in', async ({ page }) => {
  const hits = { n: 0 }
  await serve(page, URL1, hits)
  await page.goto(link(URL1))
  await expect(page.getByRole('button', { name: 'Download and add' })).toBeEnabled()
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page).toHaveURL(/#\/$/)
  await page.goto('#/glossaries')
  await expect(page.getByText('3,328 terms in 6 glossaries')).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } })
  test('a very long address wraps and nothing scrolls sideways', async ({ page }) => {
    await page.goto(link(`https://glossaries.example.com/${'very-long-folder-name/'.repeat(8)}file.csv?token=${'x'.repeat(80)}`))
    await expect(page.getByTestId('import-address')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto(link(URL1))
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.goto('#/import?url=nope')
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

test('opening the import page without an address shows a field to type it in', async ({ page }) => {
  await page.goto('#/import')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByLabel('Web address of the file').fill('https://example.com/terms.csv')
  await page.getByRole('button', { name: 'Review address' }).click()
  await expect(page.getByTestId('import-address')).toContainText('example.com')
})

test('a file separated by semicolons (as Excel saves it in many countries) is read', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.locator('input[type=file]:not([data-testid])').first().setInputFiles({
    name: 'excel.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('term;full_form;definition;aliases\nZED;Zed Example Data;"A made-up term, with a comma";"zeta; zedd"\n'),
  })
  await expect(toast(page)).toContainText('Added “Excel” (1 terms)')
  await page.goto('')
  await page.getByRole('searchbox').fill('zedd')
  await expect(page.locator('.tb-result').first()).toContainText('A made-up term, with a comma')
})
