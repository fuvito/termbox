import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'

const toast = (page: Page) => page.locator('.tb-toast-region')
const cell = (page: Page, column: string, n: number) => page.getByRole('dialog').getByLabel(`${column}, row ${n}`, { exact: true })

async function openTable(page: Page) {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Mine')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(toast(page)).toContainText('Added “Mine”')
  await page.goto('')
  await page.getByRole('combobox').selectOption({ label: 'Mine' })
  await page.getByRole('button', { name: 'Add many' }).click()
  await expect(page.getByRole('dialog', { name: 'Add many terms' })).toBeVisible()
}

const paste = (page: Page, target: ReturnType<typeof cell>, text: string) =>
  target.evaluate((el, data) => {
    const dt = new DataTransfer()
    dt.setData('text/plain', data)
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
  }, text)

test('typing rows: Enter moves down, Tab from the last cell adds a row, and one save adds them all', async ({ page }) => {
  await openTable(page)
  await cell(page, 'Term *', 1).fill('GPU')
  await cell(page, 'Definition *', 1).fill('Graphics processor')
  await cell(page, 'Term *', 1).press('Enter')
  await expect(cell(page, 'Term *', 2)).toBeFocused()
  await cell(page, 'Term *', 2).fill('RAM')
  await cell(page, 'Definition *', 2).fill('Working memory')
  await cell(page, 'Other names (separate with ;)', 5).focus()
  await cell(page, 'Other names (separate with ;)', 5).press('Tab')
  await expect(cell(page, 'Term *', 6)).toBeFocused() // a new row
  await page.getByRole('button', { name: 'Add terms (2)' }).click()
  await expect(toast(page)).toContainText('Terms added to Mine: 2')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('searchbox', { name: 'Search terms…' }).fill('ram')
  await expect(page.locator('.tb-result').first()).toContainText('Working memory')
})

test('pasting rows from a spreadsheet fills the table; a row without a definition blocks saving until fixed; repeats are only noted', async ({ page }) => {
  await openTable(page)
  await paste(page, cell(page, 'Term *', 1), 'Term\tFull form\tDefinition\tOther names\nCPU\tCentral Processing Unit\tThe processor\tchip; processor\nSSD\t\t\nCPU\t\tAgain\n')
  await expect(page.getByRole('dialog')).toContainText('Rows pasted: 3')
  await expect(cell(page, 'Term *', 1)).toHaveValue('CPU')
  await expect(cell(page, 'Other names (separate with ;)', 1)).toHaveValue('chip; processor')
  await expect(cell(page, 'Term *', 3)).toHaveValue('CPU')
  await expect(page.getByRole('dialog')).toContainText('Row 3: "CPU" is also in an earlier row')

  await page.getByRole('button', { name: /Add terms \(\d+\)/ }).click()
  await expect(page.getByRole('alert')).toContainText('Row 2: a definition is needed')
  await expect(cell(page, 'Definition *', 2)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('dialog')).toBeVisible()

  await cell(page, 'Definition *', 2).fill('Fast storage')
  await page.getByRole('button', { name: 'Add terms (3)' }).click()
  await expect(toast(page)).toContainText('Terms added to Mine: 3')
  await page.getByRole('searchbox', { name: 'Search terms…' }).fill('chip')
  await expect(page.locator('.tb-result').first()).toContainText('CPU') // found by its other name
})

test('a term already in the glossary is pointed out, empty rows are ignored, and removing a row works', async ({ page }) => {
  await openTable(page)
  await cell(page, 'Term *', 1).fill('AAA')
  await cell(page, 'Definition *', 1).fill('first')
  await page.getByRole('button', { name: 'Add terms (1)' }).click()
  await expect(toast(page)).toContainText('Terms added to Mine: 1')
  await page.getByRole('button', { name: 'Add many' }).click()
  await cell(page, 'Term *', 1).fill('aaa')
  await cell(page, 'Definition *', 1).fill('second')
  await expect(page.getByRole('dialog')).toContainText('Row 1: "aaa" is already in this glossary')
  await page.getByRole('button', { name: 'Remove row 1' }).click()
  await expect(cell(page, 'Term *', 1)).toHaveValue('')
  await page.getByRole('button', { name: /Add terms \(\d+\)/ }).click()
  await expect(page.getByRole('alert')).toContainText('Enter at least one term')
})

for (const scheme of ['light', 'dark'] as const) {
  test(`the table entry dialog has no accessibility violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await openTable(page)
    await paste(page, cell(page, 'Term *', 1), 'A\t\t\n')
    await page.getByRole('button', { name: /Add terms \(\d+\)/ }).click()
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations).toEqual([])
  })
}
