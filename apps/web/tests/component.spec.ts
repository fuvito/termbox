import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

// <termbox-glossary>, the web component (public/termbox-glossary.js): a host page that uses it the way
// a publisher would. The host page is served from the same origin as the dev server for the test.
const GLOSSARY = 'term,definition\nAPI,A set of rules that lets software talk to other software\nZED,A made-up term for tests\n'
const SRC = 'https://glossaries.example.com/tech.csv'

async function host(page: Page, baseURL: string | undefined, element: string, extraHead = '') {
  const origin = new URL('/termbox/web/', baseURL).origin
  await page.route('https://glossaries.example.com/**', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: GLOSSARY }),
  )
  await page.route(`${origin}/host`, r =>
    r.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Host</title>${extraHead}
<script src="${origin}/termbox/web/termbox-glossary.js" defer></script></head>
<body><main><h1>A page with a glossary</h1>${element}</main></body></html>`,
    }),
  )
  await page.goto(`${origin}/host`)
  return origin
}

test('the element shows the glossary, which can be searched', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary src="${SRC}"></termbox-glossary>`)
  const frame = page.frameLocator('termbox-glossary iframe')
  await expect(frame.getByRole('heading', { name: 'Tech', level: 1 })).toBeVisible()
  await frame.getByRole('searchbox').fill('zed')
  await expect(frame.locator('.tb-result')).toHaveCount(1)
})

test('theme, language, view and height are passed on, and the frame has a name', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary src="${SRC}" theme="dark" lang="de" view="browse" height="300px" label="Our glossary"></termbox-glossary>`)
  const iframe = page.locator('termbox-glossary iframe')
  const url = new URL((await iframe.getAttribute('src')) ?? '')
  expect(url.pathname.endsWith('/embed.html')).toBe(true)
  expect(url.searchParams.get('src')).toBe(SRC)
  expect(url.searchParams.get('theme')).toBe('dark')
  expect(url.searchParams.get('lang')).toBe('de')
  expect(url.searchParams.get('view')).toBe('browse')
  await expect(iframe).toHaveAttribute('title', 'Our glossary')
  await expect(iframe).toHaveAttribute('allow', 'clipboard-write')
  expect((await iframe.boundingBox())?.height).toBe(300)
  const frame = page.frameLocator('termbox-glossary iframe')
  await expect(frame.locator('html')).toHaveAttribute('lang', 'de')
  await expect(frame.locator('.tb-result')).toHaveCount(2) // opens on the A–Z list
})

test('changing an attribute updates the frame, an unrelated one does not reload it', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary src="${SRC}"></termbox-glossary>`)
  const iframe = page.locator('termbox-glossary iframe')
  const first = await iframe.getAttribute('src')
  await page.evaluate(() => document.querySelector('termbox-glossary')?.setAttribute('class', 'x'))
  expect(await iframe.getAttribute('src')).toBe(first)
  await page.evaluate(() => document.querySelector('termbox-glossary')?.setAttribute('theme', 'light'))
  await expect(iframe).toHaveAttribute('src', /theme=light/)
  await page.evaluate(() => document.querySelector('termbox-glossary')?.setAttribute('height', '40vh'))
  expect(await iframe.evaluate(el => (el as HTMLElement).style.height)).toBe('40vh')
})

test('values that are not valid are ignored, not passed on', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary src="${SRC}" theme="purple" lang="de&x=1" view="evil" height="300px;position:fixed"></termbox-glossary>`)
  const iframe = page.locator('termbox-glossary iframe')
  const url = new URL((await iframe.getAttribute('src')) ?? '')
  expect([...url.searchParams.keys()].sort()).toEqual(['src'])
  expect(await iframe.evaluate(el => (el as HTMLElement).style.height)).toBe('520px')
})

test('without a src the element says what is missing, and it can be used twice on one page', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary></termbox-glossary><termbox-glossary src="${SRC}" height="200px"></termbox-glossary>`)
  await expect(page.locator('termbox-glossary').nth(0).frameLocator('iframe').getByRole('alert')).toContainText('No glossary was given')
  await expect(page.locator('termbox-glossary')).toHaveCount(2)
  await expect(page.locator('termbox-glossary').nth(1).frameLocator('iframe').getByRole('searchbox')).toBeVisible()
})

test('the host page has no accessibility problems with the element on it', async ({ page, baseURL }) => {
  await host(page, baseURL, `<termbox-glossary src="${SRC}"></termbox-glossary>`)
  await expect(page.frameLocator('termbox-glossary iframe').getByRole('searchbox')).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations.map(v => v.id)).toEqual([])
})

test('the script defines the element once, even when it is loaded twice', async ({ page, baseURL }) => {
  const origin = await host(page, baseURL, `<termbox-glossary src="${SRC}"></termbox-glossary>`)
  const again = await page.evaluate(async url => {
    const s = document.createElement('script')
    s.src = url
    document.head.appendChild(s)
    await new Promise(r => s.addEventListener('load', r))
    return document.querySelectorAll('termbox-glossary').length
  }, `${origin}/termbox/web/termbox-glossary.js`)
  expect(again).toBe(1)
})

// The same script can come from a CDN or a bundle: the frame is still the TermBox embed page.
test.describe('loaded from somewhere else than fuatyazar.com', () => {
  const SCRIPT = readFileSync(resolve(import.meta.dirname, '../public/termbox-glossary.js'), 'utf8')

  async function hostWith(page: Page, baseURL: string | undefined, scriptTag: string) {
    const origin = new URL('/', baseURL).origin
    await page.route('https://www.fuatyazar.com/**', r => r.abort()) // nothing here may reach the real site
    await page.route('https://cdn.example/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: SCRIPT }))
    await page.route(`${origin}/host2`, r =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Host</title>${scriptTag}</head><body><main><termbox-glossary src="${SRC}"></termbox-glossary></main></body></html>`,
      }),
    )
    await page.goto(`${origin}/host2`)
    return origin
  }

  test('a copy on a CDN shows the public embed page', async ({ page, baseURL }) => {
    await hostWith(page, baseURL, '<script src="https://cdn.example/npm/@termbox/glossary@1/termbox-glossary.js" defer></script>')
    const src = (await page.locator('termbox-glossary iframe').getAttribute('src')) ?? ''
    expect(src.startsWith('https://www.fuatyazar.com/termbox/web/embed.html?')).toBe(true)
    expect(new URL(src).searchParams.get('src')).toBe(SRC)
  })

  test('data-embed points a self-hosted copy at its own embed page', async ({ page, baseURL }) => {
    const origin = new URL('/', baseURL).origin
    await hostWith(page, baseURL, `<script src="https://cdn.example/x/termbox-glossary.js" data-embed="${origin}/termbox/web/embed.html" defer></script>`)
    const src = (await page.locator('termbox-glossary iframe').getAttribute('src')) ?? ''
    expect(src.startsWith(`${origin}/termbox/web/embed.html?`)).toBe(true)
  })

  test('a data-embed that is not https (and not localhost) is ignored', async ({ page, baseURL }) => {
    await hostWith(page, baseURL, '<script src="https://cdn.example/x/termbox-glossary.js" data-embed="http://evil.example/embed.html" defer></script>')
    const src = (await page.locator('termbox-glossary iframe').getAttribute('src')) ?? ''
    expect(src.startsWith('https://www.fuatyazar.com/termbox/web/embed.html?')).toBe(true)
  })
})
