import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

const GLOSSARY = 'term,full_form,definition,domain,aliases\nAPI,Application Programming Interface,A set of rules that lets software talk to other software,Tech,interface\nPCR,Polymerase Chain Reaction,A technique used to amplify DNA,Biology,\nZED,,A made-up term for tests,Tests,\n'
const SRC = 'https://glossaries.example.com/tech.csv'
const embedUrl = (extra = '') => `embed.html?src=${encodeURIComponent(SRC)}${extra}`

async function serve(page: Page, body = GLOSSARY) {
  await page.route('https://glossaries.example.com/**', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body }),
  )
}

test('loads the named glossary, shows its name and size, and searches it', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl())
  await expect(page.getByRole('heading', { name: 'Tech', level: 1 })).toBeVisible()
  await expect(page.getByText('3 terms')).toBeVisible()
  await page.getByRole('searchbox').fill('pcr')
  await expect(page.locator('.tb-result')).toHaveCount(1)
  await page.getByRole('searchbox').fill('rules')
  await page.getByRole('radio', { name: 'Definition' }).check()
  await expect(page.locator('.tb-result').first()).toContainText('API')
})

test('a result opens, Copy copies its definition, and Back returns to the search', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await serve(page)
  await page.goto(embedUrl())
  await page.getByRole('searchbox').fill('api')
  await page.locator('.tb-result').first().click()
  await expect(page.getByText('Application Programming Interface').first()).toBeVisible()
  await page.getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied to clipboard' })).toBeVisible()
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('A set of rules')
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('searchbox')).toBeFocused()
  await expect(page.getByRole('searchbox')).toHaveValue('api')
})

test('search and copy only: no editing, PIN, settings, import or backup', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl())
  await page.getByRole('searchbox').fill('api')
  await page.locator('.tb-result').first().click()
  for (const name of [/Edit/, /Delete/, /Add term/, /PIN/, /Settings/, /Glossaries/, /Back up/, /Add from/]) {
    await expect(page.getByRole('button', { name })).toHaveCount(0)
    await expect(page.getByRole('link', { name })).toHaveCount(0)
  }
  await expect(page.getByRole('banner')).toHaveCount(0)
})

test('links back to TermBox, safely', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl())
  const link = page.getByRole('link', { name: 'Powered by TermBox' })
  await expect(link).toHaveAttribute('href', 'https://fuatyazar.com/termbox')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', /noopener/)
})

test('keeps everything in memory: nothing is saved and nothing of the visitor’s own library is read', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl())
  await page.getByRole('searchbox').fill('api')
  await expect(page.locator('.tb-result')).toHaveCount(1)
  const saved = await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).map(d => d.name),
    caches: await caches.keys(),
  }))
  expect(saved).toEqual({ local: 0, session: 0, databases: [], caches: [] })
})

test('its only request outside the page is the glossary download, with no cookies', async ({ page }) => {
  const outside: { url: string; cookie: string | undefined }[] = []
  page.on('request', r => {
    const u = r.url()
    if (!u.startsWith('http://localhost') && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push({ url: u, cookie: r.headers().cookie })
  })
  await serve(page)
  await page.goto(embedUrl())
  await expect(page.getByText('3 terms')).toBeVisible()
  // (React's development mode runs the download twice; the built page does it once)
  expect([...new Set(outside.map(o => o.url))]).toEqual([SRC])
  expect(outside.every(o => o.cookie === undefined)).toBe(true)
})

test('the theme follows the address: light, dark, or the visitor’s own setting', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl('&theme=dark'))
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto(embedUrl('&theme=light'))
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(embedUrl())
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto(embedUrl('&theme=nonsense'))
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark') // unknown means automatic
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light') // and it follows changes
})

test('the language follows the address, and an unknown one falls back to English', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl('&lang=de'))
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', /Begriffe/i)
  await page.goto(embedUrl('&lang=xx'))
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', /terms/i)
})

test.describe('when it cannot show the glossary, it says why', () => {
  test('no address', async ({ page }) => {
    await page.goto('embed.html')
    await expect(page.getByRole('alert')).toContainText('No glossary was given')
  })
  test('an address that is not https', async ({ page }) => {
    await page.goto('embed.html?src=http%3A%2F%2Fglossaries.example.com%2Ftech.csv')
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page.getByRole('alert')).not.toContainText('Add from file')
  })
  test('a site that does not allow other websites to read it', async ({ page }) => {
    await page.route('https://glossaries.example.com/**', r => r.abort())
    await page.goto(embedUrl())
    await expect(page.getByRole('alert')).toContainText('site must allow other websites to read it')
    await expect(page.getByRole('alert')).not.toContainText('Add from file')
  })
  test('a file that is not a glossary', async ({ page }) => {
    await serve(page, 'just some text\nwith no columns')
    await page.goto(embedUrl())
    await expect(page.getByRole('alert')).toBeVisible()
  })
})

test('markup in a glossary is shown as plain text and never runs', async ({ page }) => {
  await serve(page, 'term,definition\n"<img src=x onerror=""window.__pwned=1"">","<script>window.__pwned=1</script> <b>bold</b>"\n')
  await page.goto(embedUrl())
  await page.getByRole('searchbox').fill('<img')
  await page.locator('.tb-result').first().click()
  await expect(page.locator('main')).toContainText('<script>window.__pwned=1</script>')
  expect(await page.locator('main img, main script, main b').count()).toBe(0)
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined()
})

test('it works inside an iframe on another page', async ({ page, baseURL }) => {
  await serve(page)
  // A host page inside an iframe. (Who may frame the page is decided by the server's headers, which the
  // dev server does not send; that is tested with the headers file and checked on the real site.)
  const origin = new URL('/termbox/web/', baseURL).origin
  const embed = `${origin}/termbox/web/${embedUrl()}`
  await page.route(`${origin}/host`, r =>
    r.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Host</title><h1>A page that embeds TermBox</h1><iframe title="Glossary" width="420" height="520" src="${embed}"></iframe>`,
    }),
  )
  await page.goto(`${origin}/host`)
  const frame = page.frameLocator('iframe[title=Glossary]')
  await expect(frame.getByRole('heading', { name: 'Tech', level: 1 })).toBeVisible()
  await frame.getByRole('searchbox').fill('zed')
  await expect(frame.locator('.tb-result')).toHaveCount(1)
})

test('on a phone it fits the width', async ({ page }) => {
  await serve(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(embedUrl())
  await page.getByRole('searchbox').fill('a')
  await page.getByRole('searchbox').fill('api')
  await expect(page.locator('.tb-result')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode: the search, a result list and an opened term`, async ({ page }) => {
    await serve(page)
    await page.goto(embedUrl(`&theme=${scheme}`))
    await expect(page.getByText('3 terms')).toBeVisible()
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.getByRole('searchbox').fill('ap')
    await expect(page.locator('.tb-result').first()).toBeVisible()
    await page.waitForTimeout(300)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.locator('.tb-result').first().click()
    await page.waitForTimeout(300)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

test('A–Z lists every term by letter, a letter button jumps, a term opens and Back returns to the list', async ({ page }) => {
  await serve(page)
  await page.goto(embedUrl())
  await page.getByRole('radio', { name: 'A–Z' }).check()
  await expect(page.getByRole('heading', { name: 'A', level: 2 })).toBeVisible()
  await expect(page.locator('.tb-result')).toHaveCount(3)
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await page.getByRole('button', { name: 'Jump to Z' }).click()
  await page.locator('.tb-result').filter({ hasText: 'ZED' }).click()
  await expect(page.getByText('A made-up term for tests').first()).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.locator('.tb-result')).toHaveCount(3)
  await page.getByRole('radio', { name: 'Search' }).check()
  await expect(page.getByRole('searchbox')).toBeVisible()
})

test('view=browse opens on the A–Z list, and the list has no accessibility problems in light and dark', async ({ page }) => {
  await serve(page)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto(embedUrl('&view=browse'))
    await expect(page.locator('.tb-result')).toHaveCount(3)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations.map(v => v.id), scheme).toEqual([])
  }
})
