import { expect, test } from '@playwright/test'

// Headless Chromium hides scroll bars by default; this file shows them as a desktop browser does.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

test('a scroll bar appearing does not move the page sideways (the track is always there)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium is started with visible scroll bars here')
  const left = async () => (await page.locator('.tb-header__brand').boundingBox())?.x ?? -1
  await page.setViewportSize({ width: 1500, height: 2400 }) // tall: nothing to scroll
  await page.goto('#/about')
  await expect(page.getByRole('heading', { name: 'TermBox', level: 1 })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true)
  const tall = await left()
  await page.setViewportSize({ width: 1500, height: 300 }) // short: the page scrolls, so a scroll bar appears
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(true)
  expect(await left()).toBe(tall)
})
