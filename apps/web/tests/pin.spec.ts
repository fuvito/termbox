import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'
import { rowAction } from './rowMenu'
import { readFileSync } from 'node:fs'

const NAME = 'Cybersecurity'
const row = (page: Page) => page.getByRole('list', { name: 'Your glossaries' }).getByRole('listitem').filter({ hasText: NAME })
const dialog = (page: Page) => page.getByRole('dialog')
const toast = (page: Page) => page.locator('.tb-toast-region')
const results = (page: Page) => page.locator('.tb-result')

async function openGlossaries(page: Page) {
  await page.goto('#/glossaries')
  await expect(row(page)).toBeVisible()
}

// Protects Cybersecurity with the PIN; returns the recovery key that was shown.
async function protect(page: Page, pin = '1234'): Promise<string> {
  await openGlossaries(page)
  await rowAction(page, NAME, 'Add PIN protection')
  await dialog(page).getByLabel('Choose a PIN (min 4 chars)').fill(pin)
  await dialog(page).getByLabel('Confirm PIN').fill(pin)
  await dialog(page).getByRole('button', { name: 'Next' }).click()
  const key = (await dialog(page).getByTestId('recovery-key').textContent()) ?? ''
  await dialog(page).getByRole('checkbox').check()
  await dialog(page).getByRole('button', { name: 'Set up PIN protection' }).click()
  await expect(toast(page)).toContainText(`${NAME} is now protected`)
  return key
}

async function lock(page: Page) {
  await rowAction(page, NAME, 'Lock now')
  await expect(row(page).getByText('Locked', { exact: true })).toBeVisible()
}

test('setting a PIN: it must be long enough and match, then a recovery key is shown once', async ({ page }) => {
  await openGlossaries(page)
  await rowAction(page, NAME, 'Add PIN protection')
  await dialog(page).getByLabel('Choose a PIN (min 4 chars)').fill('12')
  await dialog(page).getByLabel('Confirm PIN').fill('12')
  await dialog(page).getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('at least 4')
  await dialog(page).getByLabel('Choose a PIN (min 4 chars)').fill('1234')
  await dialog(page).getByLabel('Confirm PIN').fill('4321')
  await dialog(page).getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('alert')).toContainText('do not match')
  await dialog(page).getByLabel('Confirm PIN').fill('1234')
  await dialog(page).getByRole('button', { name: 'Next' }).click()
  await expect(dialog(page).getByTestId('recovery-key')).toHaveText(/^[a-z0-9]{4}(-[a-z0-9]{4}){3,}$/i)
  // the glossary cannot be protected before the key is confirmed saved
  await expect(dialog(page).getByRole('button', { name: 'Set up PIN protection' })).toBeDisabled()
  await dialog(page).getByRole('checkbox').check()
  await dialog(page).getByRole('button', { name: 'Set up PIN protection' }).click()
  await expect(row(page).getByText('Protected', { exact: true })).toBeVisible()
  await expect(row(page)).toContainText('674 terms')
})

test('a protected glossary stays unlocked in this tab, but is locked in a new one', async ({ page, context }) => {
  await protect(page)
  await page.reload()
  await expect(row(page).getByText('Protected', { exact: true })).toBeVisible()
  const other = await context.newPage()
  await other.goto('#/glossaries')
  await expect(row(other).getByText('Locked', { exact: true })).toBeVisible()
  await expect(row(other).getByRole('button', { name: `Unlock: ${NAME}` })).toBeVisible()
})

test('locked: search and browse show a locked notice with nothing to read; the PIN unlocks them', async ({ page }) => {
  await protect(page)
  await lock(page)
  await page.getByRole('button', { name: `Search this glossary: ${NAME}` }).count()
  await page.goto('#/')
  await page.getByRole('combobox').selectOption({ label: NAME })
  await expect(page.getByRole('heading', { name: `${NAME} is locked` })).toBeVisible()
  await page.getByRole('searchbox').fill('xss')
  await expect(results(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add term', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Unlock', exact: true }).click()
  await dialog(page).getByLabel('PIN', { exact: true }).fill('0000')
  await dialog(page).getByRole('button', { name: 'Unlock', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Incorrect PIN')
  await dialog(page).getByLabel('PIN', { exact: true }).fill('1234')
  await dialog(page).getByRole('button', { name: 'Unlock', exact: true }).click()
  await expect(toast(page)).toContainText(`${NAME} is unlocked`)
  await expect(results(page).first()).toBeVisible()
  await page.goto('#/browse')
  await expect(page.getByText('674 terms', { exact: true })).toBeVisible()
})

test('browse shows the locked notice too', async ({ page }) => {
  await protect(page)
  await lock(page)
  await page.goto('#/browse')
  await page.getByRole('combobox').selectOption({ label: NAME })
  await expect(page.getByRole('heading', { name: `${NAME} is locked` })).toBeVisible()
  await expect(results(page)).toHaveCount(0)
})

test('while locked: no download, no add term, no search from the list; Unlock opens the PIN dialog', async ({ page }) => {
  await protect(page)
  await lock(page)
  await page.getByRole('button', { name: `Actions for ${NAME}` }).click()
  await expect(page.getByRole('menuitem')).toHaveText(['Delete glossary'])
  await page.keyboard.press('Escape')
  await expect(row(page).getByRole('button', { name: 'Search this glossary' })).toHaveCount(0)
  await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
  await expect(dialog(page)).toContainText('Unlock glossary')
})

test('edits made while unlocked are still there after locking and unlocking', async ({ page }) => {
  await protect(page)
  await rowAction(page, NAME, 'Add term')
  await dialog(page).getByLabel('Term *').fill('ZetaTerm')
  await dialog(page).getByLabel('Definition *').fill('A secret term')
  await dialog(page).getByRole('button', { name: 'Add term' }).click()
  await dialog(page).getByRole('button', { name: 'Close' }).click()
  await expect(row(page)).toContainText('675 terms')
  await lock(page)
  await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
  await dialog(page).getByLabel('PIN', { exact: true }).fill('1234')
  await dialog(page).getByRole('button', { name: 'Unlock', exact: true }).click()
  await page.goto('#/browse')
  await page.getByRole('combobox').selectOption({ label: NAME })
  await expect(results(page).filter({ hasText: 'ZetaTerm' })).toHaveCount(1)
})

test('forgot PIN: the recovery key lets you set a new PIN; the old one stops working', async ({ page }) => {
  const key = await protect(page, '1234')
  await lock(page)
  await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
  await dialog(page).getByRole('button', { name: 'Forgot PIN?' }).click()
  await dialog(page).getByLabel('Enter recovery key').fill('nope-nope-nope-nope')
  await dialog(page).getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid recovery key')
  await dialog(page).getByLabel('Enter recovery key').fill(key)
  await dialog(page).getByRole('button', { name: 'Continue' }).click()
  await dialog(page).getByLabel('New PIN (min 4 chars)').fill('9999')
  await dialog(page).getByLabel('Confirm new PIN').fill('9999')
  await dialog(page).getByRole('button', { name: 'Set new PIN' }).click()
  await expect(toast(page)).toContainText(`${NAME} is unlocked`)
  await lock(page)
  await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
  await dialog(page).getByLabel('PIN', { exact: true }).fill('1234')
  await dialog(page).getByRole('button', { name: 'Unlock', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Incorrect PIN')
  await dialog(page).getByLabel('PIN', { exact: true }).fill('9999')
  await dialog(page).getByRole('button', { name: 'Unlock', exact: true }).click()
  await expect(toast(page)).toContainText(`${NAME} is unlocked`)
})

test('removing PIN protection asks first and makes the glossary readable again', async ({ page }) => {
  await protect(page)
  await rowAction(page, NAME, 'Remove PIN protection')
  await expect(dialog(page)).toContainText('decrypted for good')
  await dialog(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(row(page).getByText('Protected', { exact: true })).toBeVisible()
  await rowAction(page, NAME, 'Remove PIN protection')
  await dialog(page).getByRole('button', { name: 'Remove PIN protection' }).click()
  await page.getByRole('button', { name: `Actions for ${NAME}` }).click()
  await expect(page.getByRole('menuitem', { name: 'Add PIN protection' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(row(page).getByText('Protected', { exact: true })).toHaveCount(0)
  const other = await page.context().newPage() // a new tab: still readable, no PIN needed
  await other.goto('#/browse')
  await other.getByRole('combobox').selectOption({ label: NAME })
  await expect(other.getByText('674 terms', { exact: true })).toBeVisible()
})

test('a backup keeps a protected glossary encrypted', async ({ page }) => {
  await protect(page)
  await page.goto('#/settings')
  await expect(page.getByRole('button', { name: 'Back up library' })).toBeEnabled()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back up library' }).click()])
  const text = readFileSync((await download.path()) ?? '', 'utf8')
  const data = JSON.parse(text)
  const secured = data.sources.find((s: { name: string }) => s.name === NAME)
  expect(secured.secured).toBe(true)
  expect(data.secure[secured.id].blob.ct).toBeTruthy()
  expect(data.terms[secured.id]).toBeUndefined()
})

test('deleting a protected glossary removes it for good', async ({ page }) => {
  await protect(page)
  await rowAction(page, NAME, 'Delete glossary')
  await dialog(page).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(row(page)).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })
  test('the PIN dialogs and the rows fit the screen', async ({ page }) => {
    await protect(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await lock(page)
    await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
    const box = await dialog(page).boundingBox()
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390)
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await openGlossaries(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
    await page.waitForTimeout(400)
    const clean = async () => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await rowAction(page, NAME, 'Add PIN protection')
    await clean()
    await dialog(page).getByLabel('Choose a PIN (min 4 chars)').fill('1234')
    await dialog(page).getByLabel('Confirm PIN').fill('1234')
    await dialog(page).getByRole('button', { name: 'Next' }).click()
    await clean()
    await dialog(page).getByRole('checkbox').check()
    await dialog(page).getByRole('button', { name: 'Set up PIN protection' }).click()
    await expect(toast(page)).toContainText('protected')
    await lock(page)
    await page.waitForTimeout(400) // the button changes colour when the row locks
    await clean()
    await row(page).getByRole('button', { name: `Unlock: ${NAME}` }).click()
    await clean()
    await dialog(page).getByRole('button', { name: 'Forgot PIN?' }).click()
    await clean()
  })
}

test('a protected glossary locks after 15 minutes without use, and use keeps it open', async ({ page }) => {
  await page.clock.install()
  await protect(page)
  await page.clock.runFor('10:00')
  await page.mouse.click(5, 5) // use resets the time
  await page.clock.runFor('10:00')
  await expect(row(page).getByText('Locked', { exact: true })).toHaveCount(0)
  await page.clock.runFor('06:00')
  await expect(row(page).getByText('Locked', { exact: true })).toBeVisible()
})

test('the lock time can be changed or set to never, and is kept', async ({ page }) => {
  await page.clock.install()
  await page.goto('#/settings')
  await expect(page.getByRole('radio', { name: '15 min' })).toBeChecked()
  await page.getByRole('radio', { name: 'Never' }).check()
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>(resolve => {
            const open = indexedDB.open('termbox-web', 1)
            open.onsuccess = () => {
              const get = open.result.transaction('kv').objectStore('kv').get('termbox_prefs')
              get.onsuccess = () => resolve(JSON.stringify(get.result ?? null))
            }
          }),
      ),
    )
    .toContain('"autoLock":-1')
  await protect(page)
  await page.clock.runFor('02:00:00')
  await expect(row(page).getByText('Locked', { exact: true })).toHaveCount(0)
})
