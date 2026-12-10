import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('Help has a Send a suggestion card that opens the mail app with the TermBox address and a subject', async ({ page }) => {
  await page.goto('#/help')
  const card = page.getByRole('region', { name: 'Send a suggestion' })
  await expect(card).toContainText('termbox365@gmail.com')
  await expect(card).toContainText('TermBox sends nothing itself')
  const link = card.getByRole('link', { name: 'Write an email' })
  const url = new URL((await link.getAttribute('href')) as string)
  expect(url.protocol).toBe('mailto:')
  expect(url.pathname).toBe('termbox365@gmail.com')
  expect(url.searchParams.get('subject')).toBe('TermBox on the web: suggestion')
  expect(url.searchParams.get('body')).toMatch(/TermBox on the web \d+\.\d+\.\d+/)
})

test('the page itself sends nothing when the card is used', async ({ page }) => {
  const outside: string[] = []
  page.on('request', r => {
    if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url())
  })
  await page.goto('#/help')
  await page.getByRole('button', { name: 'Copy the address' }).click()
  await page.waitForTimeout(300)
  expect(outside).toEqual([])
})

test('Copy the address copies it and says so', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('#/help')
  await page.getByRole('button', { name: 'Copy the address' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Copied to clipboard' })).toBeVisible()
  if (browserName === 'chromium') expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('termbox365@gmail.com')
})

test('on a phone the card fits the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('#/help')
  await page.getByRole('region', { name: 'Send a suggestion' }).scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await expect(page.getByRole('link', { name: 'Write an email' })).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('#/help')
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}
