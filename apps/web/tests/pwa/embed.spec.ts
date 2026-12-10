import { expect, test } from '@playwright/test'

// The embeddable page, as built: under the real content security policy and with the service worker.
const GLOSSARY = 'term,definition\nAPI,A set of rules that lets software talk to other software\nZED,A made-up term\n'
const SRC = 'https://glossaries.example.com/tech.csv'
const EMBED = `embed.html?src=${encodeURIComponent(SRC)}`

test('the built embed page works under the content security policy with no violations', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] }
    w.__csp = []
    document.addEventListener('securitypolicyviolation', e => w.__csp.push(`${e.violatedDirective}: ${e.blockedURI}`))
  })
  await page.route('https://glossaries.example.com/**', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: GLOSSARY }),
  )
  await page.goto(EMBED)
  await expect(page.getByText('2 terms')).toBeVisible()
  await page.getByRole('searchbox').fill('api')
  await page.locator('.tb-result').first().click()
  await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([])
  // it carries its own copy of the policy, and is kept out of search engines
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
  expect(csp).toContain("script-src 'self'")
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex')
})

test('the embed page does not carry the app’s storage, backup or PIN code', async ({ request }) => {
  const html = await (await request.get('embed.html')).text()
  const files = [/src="([^"]+\.js)"/, ...[...html.matchAll(/modulepreload[^>]+href="([^"]+)"/g)].map(m => new RegExp(`(${m[1]})`))]
    .map(re => re.exec(html)?.[1])
    .filter((f): f is string => !!f)
  let all = ''
  for (const f of files) all += await (await request.get(f)).text()
  // text of the screens is shared (all languages), but these only exist in the app's own code
  for (const marker of ['termbox_prefs', 'termbox_langpacks', 'AES-GCM', 'indexedDB', 'serviceWorker']) {
    expect(all.includes(marker), marker).toBe(false)
  }
  // React and the code of the result list: about 260 KB before compression (the texts of one language load separately)
  expect(all.length).toBeLessThan(300_000)
})

test('the embed loads only the language it shows', async ({ page }) => {
  await page.route('https://glossaries.example.com/**', r =>
    r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'text/csv' }, body: GLOSSARY }),
  )
  const scripts: string[] = []
  page.on('request', r => {
    if (r.url().endsWith('.js')) scripts.push(r.url().split('/').pop() ?? '')
  })
  await page.goto(`${EMBED}&lang=de`)
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', /Begriffe/i)
  const languages = scripts.filter(f => /^(de|es|fr|ja|ko|pt|rw|sw|tr|vi|zh)-/.test(f))
  expect(languages).toHaveLength(1)
  expect(languages[0]).toMatch(/^de-/)
})

test('offline, the embed address opens the embed page, not the app', async ({ page, context }) => {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise<void>(r => navigator.serviceWorker.addEventListener('controllerchange', () => r(), { once: true }))
  })
  await context.setOffline(true)
  await page.goto(EMBED)
  // the page itself came from the saved copy; the glossary cannot be downloaded offline, so it says so
  await expect(page.getByRole('alert')).toContainText('could not be loaded')
  await expect(page.getByRole('combobox')).toHaveCount(0) // the app's glossary picker is not here
})

test('the web component script is published next to the embed page, small, and carries no app code', async ({ request }) => {
  const res = await request.get('termbox-glossary.js')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toMatch(/javascript/)
  const code = await res.text()
  expect(code.length).toBeLessThan(5_000)
  expect(code).toContain("customElements.define('termbox-glossary'")
  // a plain script, not a module, so any page can load it from another site without extra headers
  expect(/^\s*(import|export)\s/m.test(code)).toBe(false)
  for (const marker of ['indexedDB', 'localStorage', 'serviceWorker', 'AES-GCM']) expect(code.includes(marker), marker).toBe(false)
})
