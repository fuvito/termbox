import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'

const box = (page: Page) => page.getByRole('searchbox', { name: 'Search terms…' })
const results = (page: Page) => page.locator('.tb-result')
const toast = (page: Page) => page.locator('.tb-toast-region')
const detail = (page: Page) => page.locator('.tb-split__detail')

async function home(page: Page) {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
}

async function createMine(page: Page, name = 'Mine') {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill(name)
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(toast(page)).toContainText(`Added “${name}”`)
}

async function fillTerm(page: Page, term: string, definition: string, fullForm = '') {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Term *').fill(term)
  if (fullForm) await dialog.getByLabel('Full form (optional)').fill(fullForm)
  await dialog.getByLabel('Definition *').fill(definition)
}

test('adding terms to a glossary one after another, then finishing', async ({ page }) => {
  await home(page)
  await createMine(page)
  await rowAction(page, 'Mine', 'Add term')
  const dialog = page.getByRole('dialog', { name: 'Add term' })
  await expect(dialog).toContainText('Adding to: Mine')
  await fillTerm(page, 'GPU', 'Graphics processor', 'Graphics Processing Unit')
  await dialog.getByRole('button', { name: 'Add term' }).click()
  await expect(toast(page)).toContainText('Added “GPU” to Mine')
  // the form stays open and is empty, ready for the next one
  await expect(dialog.getByLabel('Term *')).toHaveValue('')
  await fillTerm(page, 'RAM', 'Working memory')
  await dialog.getByRole('button', { name: 'Add term' }).click()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('listitem').filter({ hasText: 'Mine' })).toContainText('2 terms')

  await page.goto('#/')
  await box(page).fill('graphics')
  await page.getByRole('radio', { name: 'Definition' }).check()
  await expect(results(page).first()).toContainText('GPU')
  await page.reload()
  await box(page).fill('gpu')
  await expect(results(page).first()).toContainText('Graphics Processing Unit')
})

test('pressing Enter in the Term field adds the term', async ({ page }) => {
  await home(page)
  await createMine(page)
  await rowAction(page, 'Mine', 'Add term')
  await fillTerm(page, 'CPU', 'The processor')
  await page.getByRole('dialog').getByLabel('Term *').press('Enter')
  await expect(toast(page)).toContainText('Added “CPU” to Mine')
})

test('a term made only of spaces is refused with a message', async ({ page }) => {
  await home(page)
  await createMine(page)
  await rowAction(page, 'Mine', 'Add term')
  await fillTerm(page, '   ', '   ')
  await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
  await expect(page.getByRole('alert')).toContainText('A term and a definition are needed.')
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Mine' })).toContainText('0 terms')
})

test('the Add term button on the search screen adds to the glossary being searched', async ({ page }) => {
  await home(page)
  await createMine(page)
  await page.goto('#/')
  await page.getByRole('button', { name: 'Add term' }).click()
  await expect(page.getByRole('dialog')).toContainText('Adding to: Mine')
  await fillTerm(page, 'SSD', 'Solid state drive')
  await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await box(page).fill('ssd')
  await expect(results(page).first()).toContainText('Solid state drive')
})

test('the Add term button is not offered when searching all glossaries', async ({ page }) => {
  await home(page)
  await page.getByRole('combobox').selectOption('all')
  await expect(page.getByRole('button', { name: 'Add term', exact: true })).toHaveCount(0)
})

test('a search with no results offers to add that term, already filled in', async ({ page }) => {
  await home(page)
  await box(page).fill('zzfoo')
  await page.getByRole('button', { name: 'Add “zzfoo” to AI / ML' }).click()
  await expect(page.getByRole('dialog').getByLabel('Term *')).toHaveValue('zzfoo')
  await page.getByRole('dialog').getByLabel('Definition *').fill('A made-up term')
  await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(results(page).first()).toContainText('zzfoo')
})

test('editing a term changes it, keeps its other details, and keeps it after a reload', async ({ page }) => {
  await home(page)
  await box(page).fill('llm')
  await expect(detail(page)).toContainText('A neural network trained')
  await detail(page).getByRole('button', { name: 'Edit' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit term' })
  await expect(dialog.getByLabel('Term *')).toHaveValue('LLM')
  await expect(dialog.getByLabel('Full form (optional)')).toHaveValue('Large Language Model')
  await dialog.getByLabel('Definition *').fill('My own definition of an LLM.')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(toast(page)).toContainText('Saved “LLM”')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(detail(page)).toContainText('My own definition of an LLM.')
  await expect(detail(page)).toContainText('Also known as: large language model')
  await expect(detail(page).locator('.tb-tag').first()).toHaveText('LLMs')
  await page.reload()
  await box(page).fill('llm')
  await expect(detail(page)).toContainText('My own definition of an LLM.')
})

test('cancelling an edit changes nothing', async ({ page }) => {
  await home(page)
  await box(page).fill('llm')
  await detail(page).getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('dialog').getByLabel('Definition *').fill('Nope')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(detail(page)).toContainText('A neural network trained')
})

test('deleting a term asks first, then removes it everywhere', async ({ page }) => {
  await home(page)
  await box(page).fill('llm')
  const before = await results(page).count()
  await detail(page).getByRole('button', { name: 'Delete' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete this term?' })
  await expect(dialog).toContainText('“LLM” is removed from AI / ML')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  expect(await results(page).count()).toBe(before)
  await detail(page).getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(toast(page)).toContainText('Deleted “LLM”')
  await expect(results(page).filter({ hasText: 'Large Language Model Operations' }).first()).toBeVisible()
  await expect(results(page).first()).not.toContainText('A neural network trained on vast')
  await page.goto('#/glossaries')
  await expect(page.getByRole('listitem').filter({ hasText: 'AI / ML' }).first()).toContainText('409 terms')
})

test('editing works in All glossaries and applies to the term’s own glossary', async ({ page }) => {
  await home(page)
  await page.getByRole('combobox').selectOption('all')
  await box(page).fill('xss')
  const owner = (await detail(page).locator('.tb-tag--source').textContent()) ?? ''
  await detail(page).getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByRole('dialog')).toContainText(`In: ${owner}`)
  await page.getByRole('dialog').getByLabel('Definition *').fill('Changed in all-sources mode')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(detail(page)).toContainText('Changed in all-sources mode')
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('edit and delete from the opened term, and deleting returns to the results', async ({ page }) => {
    await home(page)
    await box(page).fill('llm')
    await results(page).first().click()
    await page.getByRole('button', { name: 'Edit' }).click()
    await page.getByRole('dialog').getByLabel('Definition *').fill('Edited on a phone')
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('.tb-detail__definition', { hasText: 'Edited on a phone' })).toBeVisible()
    await page.getByRole('button', { name: 'Delete' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(box(page)).toHaveValue('llm')
    await expect(results(page).first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`accessibility, ${scheme} mode`, () => {
    test.use({ colorScheme: scheme })
    const clean = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

    test('the opened term with its buttons, and the edit, add and delete dialogs have no violations', async ({ page }) => {
      await home(page)
      await box(page).fill('llm')
      await expect(detail(page).getByRole('button', { name: 'Edit' })).toBeVisible()
      await clean(page)
      await detail(page).getByRole('button', { name: 'Edit' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await clean(page)
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Add term', exact: true }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click() // blocked: required fields
      await clean(page)
      await page.keyboard.press('Escape')
      await detail(page).getByRole('button', { name: 'Delete' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await clean(page)
    })
  })
}

test('"More fields" adds other names, a domain and a source reference; search finds the term by its other name; editing shows them', async ({ page }) => {
  await home(page)
  await createMine(page)
  await rowAction(page, 'Mine', 'Add term')
  const dialog = page.getByRole('dialog', { name: 'Add term' })
  await expect(dialog.getByLabel('Other names (separate with ;)')).toHaveCount(0)
  const more = dialog.getByRole('button', { name: /More fields/ })
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await more.click()
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await fillTerm(page, 'Widget', 'A small device')
  await dialog.getByLabel('Other names (separate with ;)').fill('gadget; gizmo')
  await dialog.getByLabel('Domain (optional)').fill('Hardware')
  await dialog.getByLabel('Source reference (optional)').fill('Manual p. 4')
  await dialog.getByRole('button', { name: 'Add term' }).click()
  await expect(toast(page)).toContainText('Added “Widget” to Mine')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await home(page)
  await page.getByRole('combobox').selectOption({ label: 'Mine' })
  await box(page).fill('gizmo')
  await expect(results(page).first()).toContainText('Widget')
  await results(page).first().click()
  await detail(page).getByRole('button', { name: /Edit/ }).click()
  const edit = page.getByRole('dialog', { name: 'Edit term' })
  await expect(edit.getByLabel('Other names (separate with ;)')).toHaveValue('gadget; gizmo')
  await expect(edit.getByLabel('Domain (optional)')).toHaveValue('Hardware')
  await expect(edit.getByLabel('Source reference (optional)')).toHaveValue('Manual p. 4')
})

test('editing a term without opening More fields keeps its other names', async ({ page }) => {
  await home(page)
  await createMine(page)
  await rowAction(page, 'Mine', 'Add term')
  const dialog = page.getByRole('dialog', { name: 'Add term' })
  await dialog.getByRole('button', { name: /More fields/ }).click()
  await fillTerm(page, 'Widget', 'A small device')
  await dialog.getByLabel('Other names (separate with ;)').fill('gizmo')
  await dialog.getByRole('button', { name: 'Add term' }).click()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await home(page)
  await page.getByRole('combobox').selectOption({ label: 'Mine' })
  await box(page).fill('widget')
  await results(page).first().click()
  await detail(page).getByRole('button', { name: /Edit/ }).click()
  const edit = page.getByRole('dialog', { name: 'Edit term' })
  await edit.getByLabel('Definition *').fill('A tiny device')
  await edit.getByRole('button', { name: 'Save' }).click()
  await box(page).fill('gizmo')
  await expect(results(page).first()).toContainText('A tiny device')
})
