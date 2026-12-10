import { type Page, expect, test } from '@playwright/test'

// Keyboard-only use of the app. Safari's Tab key skips buttons unless the person turned on
// "Press Tab to highlight each item", so the checks that press Tab run in Chrome; the others (Enter,
// arrows, Escape on a focused control) run in both engines.

async function open(page: Page, hash = '') {
  await page.goto(hash)
  await expect(page.locator('#tb-main')).toBeVisible()
  await expect(page.getByText('Opening your glossaries…')).toHaveCount(0)
}

const results = (page: Page) => page.locator('.tb-result')
const focusedTermId = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('data-term-id') ?? null)

test('the skip link is the first stop, moves past the header and does not change the page address', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Tab does not reach links and buttons in Safari by default')
  await open(page, '#/help')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  expect((await skip.boundingBox())?.y).toBeGreaterThanOrEqual(0) // shown while focused
  await page.keyboard.press('Enter')
  expect(page.url()).toContain('#/help')
  await expect(page.locator('#tb-main')).toBeFocused()
  await page.keyboard.press('Tab') // the next stop is in the page, not the header
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true)
})

test('the skip link is out of sight until it has focus', async ({ page }) => {
  await open(page)
  expect((await page.getByRole('link', { name: 'Skip to content' }).boundingBox())?.y ?? 0).toBeLessThan(0)
})

test('wide screen: Enter on a result moves focus to the opened term, Escape returns to the result', async ({ page, browserName }) => {
  await open(page)
  const box = page.getByRole('searchbox')
  await box.fill('llm')
  await expect(results(page).first()).toBeVisible()
  await box.press('ArrowDown')
  await page.keyboard.press('ArrowDown') // the second result
  const id = await focusedTermId(page)
  expect(id).not.toBeNull()
  await page.keyboard.press('Enter')
  await expect(page.locator('.tb-detail__term')).toBeFocused()
  if (browserName !== 'webkit') {
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Copy' })).toBeFocused() // one Tab, not once per result
  }
  await page.locator('.tb-detail__term').focus()
  await page.keyboard.press('Escape')
  expect(await focusedTermId(page)).toBe(id)
})

test('phone width: opening a term moves focus to it and Back or Escape returns to the search box', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await open(page)
  await page.getByRole('searchbox').fill('llm')
  await page.getByRole('searchbox').press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('.tb-detail__term')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('searchbox')).toBeFocused()
  await expect(page.getByRole('searchbox')).toHaveValue('llm')
})

test('Browse A–Z on a phone: Back returns to the term that was opened', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await open(page, '#/browse')
  await expect(results(page).first()).toBeVisible()
  const item = results(page).nth(3)
  const id = await item.getAttribute('data-term-id')
  await item.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.tb-detail__term')).toBeFocused()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect.poll(() => focusedTermId(page)).toBe(id)
})

test('the Help contents links move focus into their section', async ({ page }) => {
  await open(page, '#/help')
  const link = page.getByRole('link', { name: 'Keyboard' })
  await link.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#help-keys')).toBeFocused()
  expect(page.url()).toContain('#/help')
})

test('the More menu opens with Enter, moves with the arrows and Escape gives focus back', async ({ page }) => {
  await open(page)
  const more = page.getByRole('button', { name: 'More' })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem').first()).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem').nth(1)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(more).toBeFocused()
})

// Every control on a screen can be reached with Tab, and Tab never gets stuck.
const SCREENS: [string, string][] = [
  ['search', '#/'],
  ['browse', '#/browse'],
  ['glossaries', '#/glossaries'],
  ['settings', '#/settings'],
  ['help', '#/help'],
  ['about', '#/about'],
]
for (const [name, hash] of SCREENS) {
  test(`every control on the ${name} screen can be reached with Tab`, async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Tab does not reach buttons in Safari by default')
    await open(page, hash)
    await page.getByRole('button', { name: 'Start searching' }).click({ timeout: 1500 }).catch(() => {})
    // the controls a keyboard user should be able to reach (one radio per group is enough, arrows move inside a group)
    const mark = () =>
      page.evaluate(() => {
        const visible = (e: Element) => {
          const r = e.getBoundingClientRect()
          return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'
        }
        let n = 0
        for (const e of document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')) {
          if (visible(e) && !(e as HTMLButtonElement).disabled && e.tabIndex >= 0 && !(e instanceof HTMLInputElement && e.type === 'radio')) {
            e.setAttribute('data-kbd', String(n++))
          }
        }
        return n
      })
    const wanted = await mark()
    // start at the top of the page, as a person who has just opened it (the skip link is the first stop)
    await page.getByRole('link', { name: 'Skip to content' }).focus()
    const reached = new Set<string>(['0'])
    for (let i = 0; i < wanted + 12; i++) {
      await page.keyboard.press('Tab')
      const id = await page.evaluate(() => {
        const e = document.activeElement
        return !e || e === document.body ? 'body' : (e.getAttribute('data-kbd') ?? 'radio')
      })
      if (id === 'body' && reached.size > 0) break // left the page: the whole page was visited
      reached.add(id)
    }
    const missing = await page.evaluate(
      reachedIds => [...document.querySelectorAll('[data-kbd]')].filter(e => !reachedIds.includes(e.getAttribute('data-kbd') ?? '')).map(e => `${e.tagName.toLowerCase()} "${e.getAttribute('aria-label') ?? e.textContent?.trim().slice(0, 30)}"`),
      [...reached],
    )
    expect(missing, `${name}: not reached with Tab`).toEqual([])
  })
}
