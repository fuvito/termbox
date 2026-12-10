import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'
import { readFileSync } from 'node:fs'

const toast = (page: Page) => page.locator('.tb-toast-region')

async function makeBackup(page: Page): Promise<{ text: string; name: string }> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back up library' }).click()])
  return { text: readFileSync((await download.path()) ?? '', 'utf8'), name: download.suggestedFilename() }
}

const restoreFile = (page: Page, name: string, text: string) =>
  page.getByTestId('backup-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) })

test.beforeEach(async ({ page }) => {
  await page.goto('#/settings')
  await expect(page.getByRole('heading', { name: 'Backup', level: 2 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Back up library' })).toBeEnabled() // the glossaries have loaded
})

test('before any backup it says so; a backup downloads a file and the date is remembered', async ({ page }) => {
  await expect(page.getByTestId('last-backup')).toHaveText('You have not made a backup yet.')
  const { text, name } = await makeBackup(page)
  expect(name).toMatch(/^termbox-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const data = JSON.parse(text)
  expect(data.format).toBe('termbox-backup')
  expect(data.sources).toHaveLength(5)
  expect(Object.values(data.terms as Record<string, unknown[]>).reduce((n, l) => n + l.length, 0)).toBe(3326)
  await expect(toast(page)).toContainText('Backup saved')
  await expect(page.getByTestId('last-backup')).toContainText('Last backup:')
  await page.reload()
  await expect(page.getByTestId('last-backup')).toContainText('Last backup:')
})

test('restoring into a library that lost a glossary brings it back and leaves the rest alone', async ({ page }) => {
  const { text } = await makeBackup(page)
  await page.goto('#/glossaries')
  await rowAction(page, 'Cybersecurity', 'Delete glossary')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Cybersecurity' })).toHaveCount(0)
  await page.goto('#/settings')
  await restoreFile(page, 'termbox-backup.json', text)
  await expect(toast(page)).toContainText('Added: 1 · Already here: 4')
  await page.goto('#/glossaries')
  await expect(page.getByRole('listitem').filter({ hasText: 'Cybersecurity' })).toContainText('674 terms')
  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: 'Cybersecurity' })).toContainText('674 terms')
})

test('restoring a file whose glossaries are all here adds nothing', async ({ page }) => {
  const { text } = await makeBackup(page)
  await restoreFile(page, 'b.json', text)
  await expect(toast(page)).toContainText('Added: 0 · Already here: 5')
})

test('a backup of a glossary made here, then restored after deleting it, has the edits', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Mine')
  await page.getByRole('button', { name: 'Create' }).click()
  await rowAction(page, 'Mine', 'Add term')
  await page.getByRole('dialog').getByLabel('Term *').fill('GPU')
  await page.getByRole('dialog').getByLabel('Definition *').fill('Graphics processor')
  await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.goto('#/settings')
  const { text } = await makeBackup(page)
  await page.goto('#/glossaries')
  await rowAction(page, 'Mine', 'Delete glossary')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(toast(page)).toContainText('Deleted “Mine”') // the deletion must be finished before restoring
  await page.goto('#/settings')
  await restoreFile(page, 'b.json', text)
  await expect(toast(page)).toContainText('Added: 1')
  await page.goto('#/browse')
  await page.getByRole('combobox').selectOption({ label: 'Mine' })
  await expect(page.getByText('1 terms', { exact: true })).toBeVisible()
  await expect(page.locator('.tb-result')).toContainText('Graphics processor')
})

test('a file that is not a backup is refused with a message and nothing changes', async ({ page }) => {
  await restoreFile(page, 'x.json', '{"terms": []}')
  await expect(page.getByRole('alert')).toContainText('This is not a TermBox backup.')
  await restoreFile(page, 'y.json', 'not json at all')
  await expect(page.getByRole('alert')).toContainText('This is not a TermBox backup.')
  await page.goto('#/glossaries')
  await expect(page.getByText('3,326 terms in 5 glossaries')).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
    await page.waitForTimeout(400) // let the colours finish fading
    await restoreFile(page, 'x.json', 'nope')
    await expect(page.getByRole('alert')).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}
