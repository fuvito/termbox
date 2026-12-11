import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'

const html = (page: Page) => page.locator('html')
// Choices are saved a moment after the click; wait for that before reloading the page.
const saved = (page: Page, key: string, has: string) =>
  expect
    .poll(() =>
      page.evaluate(
        ([k]) =>
          new Promise<string>(resolve => {
            const open = indexedDB.open('termbox-web', 1)
            open.onsuccess = () => {
              const get = open.result.transaction('kv').objectStore('kv').get(k as string)
              get.onsuccess = () => resolve(JSON.stringify(get.result ?? null))
            }
          }),
        [key],
      ),
    )
    .toContain(has)

const toast = (page: Page) => page.locator('.tb-toast-region')

const pack = (name: string, extra: Record<string, string> = {}) =>
  JSON.stringify({ _name: name, 'settings.title': 'Ajustes-X', 'header.language': 'Idioma-X', ...extra })

async function installPack(page: Page, json: string, code: string, name = 'pack.json') {
  await page.getByRole('button', { name: 'Install from file…' }).click()
  await page.locator('input[type=file]:not([data-testid])').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(json) })
  await page.getByRole('dialog').getByLabel('Language code').fill(code)
  await page.getByRole('dialog').getByRole('button', { name: 'Install' }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('#/settings')
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
})

test('appearance: light, dark, and back to following the system; kept after a reload', async ({ page }) => {
  await page.getByRole('radio', { name: 'Dark' }).check()
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await saved(page, 'termbox_prefs', '"theme":"dark"')
  await page.reload()
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await page.getByRole('radio', { name: 'Light' }).check()
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await page.getByRole('radio', { name: 'System' }).check()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
})

test('the menu entry for dark mode follows the choice made here', async ({ page }) => {
  await page.getByRole('radio', { name: 'Dark' }).check()
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Light mode' }).click()
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()
})

test('text size scales the whole page and is kept', async ({ page }) => {
  const size = () => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
  expect(await size()).toBe('16px')
  await page.getByRole('radio', { name: 'Largest' }).check()
  await expect.poll(async () => Math.round(Number.parseFloat(await size()) * 10) / 10).toBe(20.8) // WebKit reports 20.799999px
  await page.getByRole('radio', { name: 'Small' }).check()
  await expect.poll(size).toBe('14.4px')
  await saved(page, 'termbox_prefs', '"textSize":"small"')
  await page.reload()
  await expect.poll(size).toBe('14.4px')
  await page.getByRole('radio', { name: 'Normal' }).check()
  await expect.poll(size).toBe('16px')
})

test('copy when opening a result: on by default, can be turned off, and is kept', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const open = async () => {
    await page.goto('')
    await page.getByRole('searchbox', { name: 'Search terms…' }).fill('api')
    await page.locator('.tb-result').first().click()
  }
  await expect(page.getByRole('radio', { name: 'On' })).toBeChecked()
  await open()
  await expect(toast(page)).toContainText(/Copied|copy/i)
  if (browserName === 'chromium') expect((await page.evaluate(() => navigator.clipboard.readText())).length).toBeGreaterThan(10)

  await page.goto('#/settings')
  await page.getByRole('radio', { name: 'Off' }).check()
  await saved(page, 'termbox_prefs', '"copyOnOpen":false')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Off' })).toBeChecked()
  await open()
  await expect(page.locator('.tb-detail__term, .tb-detail').first()).toBeVisible()
  await expect(toast(page)).not.toContainText(/Copied|copy/i)
})

test('the largest text size still fits a phone and a 200% zoom width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.getByRole('radio', { name: 'Largest' }).check()
  for (const hash of ['#/', '#/browse', '#/glossaries', '#/settings']) {
    await page.goto(hash)
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), hash).toBeLessThanOrEqual(320)
  }
})

test('a built-in language changes the words on every screen and is kept', async ({ page }) => {
  await page.getByLabel('Language', { exact: true }).selectOption('de')
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Settings')
  await expect(html(page)).toHaveAttribute('lang', 'de')
  await saved(page, 'termbox_prefs', '"locale":"de"')
  await page.reload()
  await expect(html(page)).toHaveAttribute('lang', 'de')
  await page.goto('#/')
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', /Begriffe/i)
})

test('installing a language pack from a file adds it and switches to it', async ({ page }) => {
  await installPack(page, pack('Spanish X'), 'esx')
  await expect(toast(page)).toContainText('ESX')
  await expect(page.getByRole('heading', { name: 'Ajustes-X', level: 1 })).toBeVisible()
  await expect(page.locator('.tb-packs')).toContainText('Spanish X')
  await saved(page, 'termbox_langpacks', 'Ajustes-X')
  await saved(page, 'termbox_prefs', '"locale":"ESX"')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ajustes-X', level: 1 })).toBeVisible()
  // text the pack does not translate stays in English
  await page.goto('#/browse')
  await expect(page.getByRole('heading', { name: 'Browse', level: 1 })).toBeVisible()
})

test('a pack that is not valid is refused with a message and nothing is installed', async ({ page }) => {
  await page.getByRole('button', { name: 'Install from file…' }).click()
  await page.locator('input[type=file]:not([data-testid])').setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toContainText('not valid JSON')
  await page.locator('input[type=file]:not([data-testid])').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{"terms": []}') })
  await expect(page.getByRole('alert')).toContainText('not a language pack')
  await expect(page.getByText('No language packs installed.')).toBeVisible()
})

test('installing a pack with a code already used asks before replacing', async ({ page }) => {
  await installPack(page, pack('One'), 'abc')
  await expect(toast(page)).toContainText('ABC')
  await installPack(page, pack('Two', { 'settings.title': 'Ajustes-Y' }), 'abc')
  await expect(page.getByRole('dialog', { name: 'Replace ABC?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Back' }).click()
  // back to choosing the code; nothing was replaced
  await expect(page.getByRole('dialog').getByLabel('Language code')).toHaveValue('abc')
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('heading', { name: 'Ajustes-X', level: 1 })).toBeVisible()
  await installPack(page, pack('Two', { 'settings.title': 'Ajustes-Y' }), 'abc')
  await page.getByRole('dialog').getByRole('button', { name: 'Replace' }).click()
  await expect(page.getByRole('heading', { name: 'Ajustes-Y', level: 1 })).toBeVisible()
})

test('removing the pack in use goes back to English', async ({ page }) => {
  await installPack(page, pack('Spanish X'), 'esx')
  await expect(page.getByRole('heading', { name: 'Ajustes-X', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: /^Remove$/ }).first().click()
  await expect(page.getByRole('dialog')).toContainText('ESX')
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  await expect(page.getByText('No language packs installed.')).toBeVisible()
  await saved(page, 'termbox_prefs', '"locale":"en"')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
})

test('Settings is reachable from the More menu', async ({ page }) => {
  await page.goto('#/')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('menuitem', { name: 'Settings' }).click()
  await expect(page).toHaveURL(/#\/settings$/)
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await installPack(page, pack('Spanish X'), 'esx')
    await page.getByLabel('Idioma-X', { exact: true }).selectOption('en')
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.getByRole('button', { name: 'Install from file…' }).click()
    await page.locator('input[type=file]:not([data-testid])').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(pack('Z')) })
    await expect(page.getByRole('dialog')).toBeVisible()
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}
