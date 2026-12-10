import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type BrowserContext, chromium, expect, type Page, test } from '@playwright/test'

// The popup loaded as a real unpacked extension: real chrome.storage.local (with its quota),
// real chrome.runtime.lastError and the real chrome-extension:// address. The mock-based suite cannot cover these.

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist')
let context: BrowserContext
let popupUrl: string

test.beforeAll(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium', // new headless mode: the old headless shell cannot load extensions
    headless: true,
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
  })
  let [worker] = context.serviceWorkers()
  if (!worker) worker = await context.waitForEvent('serviceworker')
  popupUrl = `chrome-extension://${new URL(worker.url()).host}/popup.html`
  // first install seeds the built-in glossaries in the background; wait for it so every test starts the same
  await expect.poll(() => worker.evaluate(() => new Promise<boolean>(r => chrome.storage.local.get('termbox_sources', v => r(Array.isArray(v.termbox_sources) && v.termbox_sources.length > 0)))), { timeout: 15_000 }).toBe(true)
})
test.afterAll(async () => { await context.close() })

async function popup(): Promise<Page> {
  const page = await context.newPage()
  await page.setViewportSize({ width: 420, height: 540 })
  await page.goto(popupUrl)
  return page
}

test('the real popup opens from its chrome-extension address and the search box has focus', async () => {
  const page = await popup()
  expect(page.url()).toMatch(/^chrome-extension:\/\/[a-z]{32}\/popup\.html$/)
  await expect(page.getByPlaceholder('Search terms…')).toBeFocused()
  await page.close()
})

test('a glossary saved in real chrome.storage is found by search and survives a reload', async () => {
  const page = await popup()
  await page.evaluate(async () => {
    const id = 'real-a'
    await chrome.storage.local.set({
      termbox_sources: [{ id, name: 'Real', type: 'file', url: null, termCount: 1, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null }],
      [`termbox_terms_${id}`]: [{ id: `${id}_0`, term: 'Quokka', fullForm: null, definition: 'A small marsupial', domain: null, sourceReference: null, aliases: [], sourceId: id }],
      termbox_prefs: { activeSourceId: id },
    })
  })
  await page.reload()
  await page.getByPlaceholder('Search terms…').fill('quok')
  await expect(page.getByText('A small marsupial')).toBeVisible()
  await page.close()
})

test('a full storage is reported, not hidden (real quota and lastError)', async () => {
  const page = await popup()
  const full = await page.evaluate(async () => {
    // fill the quota (10 MB without unlimitedStorage), big pieces first, then smaller ones until nothing fits
    let n = 0
    for (let size = 1_000_000; size >= 100; size = Math.floor(size / 2)) {
      for (;;) {
        try { await chrome.storage.local.set({ [`filler${n}`]: 'x'.repeat(size) }); n++ } catch { break }
      }
    }
    return n > 0
  })
  const bytes = await page.evaluate(() => chrome.storage.local.getBytesInUse(null))
  test.info().annotations.push({ type: 'storage', description: `quota reached: ${full}, bytes in use: ${bytes}` })
  if (full) {
    await page.reload()
    await page.getByTitle(/Manage glossaries/).click()
    await page.getByRole('button', { name: 'Actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
    await page.getByPlaceholder(/Term/).first().fill('NEW')
    await page.getByPlaceholder(/Definition/).first().fill('does not fit')
    await page.getByRole('button', { name: 'Add term', exact: true }).last().click()
    await expect(page.getByRole('alert')).toContainText('Not enough storage space')
  } else {
    // unlimitedStorage is declared: there is no quota to hit, which is the other valid outcome
    expect(await page.evaluate(() => chrome.runtime.getManifest().permissions)).toContain('unlimitedStorage')
  }
  await page.evaluate(() => chrome.storage.local.remove(Array.from({ length: 200 }, (_, i) => `filler${i}`)))
  await page.close()
})

test('every screen opens without an error in the console', async () => {
  const page = await popup()
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.getByTitle(/Manage glossaries/).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Glossaries' })).toBeFocused()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('button', { name: 'About' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'About' })).toBeFocused()
  expect(errors).toEqual([])
  await page.close()
})

test('the manifest gives TermBox a keyboard shortcut to open the popup, and About shows it', async () => {
  const page = await popup()
  const cmd = await page.evaluate(() => new Promise<{ name: string; shortcut: string }[]>(r => chrome.commands.getAll(r)))
  expect(cmd.find(c => c.name === '_execute_action')?.shortcut).toMatch(/K$/) // "Ctrl+Shift+K", or "⇧⌘K" on a Mac
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('button', { name: 'About' }).click()
  await expect(page.getByText('Open with')).toBeVisible()
  await page.close()
})

test.describe('protected glossaries lock after the chosen time without use', () => {
  const keyIsKept = (page: Page) => page.evaluate(() => new Promise<boolean>(r => chrome.storage.session.get('termbox_dek_lock-a', v => r(!!v['termbox_dek_lock-a']))))

  async function setUp(page: Page, minutesAgo: number, setting: number) {
    await page.evaluate(async ({ minutesAgo, setting }) => {
      const id = 'lock-a'
      localStorage.setItem('pref_autoLock', JSON.stringify(setting))
      await chrome.storage.local.set({
        termbox_sources: [{ id, name: 'Private', type: 'file', url: null, termCount: 1, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: true, author: null, authorUrl: null }],
        termbox_prefs: { activeSourceId: id },
      })
      await chrome.storage.session.set({ [`termbox_dek_${id}`]: '00'.repeat(32), termbox_last_used: Date.now() - minutesAgo * 60_000 })
    }, { minutesAgo, setting })
  }

  test('unused for longer than the setting: the key is removed and the PIN is asked again', async () => {
    const page = await popup()
    await setUp(page, 20, 15)
    await page.reload()
    await expect(page.getByText(/Enter PIN|locked/i).first()).toBeVisible()
    await expect.poll(() => keyIsKept(page)).toBe(false)
    await page.close()
  })

  test('used a moment ago: still unlocked', async () => {
    const page = await popup()
    await setUp(page, 2, 15)
    await page.reload()
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
    expect(await keyIsKept(page)).toBe(true)
    await page.close()
  })

  test('Never: stays unlocked however long it was unused', async () => {
    const page = await popup()
    await setUp(page, 600, -1)
    await page.reload()
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
    expect(await keyIsKept(page)).toBe(true)
    await page.close()
  })
})
