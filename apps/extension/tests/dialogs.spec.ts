import { expect, type Page, test } from '@playwright/test'

// Dialogs take focus, keep it, close on Escape and give it back; changing screen moves focus.

const ID = 'dlg-src'
const source = { id: ID, name: 'Test Glossary', type: 'file', url: null, termCount: 1, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null }
const term = { id: `${ID}_0`, term: 'API', fullForm: null, definition: 'Rules for software', domain: null, sourceReference: null, aliases: [], sourceId: ID }

async function open(page: Page) {
  await page.addInitScript(({ source, term }) => {
    localStorage.setItem('__termbox_termbox_sources', JSON.stringify([source]))
    localStorage.setItem(`__termbox_termbox_terms_${source.id}`, JSON.stringify([term]))
    localStorage.setItem('__termbox_termbox_prefs', JSON.stringify({ activeSourceId: source.id }))
  }, { source, term })
  await page.goto('/popup.html?noinit')
  await expect(page.getByPlaceholder('Search terms…')).toBeFocused()
}

const insideDialog = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))

test.describe('the Language dialog', () => {
  test('takes focus, keeps it while tabbing, closes on Escape and gives focus back', async ({ page }) => {
    await open(page)
    await page.getByTitle('More', { exact: true }).click()
    await page.getByTitle('Language').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    expect(await insideDialog(page)).toBe(true)
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Tab')
      expect(await insideDialog(page)).toBe(true)
    }
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press('Shift+Tab')
      expect(await insideDialog(page)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByTitle('More', { exact: true })).toBeFocused()
  })
})

test.describe('the PIN dialog', () => {
  test('takes focus in its field, keeps it, closes on Escape and gives focus back to the lock button', async ({ page }) => {
    await open(page)
    await page.getByTitle(/Manage glossaries/).click()
    const lock = page.getByTitle('Add PIN protection')
    await lock.click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.getByPlaceholder(/PIN/).first()).toBeFocused()
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await insideDialog(page)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(lock).toBeFocused()
  })
})

test('changing screen moves focus to the screen title, and going back focuses the search box', async ({ page }) => {
  await open(page)
  const title = (name: string) => page.getByRole('heading', { level: 1, name })
  await page.getByTitle(/Manage glossaries/).click()
  await expect(title('Glossaries')).toBeFocused()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByPlaceholder('Search terms…')).toBeFocused()
  await page.getByTitle(/Browse/).first().click()
  await expect(title('Browse')).toBeFocused()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByTitle('More', { exact: true }).click()
  await page.getByTitle('About TermBox').click()
  await expect(title('About')).toBeFocused()
})

const ring = (el: import('@playwright/test').Locator) =>
  el.evaluate(e => {
    const s = getComputedStyle(e)
    return s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) >= 2
  })

test('every text field shows a visible ring when it has keyboard focus', async ({ page }) => {
  await open(page)
  await page.getByTitle(/Manage glossaries/).click()
  await page.getByRole('button', { name: 'Actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
  for (const field of [page.getByPlaceholder(/Term/).first(), page.getByPlaceholder(/Definition/).first()]) {
    await field.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    expect(await ring(field)).toBe(true)
  }
})

test('the new-glossary name field shows a visible ring when it has keyboard focus', async ({ page }) => {
  await open(page)
  await page.getByTitle(/Manage glossaries/).click()
  await page.getByRole('button', { name: /New glossary/ }).click()
  const name = page.getByPlaceholder(/name/i).first()
  await name.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  expect(await ring(name)).toBe(true)
})

test('the edge of a text field has at least 3:1 contrast, in light and dark', async ({ page }) => {
  const lum = (rgb: string) => {
    const [r, g, b] = (rgb.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
  }
  const ratio = (a: string, b: string) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
    return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
  }
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await open(page)
    const box = page.getByPlaceholder('Search terms…').locator('xpath=..')
    const [edge, page_] = await box.evaluate(e => [getComputedStyle(e).borderTopColor, getComputedStyle(document.body).backgroundColor || getComputedStyle(e).backgroundColor])
    const inner = await box.evaluate(e => getComputedStyle(e).backgroundColor)
    expect(ratio(edge as string, inner)).toBeGreaterThanOrEqual(3)
    void page_
  }
})
