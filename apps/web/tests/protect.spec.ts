import AxeBuilder from '@axe-core/playwright'
import { type Page, expect, test } from '@playwright/test'

const reminder = (page: Page) => page.getByRole('region', { name: 'Back up your glossaries' })
const toast = (page: Page) => page.locator('.tb-toast-region')

// Each new empty glossary counts as one change.
async function makeChanges(page: Page, n: number) {
  await page.goto('#/glossaries')
  await expect(page.getByLabel('Glossary name')).toBeVisible()
  for (let i = 0; i < n; i++) {
    await page.getByLabel('Glossary name').fill(`Mine ${i}`)
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(toast(page)).toContainText(`Mine ${i}`)
  }
}

const saved = (page: Page, has: string) =>
  expect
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
    .toContain(has)

// Pretend the browser's storage answers like this.
async function mockStorage(page: Page, state: { persisted: boolean | 'unsupported'; grant?: boolean }) {
  await page.addInitScript(s => {
    const w = window as unknown as { __persisted: boolean }
    w.__persisted = s.persisted === true
    // on the prototype: WebKit can recreate the navigator.storage object, losing changes made to it
    const storage = Object.getPrototypeOf(navigator.storage)
    if (s.persisted === 'unsupported') {
      Object.defineProperty(storage, 'persisted', { value: undefined, configurable: true })
      Object.defineProperty(storage, 'persist', { value: undefined, configurable: true })
      Object.defineProperty(storage, 'estimate', { value: undefined, configurable: true })
      return
    }
    Object.defineProperty(storage, 'persisted', { value: async () => w.__persisted })
    // The browser leaves things as they are when the app asks on its own at start-up; it answers the
    // way this test wants only once the test sets window.__allow, just before pressing the button.
    Object.defineProperty(storage, 'persist', {
      value: async () => {
        if ((window as unknown as { __allow?: boolean }).__allow) w.__persisted = s.grant === true
        return w.__persisted
      },
    })
    Object.defineProperty(storage, 'estimate', { value: async () => ({ usage: 1.5 * 1024 * 1024, quota: 10 * 1024 * 1024 * 1024 }) })
  }, state)
}

test('no reminder for a new visitor or for someone who has only changed a little', async ({ page }) => {
  await page.goto('')
  await expect(page.getByRole('combobox')).toBeVisible()
  await expect(reminder(page)).toHaveCount(0)
  await makeChanges(page, 4)
  await expect(reminder(page)).toHaveCount(0)
})

test('after five changes with no backup, a reminder appears on the search, browse and glossary screens', async ({ page }) => {
  await makeChanges(page, 5)
  await expect(reminder(page)).toContainText('You have made 5 changes and have not made a backup yet.')
  for (const hash of ['#/', '#/browse', '#/glossaries']) {
    await page.goto(hash)
    await expect(reminder(page), hash).toBeVisible()
  }
  for (const hash of ['#/settings', '#/help', '#/about']) {
    await page.goto(hash)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(reminder(page), hash).toHaveCount(0)
  }
})

test('editing terms and deleting glossaries count too', async ({ page }) => {
  await page.goto('#/glossaries')
  await page.getByLabel('Glossary name').fill('Mine')
  await page.getByRole('button', { name: 'Create' }).click()
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Add term to Mine' }).click()
    await page.getByRole('dialog').getByLabel('Term *').fill(`T${i}`)
    await page.getByRole('dialog').getByLabel('Definition *').fill('A term')
    await page.getByRole('dialog').getByRole('button', { name: 'Add term' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  }
  await expect(reminder(page)).toHaveCount(0) // 4 changes so far
  await page.getByRole('button', { name: 'Delete source: Mine' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(reminder(page)).toContainText('5 changes')
})

test('Remind me later hides it, and it stays hidden after a reload', async ({ page }) => {
  await makeChanges(page, 5)
  await reminder(page).getByRole('button', { name: 'Remind me later' }).click()
  await expect(reminder(page)).toHaveCount(0)
  await saved(page, 'reminderDismissedAt')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your glossaries', level: 1 })).toBeVisible()
  await expect(reminder(page)).toHaveCount(0)
})

test('Back up now saves the file, hides the reminder and starts counting again', async ({ page }) => {
  await makeChanges(page, 5)
  const [download] = await Promise.all([page.waitForEvent('download'), reminder(page).getByRole('button', { name: 'Back up now' }).click()])
  expect(download.suggestedFilename()).toMatch(/^termbox-backup-/)
  await expect(reminder(page)).toHaveCount(0)
  await saved(page, 'lastBackup')
  await page.reload()
  await expect(reminder(page)).toHaveCount(0)
  // a recent backup: even many more changes do not bring it back
  await makeChanges(page, 6)
  await expect(reminder(page)).toHaveCount(0)
})

test('the reminder mentions the earlier backup when there was one', async ({ page }) => {
  await page.goto('#/settings')
  await expect(page.getByRole('button', { name: 'Back up library' })).toBeEnabled()
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Back up library' }).click()])
  await saved(page, 'lastBackup')
  // make the backup old, as if it was made a month ago
  await page.evaluate(
    () =>
      new Promise<void>(resolve => {
        const open = indexedDB.open('termbox-web', 1)
        open.onsuccess = () => {
          const store = open.result.transaction('kv', 'readwrite').objectStore('kv')
          const get = store.get('termbox_prefs')
          get.onsuccess = () => {
            store.put({ ...get.result, lastBackup: new Date(Date.now() - 30 * 86400000).toISOString() }, 'termbox_prefs')
            resolve()
          }
        }
      }),
  )
  await page.reload()
  await makeChanges(page, 5)
  await expect(reminder(page)).toContainText('since your last backup')
})

test('storage kept: says so and shows how much is used', async ({ page }) => {
  await mockStorage(page, { persisted: true })
  await page.goto('#/settings')
  await expect(page.getByTestId('storage-state')).toContainText('Kept: the browser has promised')
  await expect(page.getByText('Used: 1.5 MB of 10.0 GB available')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ask the browser to keep it' })).toHaveCount(0)
})

test('storage not promised: warns, and Ask the browser to keep it can succeed', async ({ page }) => {
  await mockStorage(page, { persisted: false, grant: true })
  await page.goto('#/settings')
  await expect(page.getByTestId('storage-state')).toContainText('Not promised')
  await page.evaluate(() => {
    ;(window as unknown as { __allow: boolean }).__allow = true
  })
  await page.getByRole('button', { name: 'Ask the browser to keep it' }).click()
  await expect(page.getByTestId('storage-state')).toContainText('Kept: the browser has promised')
  await expect(page.getByRole('button', { name: 'Ask the browser to keep it' })).toHaveCount(0)
})

test('storage not promised: when the browser says no, the person is told what helps', async ({ page }) => {
  await mockStorage(page, { persisted: false, grant: false })
  await page.goto('#/settings')
  await page.evaluate(() => {
    ;(window as unknown as { __allow: boolean }).__allow = true
  })
  await page.getByRole('button', { name: 'Ask the browser to keep it' }).click()
  await expect(page.getByText('The browser did not agree.')).toBeVisible()
  await expect(page.getByTestId('storage-state')).toContainText('Not promised')
})

test('a browser that cannot say is told so plainly', async ({ page }) => {
  await mockStorage(page, { persisted: 'unsupported' })
  await page.goto('#/settings')
  await expect(page.getByTestId('storage-state')).toContainText('cannot say whether the data will be kept')
  await expect(page.getByText(/^Used:/)).toHaveCount(0)
})

test.describe('Safari', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
  })
  test('is warned that it may clear the data, with the Home Screen advice', async ({ page }) => {
    await page.goto('#/settings')
    await expect(page.getByTestId('safari-note')).toContainText('Safari may delete the data')
    await expect(page.getByTestId('safari-note')).toContainText('Add to Home Screen')
  })
})

test('other browsers do not get the Safari note', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'WebKit is Safari, which does get the note')
  await page.goto('#/settings')
  await expect(page.getByTestId('storage-state')).not.toBeEmpty()
  await expect(page.getByTestId('safari-note')).toHaveCount(0)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 800 } })
  test('the reminder and the storage card fit the screen', async ({ page }) => {
    await makeChanges(page, 5)
    await expect(reminder(page)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await page.goto('#/settings')
    await expect(page.getByTestId('storage-state')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
})

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibility, ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await makeChanges(page, 5)
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme)
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await page.goto('#/settings')
    await expect(page.getByTestId('storage-state')).not.toBeEmpty()
    await page.waitForTimeout(400)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}
