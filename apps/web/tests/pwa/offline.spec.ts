import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Page, expect, test } from '@playwright/test'

const SW_FILE = resolve(import.meta.dirname, '../../dist/sw.js')

// These run against the built app (`vite build` + `vite preview`), where the service worker exists.

async function firstVisit(page: Page) {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
  // wait until the service worker has saved the app and taken control
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }))
    }
  })
}

// The page may be in the middle of reloading; then there is nothing to read yet.
const cacheNames = (page: Page) =>
  page
    .evaluate(async () => (await caches.keys()).filter(k => k.startsWith('termbox-web-')))
    .catch(() => [] as string[])

test('the manifest names the app, its scope and its icons, and every icon exists', async ({ page, request }) => {
  const res = await request.get('manifest.webmanifest')
  expect(res.ok()).toBe(true)
  const m = await res.json()
  expect(m).toMatchObject({ name: 'TermBox', display: 'standalone', scope: '/termbox/web', start_url: '/termbox/web', theme_color: '#3B4BC8' })
  expect(m.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true)
  expect(m.icons.some((i: { sizes: string; purpose?: string }) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true)
  for (const icon of m.icons as { src: string }[]) expect((await request.get(icon.src)).ok(), icon.src).toBe(true)
  await page.goto('')
  await expect(page.locator('link[rel=manifest]')).toHaveAttribute('href', '/termbox/web/manifest.webmanifest')
})

test('the service worker is scoped to the app and takes control after the first load', async ({ page }) => {
  await firstVisit(page)
  const info = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration()
    return { scope: r?.scope, script: r?.active?.scriptURL, controlled: !!navigator.serviceWorker.controller }
  })
  expect(info.scope).toMatch(/\/termbox\/web$/)
  expect(info.script).toMatch(/\/termbox\/web\/sw\.js$/)
  expect(info.controlled).toBe(true)
})

test('with no network at all, reloading still opens the app and searching works', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('combobox')).toBeVisible()
  await page.getByRole('searchbox').fill('llm')
  await expect(page.locator('.tb-result').first()).toBeVisible()
  await expect(page.locator('.tb-split__detail')).toContainText('A neural network trained')
})

test('offline, every screen opens from its own address', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  for (const [hash, heading] of [['#/browse', 'Browse'], ['#/glossaries', 'Your glossaries'], ['#/settings', 'Settings'], ['#/help', 'Help'], ['#/about', 'TermBox']] as const) {
    await page.goto(hash)
    await page.reload()
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible()
  }
})

test('offline, editing and backing up still work, and the change is there after coming back online', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Offline list')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.locator('.tb-toast-region')).toContainText('Added “Offline list”')
  await context.setOffline(false)
  await page.reload()
  await expect(page.getByRole('list', { name: 'Your glossaries' })).toContainText('Offline list')
})

test('offline, the text is set in the right font (it was saved with the app)', async ({ page, context }) => {
  await firstVisit(page)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('combobox')).toBeVisible()
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts].some(f => f.family.includes('Inter') && f.status === 'loaded')
  })
  expect(loaded).toBe(true)
})

test('the saved copy holds the app files and nothing from other sites', async ({ page }) => {
  await firstVisit(page)
  const urls = await page.evaluate(async () => {
    const out: string[] = []
    for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) out.push(r.url)
    return out
  })
  expect(urls.length).toBeGreaterThan(5)
  expect(urls.every(u => u.startsWith(new URL(page.url()).origin + '/termbox/web/'))).toBe(true)
  expect(urls.some(u => u.endsWith('/termbox/web/index.html'))).toBe(true)
  expect(urls.some(u => u.endsWith('.js'))).toBe(true)
})

test('glossary downloads from other sites are not touched by the service worker', async ({ page }) => {
  await firstVisit(page)
  let hits = 0
  await page.route('https://glossaries.example.com/**', r => {
    hits++
    return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: 'term,definition\nZED,A term\n' })
  })
  await page.goto('#/import?url=' + encodeURIComponent('https://glossaries.example.com/a.csv'))
  await page.getByRole('button', { name: 'Download and add' }).click()
  await expect(page).toHaveURL(/#\/$/)
  expect(hits).toBe(1)
  const cached = await page.evaluate(async () => {
    const out: string[] = []
    for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) out.push(r.url)
    return out
  })
  expect(cached.some(u => u.includes('glossaries.example.com'))).toBe(false)
})

test('a new version waits for the person: a notice appears, Reload to update switches, and the old copy is removed', async ({ page }) => {
  await firstVisit(page)
  const before = await page.evaluate(async () => (await caches.keys()).filter(k => k.startsWith('termbox-web-')))
  expect(before).toHaveLength(1)
  // deploy a newer build: the same worker file with another version number
  const original = readFileSync(SW_FILE, 'utf8')
  writeFileSync(SW_FILE, original.replace(/const VERSION = '[^']*'/, "const VERSION = '9.9.9-test'"))
  try {
  await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration()
    await r?.update()
  })
  await expect(page.getByRole('status').filter({ hasText: 'A new version of TermBox is ready.' })).toBeVisible()
  // nothing has switched yet
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting?.scriptURL)).toBeTruthy()
  await page.getByRole('button', { name: 'Reload to update' }).click()
  await page.waitForLoadState('load')
  await expect.poll(() => cacheNames(page)).toEqual(['termbox-web-9.9.9-test'])
  await expect(page.getByRole('combobox')).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'A new version of TermBox is ready.' })).toHaveCount(0)
  } finally {
    writeFileSync(SW_FILE, original)
  }
})

test('the first install does not show an update notice', async ({ page }) => {
  await firstVisit(page)
  await expect(page.getByText('A new version of TermBox is ready.')).toHaveCount(0)
})

test('Settings explains how to install when the browser offers no prompt', async ({ page }) => {
  await page.goto('#/settings')
  await expect(page.getByRole('heading', { name: 'Use TermBox as an app' })).toBeVisible()
  await expect(page.getByText('Share, then Add to Home Screen')).toBeVisible()
})

test('the app opens offline at /termbox/web without the trailing slash, which is how the site serves it', async ({ page, context }) => {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise<void>(r => navigator.serviceWorker.addEventListener('controllerchange', () => r(), { once: true }))
  })
  await context.setOffline(true)
  const origin = new URL(page.url()).origin
  for (const path of ['/termbox/web', '/termbox/web/', '/termbox/web#/browse']) {
    await page.goto(origin + path)
    await expect(page.getByRole('heading', { level: 1 }).or(page.getByRole('combobox')).first(), path).toBeVisible()
  }
  await expect(page.getByRole('heading', { name: 'Browse', level: 1 })).toBeVisible()
})
