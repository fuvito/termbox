import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'

const WORDS = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel', 'india', 'juliet', 'kilo', 'lima', 'mike']
const name = (i: number) => `${WORDS[i % 13]}-${WORDS[(i * 5) % 13]}-${i}`

function bigCsv(n: number): string {
  const rows = ['term,full_form,definition,domain,aliases']
  for (let i = 0; i < n; i++) {
    rows.push(`${name(i)},${name(i)} expanded,"Definition ${i} about ${WORDS[(i * 3) % 13]}, with a comma and more words to be longer.",Domain ${i % 40},alias${i}`)
  }
  return rows.join('\n')
}

const upload = (page: Page, csv: string) =>
  page.locator('input[type=file]:not([data-testid])').first().setInputFiles({ name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })

test('a glossary of 20,000 terms loads, searches quickly and browses', async ({ page }) => {
  test.slow() // the time limits below are the real check; this only guards against a busy machine
  const log: string[] = []
  page.on('console', m => log.push(`${m.type()}: ${m.text()}`))
  page.on('pageerror', e => log.push(`page error: ${e.message}`))
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').waitFor()
  await upload(page, bigCsv(20000))
  await expect(page.locator('.tb-toast-region')).toContainText('(20000 terms)', { timeout: 20000 })

  await page.goto('#/')
  const box = page.getByRole('searchbox')
  await expect(box).toBeVisible()
  // each search answers within a generous budget (typically well under 100 ms)
  for (const q of ['al', name(19999), name(12345).slice(0, 9)]) {
    const t0 = Date.now()
    await box.fill(q)
    await expect(page.locator('.tb-result').first()).toBeVisible()
    expect(Date.now() - t0, q).toBeLessThan(1500)
  }
  // typing a long query character by character keeps up
  await box.fill('')
  const t1 = Date.now()
  await box.pressSequentially(name(19998), { delay: 0 })
  await expect(page.locator('.tb-result').first()).toContainText(name(19998))
  expect(Date.now() - t1).toBeLessThan(3000)

  // it survives a reload and opens on Browse
  await page.goto('#/browse')
  await page.reload()
  try {
    await expect(page.locator('.tb-result').first()).toBeVisible({ timeout: 45000 })
  } catch (e) {
    // This step failed on CI with the page stuck on "Opening your glossaries…". Say what the page knew.
    const locks = await Promise.race([
      page.evaluate(async () => JSON.stringify(await navigator.locks.query())).catch(String),
      new Promise(resolve => setTimeout(() => resolve('no answer in 10 s'), 10000)),
    ])
    throw new Error(`${(e as Error).message}\nBrowser locks: ${locks}\nBrowser log:\n${log.slice(-20).join('\n') || '(empty)'}`)
  }
})

test('a file over 5 MB is refused with a clear message and changes nothing', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').waitFor()
  const before = await page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem').count()
  await upload(page, bigCsv(40000))
  await expect(page.getByText('The file is larger than 5 MB.')).toBeVisible({ timeout: 20000 })
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(before)
})

test('when the browser has no room to save, the person is told so and nothing is lost', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').waitFor()
  const before = await page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem').count()
  // make every write to the database fail the way a full disk does
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError')
    }
    ;(window as unknown as { __restore: () => void }).__restore = () => {
      IDBObjectStore.prototype.put = original
    }
  })
  await upload(page, 'term,definition\nA,One\nB,Two\n')
  await expect(page.getByText(/no room left to save this/)).toBeVisible()
  await expect(page.getByText('Could not read')).toHaveCount(0)
  // once there is room again, the same file is added
  await page.evaluate(() => (window as unknown as { __restore: () => void }).__restore())
  await upload(page, 'term,definition\nA,One\nB,Two\n')
  await expect(page.locator('.tb-toast-region')).toContainText('Added')
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(before + 1)
})

test('after the browser clears the site data, the app starts again like a first visit', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').waitFor()
  await page.getByLabel('Glossary name').fill('Mine')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.locator('.tb-toast-region')).toContainText('Mine')
  // wipe everything the way "clear site data" does
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        sessionStorage.clear()
        localStorage.clear()
        const del = indexedDB.deleteDatabase('termbox-web')
        del.onsuccess = () => resolve()
        del.onerror = () => resolve()
        del.onblocked = () => resolve()
      }),
  )
  await page.goto('#/glossaries')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem')).toHaveCount(5, { timeout: 15000 })
  await expect(page.getByText('Mine')).toHaveCount(0)
  await page.goto('#/')
  await expect(page.getByRole('combobox')).toBeVisible()
})

// What the web saves must open again, here and in the other apps (they share the same import code).
const TRICKY = [
  'term,full_form,definition,domain,aliases',
  '"Comma, term","Full ""quoted"" form","Line one\nline two, with a comma and ""quotes""",Dom,"a;b"',
  'Ünïcode ☃,日本語,Ça va très bien,Domaine,é;ñ',
  'PLAIN,,Just plain,,',
].join('\n')

for (const format of ['CSV', 'JSON'] as const) {
  test(`a glossary downloaded as ${format} opens again with every term, alias and character intact`, async ({ page }) => {
    const { readFile } = await import('node:fs/promises')
    await page.goto('#/glossaries')
    await page.getByLabel('Glossary name').waitFor()
    await page.locator('input[type=file]:not([data-testid])').first().setInputFiles({ name: 'tricky.csv', mimeType: 'text/csv', buffer: Buffer.from(TRICKY) })
    await expect(page.locator('.tb-toast-region')).toContainText('Tricky')
    const [download] = await Promise.all([page.waitForEvent('download'), rowAction(page, 'Tricky', `Download ${format}`)])
    const exported = await readFile((await download.path()) as string)

    // add the downloaded file back under a new name and compare it with the original, term by term
    await page.locator('input[type=file]:not([data-testid])').first().setInputFiles({
      name: `again.${format.toLowerCase()}`,
      mimeType: format === 'CSV' ? 'text/csv' : 'application/json',
      buffer: exported,
    })
    await expect(page.locator('.tb-toast-region')).toContainText('(3 terms)')
    await page.goto('#/browse')
    const read = async (glossary: string) => {
      await page.getByRole('combobox').selectOption({ label: glossary })
      await expect(page.locator('.tb-result')).toHaveCount(3) // the list has switched
      await expect(page.locator('.tb-result').first()).toBeVisible()
      // text with the white space collapsed: how a line breaks on screen depends on layout timing
      return (await page.locator('.tb-result').allTextContents()).map(t => t.replace(/\s+/g, ' ').trim())
    }
    const original = await read('Tricky')
    // a JSON file keeps the glossary's own name, so the copy is "Tricky - 2"; a CSV takes the file name
    const names = await page.getByRole('combobox').locator('option').allInnerTexts()
    const copy = names.find(n => n === 'Again' || n.startsWith('Tricky - '))
    expect(copy).toBeTruthy()
    const again = await read(copy as string)
    expect(again.length).toBe(3)
    expect(again).toEqual(original)
    expect(again.join('\n')).toContain('Ünïcode ☃')
    expect(again.join('\n')).toContain('Full "quoted" form')
    expect(again.join('\n')).toContain('Line one')
  })
}

async function openBigBrowse(page: Page, n: number) {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').waitFor()
  await upload(page, bigCsv(n))
  await expect(page.locator('.tb-toast-region')).toContainText(`(${n} terms)`, { timeout: 30000 })
  await page.goto('#/browse')
  await expect(page.locator('.tb-result').first()).toBeVisible({ timeout: 30000 })
}

const inView = (page: Page, within = '') =>
  page.evaluate(w => {
    const root = w ? document.querySelector(w) : document
    return [...(root?.querySelectorAll('.tb-result') ?? [])].filter(e => {
      const r = e.getBoundingClientRect()
      return r.bottom > 0 && r.top < window.innerHeight
    }).length
  }, within)

test('Browse of a big glossary draws only the terms near the screen, however far it is scrolled', async ({ page }) => {
  await openBigBrowse(page, 3000)
  const drawn = () => page.locator('.tb-result').count()
  expect(await drawn()).toBeLessThan(500)
  expect(await page.evaluate(() => document.getElementsByTagName('*').length)).toBeLessThan(6000) // 3,000 terms drawn whole is about 24,000
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2))
  await expect.poll(() => inView(page)).toBeGreaterThan(0)
  expect(await drawn()).toBeLessThan(500)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect.poll(() => inView(page)).toBeGreaterThan(0)
  expect(await drawn()).toBeLessThan(500)
})

test('in a big glossary a letter jumps to its heading, just below the bar, with its terms drawn', async ({ page }) => {
  await openBigBrowse(page, 3000)
  await page.getByRole('button', { name: 'Jump to M' }).click()
  await expect
    .poll(async () =>
      page.evaluate(() => {
        const h = document.querySelector('[id$="-M"]')!.getBoundingClientRect().top
        return Math.round(h - document.querySelector('.tb-browsebar')!.getBoundingClientRect().bottom)
      }),
    )
    .toBeLessThan(40)
  await expect.poll(() => inView(page, '.tb-letter-group:has([id$="-M"])')).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Jump to M' })).toHaveAttribute('aria-current', 'true')
})

test('a term opened in a big glossary can be found again in the list', async ({ page }) => {
  await openBigBrowse(page, 3000)
  await page.getByRole('button', { name: 'Jump to H' }).click()
  const first = page.locator('.tb-letter-group:has([id$="-H"]) .tb-result').first()
  await expect(first).toBeVisible()
  await first.click()
  await expect(page.locator('.tb-split__detail')).toContainText('Definition')
  await expect(page.locator('.tb-result[aria-current="true"]')).toHaveCount(1)
})
