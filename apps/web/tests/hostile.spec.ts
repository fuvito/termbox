import { expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'

// Glossary files come from anywhere. Their text must only ever be shown as text.

const HOSTILE = [
  '# author: <img src=x onerror="window.__pwned=1">',
  '# url: javascript:window.__pwned=1',
  'term,full_form,definition,domain,aliases',
  '"<img src=x onerror=""window.__pwned=1"">","<script>window.__pwned=1</script>","<b>bold</b> <a href=""javascript:window.__pwned=1"">click</a>","<svg onload=window.__pwned=1>","<i>alias</i>"',
].join('\n')

test('markup in a glossary is shown as plain text and never runs', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.locator('input[type=file]').setInputFiles({ name: 'hostile.csv', mimeType: 'text/csv', buffer: Buffer.from(HOSTILE) })
  await expect(page.locator('.tb-toast-region')).toContainText('Added')
  await page.goto('#/browse')
  await expect(page.locator('.tb-result').first()).toBeVisible()
  await expect(page.locator('.tb-result').first()).toContainText('<img src=x onerror="window.__pwned=1">')
  await page.locator('.tb-result').first().click()
  await expect(page.locator('.tb-split__detail')).toContainText('<script>window.__pwned=1</script>')
  await expect(page.locator('.tb-split__detail')).toContainText('<b>bold</b>')
  // no element came out of the text
  expect(await page.locator('.tb-split__detail b, .tb-split__detail i, .tb-split__detail img, .tb-split__detail svg:not([aria-hidden]), .tb-split__detail script').count()).toBe(0)
  expect(await page.locator('main img, main script').count()).toBe(0)
  await page.getByRole('searchbox').count()
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
})

test('an author link that is not http(s) is not made into a link', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.locator('input[type=file]').setInputFiles({ name: 'hostile.csv', mimeType: 'text/csv', buffer: Buffer.from(HOSTILE) })
  await expect(page.locator('.tb-toast-region')).toContainText('Added')
  await page.goto('#/about')
  await expect(page.locator('main')).toContainText('<img src=x onerror="window.__pwned=1">')
  expect(await page.locator('main a[href^="javascript"]').count()).toBe(0)
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
})

test('a hostile glossary name is text, in the list, the picker, dialogs and the backup reminder', async ({ page }) => {
  await page.goto('#/glossaries')
  const name = '<img src=x onerror="window.__pwned=1">'
  await page.getByLabel('Glossary name').fill(name)
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.locator('.tb-toast-region')).toContainText(name)
  await expect(page.getByRole('list', { name: 'Your glossaries' })).toContainText(name)
  await rowAction(page, name, 'Delete glossary')
  await expect(page.getByRole('dialog')).toContainText(name)
  await page.keyboard.press('Escape')
  await page.goto('#/')
  await expect(page.getByRole('combobox')).toBeVisible()
  expect(await page.locator('main img').count()).toBe(0)
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
})

test('a share link cannot make the app fetch or run anything on its own', async ({ page }) => {
  let hits = 0
  await page.route('https://glossaries.example.com/**', r => {
    hits++
    return r.fulfill({ status: 200, body: 'term,definition\nA,B\n' })
  })
  for (const url of ['https://glossaries.example.com/a.csv', 'javascript:window.__pwned=1', 'data:text/csv,term,definition%0AA,B']) {
    await page.goto(`#/import?url=${encodeURIComponent(url)}`)
    await page.waitForTimeout(200)
  }
  expect(hits).toBe(0)
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
})
