import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

// Focus when the popup opens, failed saves, long words, page language and colour contrast.

const A = 'fix-a'
const B = 'fix-b'
const src = (id: string, name: string, extra: object = {}) => ({ id, name, type: 'file', url: null, termCount: 1, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null, ...extra })
const term = (id: string, t: string) => ({ id: `${id}_0`, term: t, fullForm: null, definition: `${t} means something`, domain: null, sourceReference: null, aliases: [], sourceId: id })

async function open(page: Page, opts: { second?: boolean; locked?: boolean; extra?: Record<string, string>; active?: string; dark?: boolean; prefs?: object } = {}) {
  await page.emulateMedia({ colorScheme: opts.dark ? 'dark' : 'light' })
  await page.addInitScript(({ opts, A, B, sources, terms }) => {
    const P = '__termbox_'
    const list = opts.second ? sources : [sources[0]]
    if (opts.locked) list[1] = { ...list[1], secured: true }
    localStorage.setItem(`${P}termbox_sources`, JSON.stringify(list))
    for (const [id, t] of Object.entries(terms)) localStorage.setItem(`${P}termbox_terms_${id}`, JSON.stringify(t))
    localStorage.setItem(`${P}termbox_prefs`, JSON.stringify({ activeSourceId: opts.active ?? A, ...(opts.prefs ?? {}) }))
    for (const [k, v] of Object.entries(opts.extra ?? {})) localStorage.setItem(k, v)
    void B
  }, { opts, A, B, sources: [src(A, 'Alpha'), src(B, 'Beta')], terms: { [A]: [term(A, 'API')], [B]: [term(B, 'APIX')] } })
  await page.goto('/popup.html?noinit')
}

const box = (page: Page) => page.getByPlaceholder('Search terms…')

test('the search box has focus when the popup opens, so typing goes straight into it', async ({ page }) => {
  await open(page)
  await expect(box(page)).toBeFocused()
  await page.keyboard.type('api')
  await expect(box(page)).toHaveValue('api')
})

test('a remembered search is selected, so typing replaces it', async ({ page }) => {
  await open(page, { extra: { lastQuery: 'ci' } })
  await expect(box(page)).toHaveValue('ci')
  await expect(box(page)).toBeFocused()
  await page.keyboard.type('api')
  await expect(box(page)).toHaveValue('api')
})

test('a long word with no spaces stays inside the popup in "No results"', async ({ page }) => {
  await open(page)
  await box(page).fill('x'.repeat(120))
  const msg = page.getByRole('status').filter({ hasText: 'No results' })
  await expect(msg).toBeVisible()
  const [scroll, client] = await msg.evaluate(e => [e.scrollWidth, e.clientWidth])
  expect(scroll).toBeLessThanOrEqual(client)
})

test('the page language follows the chosen language', async ({ page }) => {
  await open(page)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.evaluate(() => localStorage.setItem('pref_locale', JSON.stringify('de')))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test.describe('when the storage is full', () => {
  const full = (page: Page) => page.evaluate(() => localStorage.setItem('__termbox_fail_writes', '1'))

  test('adding a term says so and does not pretend it worked', async ({ page }) => {
    await open(page)
    await box(page).waitFor()
    await page.getByTitle(/Manage glossaries/).click()
    await page.getByRole('button', { name: 'Actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
    await page.getByPlaceholder(/Term/).first().fill('NEWTERM')
    await page.getByPlaceholder(/Definition/).first().fill('should not be saved')
    await full(page)
    await page.getByRole('button', { name: 'Add term', exact: true }).last().click()
    await expect(page.getByRole('alert')).toContainText('Not enough storage space')
  })

  test('importing a file shows the message and leaves no empty glossary behind', async ({ page }) => {
    await open(page)
    await box(page).waitFor()
    await page.getByTitle(/Manage glossaries/).click()
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('__termbox_termbox_sources') ?? '[]').length)
    await full(page)
    await page.locator('input[type=file]').setInputFiles({ name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.from('term,definition\nABC,Alphabet\n') })
    await expect(page.getByText('Not enough storage space').first()).toBeVisible()
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('__termbox_termbox_sources') ?? '[]').length)
    expect(after).toBe(before)
  })
})

for (const dark of [false, true]) {
  test.describe(dark ? 'dark, two glossaries and one locked' : 'light, two glossaries and one locked', () => {
    const axe = async (page: Page) =>
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).slice(0, 2).join(' | ')}`)

    test('search results with a glossary badge have no violations', async ({ page }) => {
      await open(page, { second: true, active: 'all', dark })
      await box(page).fill('api')
      await expect(page.locator('li').nth(1)).toBeVisible()
      expect(await axe(page)).toEqual([])
    })

    test('the glossaries list with a locked glossary has no violations', async ({ page }) => {
      await open(page, { second: true, locked: true, dark })
      await box(page).waitFor()
      await page.getByTitle(/Manage glossaries/).click()
      await expect(page.getByTitle('Locked — click to unlock')).toBeVisible()
      expect(await axe(page)).toEqual([])
    })
  })
}

test.describe('the glossary picker above the search box', () => {
  const picker = (page: Page) => page.getByRole('combobox', { name: 'Glossary' })

  test('lists the glossaries, All glossaries and a way to manage them', async ({ page }) => {
    await open(page, { second: true })
    await expect(picker(page)).toHaveValue(A)
    await expect(picker(page).locator('option')).toHaveText(['All glossaries (2)', 'Alpha', 'Beta', 'Manage glossaries…'])
  })

  test('choosing a glossary searches it straight away, without leaving the screen', async ({ page }) => {
    await open(page, { second: true })
    await box(page).fill('apix')
    await expect(page.getByText('No results')).toBeVisible() // Alpha has no APIX
    await picker(page).selectOption(B)
    await expect(picker(page)).toHaveValue(B)
    await expect(page.locator('li').first()).toContainText('APIX')
    await expect(box(page)).toHaveValue('apix')
  })

  test('All glossaries searches both, and the choice is remembered', async ({ page }) => {
    await open(page, { second: true })
    await picker(page).selectOption('all')
    await box(page).fill('api')
    await expect(page.locator('li')).toHaveCount(2)
    // saved like any other choice of glossary (the test page seeds its own start-up state, so read the store)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('__termbox_termbox_prefs') ?? '{}').activeSourceId)).toBe('all')
  })

  test('the last entry opens the Glossaries screen and leaves the choice alone', async ({ page }) => {
    await open(page, { second: true })
    await picker(page).selectOption('__manage')
    await expect(page.getByRole('heading', { level: 1, name: 'Glossaries' })).toBeFocused()
  })

  test('a single glossary has no All glossaries entry', async ({ page }) => {
    await open(page)
    await expect(picker(page).locator('option')).toHaveText(['Alpha', 'Manage glossaries…'])
  })
})

test('the definition of a new term can have several lines', async ({ page }) => {
  await open(page)
  await page.getByTitle(/Manage glossaries/).click()
  await page.getByRole('button', { name: 'Actions' }).first().click()
  await page.getByRole('menuitem', { name: 'Add term' }).click()
  await page.getByPlaceholder(/Term/).first().fill('MULTI')
  const def = page.getByPlaceholder(/Definition/).first()
  expect(await def.evaluate(e => e.tagName)).toBe('TEXTAREA')
  await def.fill('first line')
  await page.keyboard.press('Enter')
  await page.keyboard.type('second line')
  await expect(def).toHaveValue('first line\nsecond line')
  await page.keyboard.press('Control+Enter')
  await expect(page.getByPlaceholder(/Term/).first()).toHaveValue('')
})

test('with more matches than shown, the result line says how many exist', async ({ page }) => {
  await page.addInitScript(() => {
    const many = Array.from({ length: 25 }, (_, i) => ({ id: `fix-a_${i}`, term: `Widget ${i}`, fullForm: null, definition: `thing ${i}`, domain: null, sourceReference: null, aliases: [], sourceId: 'fix-a' }))
    localStorage.setItem('__termbox_termbox_sources', JSON.stringify([{ id: 'fix-a', name: 'Alpha', type: 'file', url: null, termCount: 25, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null }]))
    localStorage.setItem('__termbox_termbox_terms_fix-a', JSON.stringify(many))
    localStorage.setItem('__termbox_termbox_prefs', JSON.stringify({ activeSourceId: 'fix-a' }))
  })
  await page.goto('/popup.html?noinit')
  await box(page).fill('widget')
  await expect(page.getByRole('status').filter({ hasText: 'Results: 10 / 25' })).toBeVisible()
  await page.getByRole('button', { name: 'Show more' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Results: 20 / 25' })).toBeVisible()
  await page.getByRole('button', { name: 'Show more' }).click()
  await expect(page.getByRole('status').filter({ hasText: /^Results: 25$/ })).toBeVisible()
})

test('About shows the key that opens TermBox', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('button', { name: 'About' }).click()
  await expect(page.getByText('Open with')).toBeVisible()
  await expect(page.getByText('Ctrl+Shift+K')).toBeVisible()
})

test('a glossary saved by an older version as a web address has no Refresh, and the extension asks for no website access', async ({ page }) => {
  await open(page, { second: true })
  await page.evaluate(() => {
    const k = '__termbox_termbox_sources'
    const list = JSON.parse(localStorage.getItem(k) ?? '[]')
    list[0] = { ...list[0], type: 'url', url: 'https://example.com/g.csv', autoRefresh: true }
    localStorage.setItem(k, JSON.stringify(list))
  })
  await page.reload()
  await page.getByTitle(/Manage glossaries/).click()
  await page.getByRole('button', { name: 'Actions' }).first().click()
  await expect(page.getByRole('menuitem')).toHaveText(['Add term', '↓ CSV', '↓ JSON', 'Delete glossary'])
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.json', import.meta.url), 'utf8'))
  expect(manifest.optional_host_permissions).toBeUndefined()
  expect(manifest.host_permissions).toBeUndefined()
  expect(manifest.permissions).toEqual(['storage'])
})

test.describe('copy when opening a result (setting)', () => {
  const readClip = (page: Page) => page.evaluate(() => navigator.clipboard.readText())

  test('is on by default: opening a result copies it', async ({ page }) => {
    await open(page)
    await page.evaluate(() => navigator.clipboard.writeText('before'))
    await box(page).fill('api')
    await page.locator('li').first().click()
    await expect.poll(() => readClip(page)).toBe('API means something')
  })

  test('turned off in the menu: opening a result does not copy, the Copy button still does', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'More', exact: true }).click()
    const sw = page.getByRole('switch', { name: /Copy when opening a result/ })
    await expect(sw).toHaveAttribute('aria-checked', 'true')
    await sw.click()
    await expect(sw).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('Escape')
    await page.evaluate(() => navigator.clipboard.writeText('before'))
    await box(page).fill('api')
    await page.locator('li').first().click()
    await expect(page.getByRole('button', { name: /^Copy/ })).toBeVisible()
    expect(await readClip(page)).toBe('before')
    await page.getByRole('button', { name: /^Copy/ }).click()
    await expect.poll(() => readClip(page)).toBe('API means something')
  })

  test('the choice is remembered', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'More', exact: true }).click()
    await page.getByRole('switch', { name: /Copy when opening a result/ }).click()
    await page.reload()
    await page.getByRole('button', { name: 'More', exact: true }).click()
    await expect(page.getByRole('switch', { name: /Copy when opening a result/ })).toHaveAttribute('aria-checked', 'false')
  })
})

test('the lock time can be chosen in the menu and is remembered', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'More', exact: true }).click()
  const pick = page.getByLabel('Lock after no use')
  await expect(pick).toHaveValue('15')
  await expect(pick.locator('option')).toHaveText(['1 min', '5 min', '15 min', '30 min', 'Never'])
  await pick.selectOption('5')
  await page.reload()
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await expect(page.getByLabel('Lock after no use')).toHaveValue('5')
})

test.describe('backup and restore on the Glossaries screen', () => {
  async function backup(page: Page) {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Back up library' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^termbox-backup-\d{4}-\d{2}-\d{2}\.json$/)
    return (await import('node:fs')).readFileSync((await file.path()) as string, 'utf8')
  }

  test('a backup file restores a deleted glossary, with its terms, and says what it did', async ({ page }) => {
    await open(page, { second: true })
    await page.getByTitle(/Manage glossaries/).click()
    const text = await backup(page)
    expect(text).toContain('APIX')
    await page.getByRole('button', { name: 'Actions' }).nth(1).click()
    await page.getByRole('menuitem', { name: 'Delete glossary' }).click()
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    await expect(page.getByText('Beta')).toHaveCount(0)
    await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) })
    await expect(page.getByRole('status').filter({ hasText: 'Added: 1 · Already here: 1' })).toBeVisible()
    await expect(page.getByText('Beta')).toBeVisible()
  })

  test('"Restore from backup" with a file that is not a backup says so', async ({ page }) => {
    await open(page)
    await page.getByTitle(/Manage glossaries/).click()
    await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"termbox-backup","version":9}') })
    await expect(page.getByText('This is not a TermBox backup.')).toBeVisible()
  })

  test('the Backup section is reachable by keyboard and has a heading', async ({ page }) => {
    await open(page)
    await page.getByTitle(/Manage glossaries/).click()
    await expect(page.getByRole('heading', { level: 2, name: 'Backup' })).toBeVisible()
    await page.getByRole('button', { name: 'Back up library' }).focus()
    await expect(page.getByRole('button', { name: 'Back up library' })).toBeFocused()
  })
})

test.describe('the backup reminder and the last backup date', () => {
  const reminder = (page: Page) => page.getByRole('region', { name: 'Back up your glossaries' })
  const prefs = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('__termbox_termbox_prefs') ?? '{}'))

  test('stays quiet after a few changes, and shows after five', async ({ page }) => {
    await open(page, { prefs: { changesSinceBackup: 4 } })
    await expect(box(page)).toBeVisible()
    await expect(reminder(page)).toHaveCount(0)
    await page.getByTitle(/Manage glossaries/).click()
    await page.getByRole('button', { name: /New glossary/ }).click()
    await page.getByRole('textbox').fill('Fresh')
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(reminder(page)).toContainText('You have made 5 changes and have not made a backup yet')
  })

  test('"Remind me later" hides it, also after the popup is opened again', async ({ page }) => {
    await open(page, { prefs: { changesSinceBackup: 7 } })
    await expect(reminder(page)).toBeVisible()
    await reminder(page).getByRole('button', { name: 'Remind me later' }).click()
    await expect(reminder(page)).toHaveCount(0)
    expect((await prefs(page)).reminderDismissedAt).toBeTruthy()
    await page.getByTitle(/Manage glossaries/).click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(box(page)).toBeVisible()
    await expect(reminder(page)).toHaveCount(0)
  })

  test('"Back up now" saves the file, counts from zero and shows the date on the Glossaries screen', async ({ page }) => {
    await open(page, { prefs: { changesSinceBackup: 7 } })
    const download = page.waitForEvent('download')
    await reminder(page).getByRole('button', { name: 'Back up now' }).click()
    expect((await download).suggestedFilename()).toMatch(/^termbox-backup-/)
    await expect(reminder(page)).toHaveCount(0)
    const saved = await prefs(page)
    expect(saved.changesSinceBackup).toBe(0)
    expect(saved.lastBackup).toBeTruthy()
    expect(saved.activeSourceId).toBe(A) // the other choices stay
    await page.getByTitle(/Manage glossaries/).click()
    await expect(page.getByText(/^Last backup: /)).toBeVisible()
  })

  test('the Glossaries screen says when no backup was made', async ({ page }) => {
    await open(page)
    await page.getByTitle(/Manage glossaries/).click()
    await expect(page.getByText('You have not made a backup yet.')).toBeVisible()
  })

  for (const dark of [false, true]) {
    test(`the reminder has no accessibility violations (${dark ? 'dark' : 'light'})`, async ({ page }) => {
      await open(page, { prefs: { changesSinceBackup: 7 }, dark })
      await expect(reminder(page)).toBeVisible()
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations).toEqual([])
    })
  }
})

test.describe('editing a term in the result list', () => {
  async function startEdit(page: Page) {
    await box(page).fill('api')
    const edit = page.getByRole('button', { name: 'Edit', exact: true })
    if (!(await edit.isVisible())) await page.getByText(/means something|Changed|Never/).first().click() // an opened result stays open
    await edit.click()
    return page.getByRole('dialog', { name: 'Edit' })
  }

  test('More fields change other names, domain and source reference; a search finds the term by its other name', async ({ page }) => {
    await open(page)
    const dialog = await startEdit(page)
    await expect(dialog.getByPlaceholder('Other names (separate with ;)')).toHaveCount(0)
    await dialog.getByRole('button', { name: /More fields/ }).click()
    await dialog.getByPlaceholder('Other names (separate with ;)').fill('gadget; gizmo')
    await dialog.getByPlaceholder('Domain (optional)').fill('Hardware')
    await dialog.getByPlaceholder('Source reference (optional)').fill('Manual p. 4')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toHaveCount(0)
    await box(page).fill('gizmo')
    await expect(page.getByText('API means something')).toBeVisible()
    const again = await startEdit(page)
    await expect(again.getByPlaceholder('Other names (separate with ;)')).toHaveValue('gadget; gizmo') // opens with More fields shown
    await expect(again.getByPlaceholder('Domain (optional)')).toHaveValue('Hardware')
  })

  test('changing only the basic fields keeps the other names', async ({ page }) => {
    await open(page, { extra: {} })
    await page.addInitScript(() => {
      const k = '__termbox_termbox_terms_fix-a'
      if (!localStorage.getItem(`${k}_seeded`)) {
        const t = JSON.parse(localStorage.getItem(k) ?? '[]')
        t[0].aliases = ['interface']
        localStorage.setItem(k, JSON.stringify(t))
        localStorage.setItem(`${k}_seeded`, '1')
      }
    })
    await page.reload()
    const dialog = await startEdit(page)
    await dialog.getByPlaceholder('Definition *').fill('Changed text')
    await dialog.getByRole('button', { name: 'Save' }).click()
    await box(page).fill('interface')
    await expect(page.getByText('Changed text')).toBeVisible()
  })

  test('Cancel leaves the term as it was, and a failed save keeps what was typed', async ({ page }) => {
    await open(page)
    let dialog = await startEdit(page)
    await dialog.getByPlaceholder('Definition *').fill('Never saved')
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByText('Never saved')).toHaveCount(0)
    dialog = await startEdit(page)
    await dialog.getByPlaceholder('Definition *').fill('Not saved either')
    await page.evaluate(() => localStorage.setItem('__termbox_fail_writes', '1'))
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog.getByRole('alert')).toBeVisible()
    await expect(dialog.getByPlaceholder('Definition *')).toHaveValue('Not saved either')
  })
})

test.describe('the add-term dialog', () => {
  const full = (page: Page) => page.evaluate(() => localStorage.setItem('__termbox_fail_writes', '1'))
  async function openDialog(page: Page) {
    await open(page, { second: true })
    await page.getByTitle(/Manage glossaries/).click()
    await page.getByRole('button', { name: 'Actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
    return page.getByRole('dialog', { name: 'Add term' })
  }

  test('is a dialog: focus goes to Term, the list stays full size behind it, Escape closes and returns focus', async ({ page }) => {
    const dialog = await openDialog(page)
    await expect(dialog.getByPlaceholder(/Term/)).toBeFocused()
    await expect(page.getByText('Alpha').first()).toBeVisible()
    await expect(page.getByText('Beta').first()).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Actions' }).first()).toBeFocused()
  })

  test('stays open after a term so several can be added in a row', async ({ page }) => {
    const dialog = await openDialog(page)
    for (const [term, def] of [['ONE', 'first'], ['TWO', 'second']] as const) {
      await dialog.getByPlaceholder(/Term/).fill(term)
      await dialog.getByPlaceholder(/Definition/).fill(def)
      await dialog.getByRole('button', { name: 'Add term', exact: true }).click()
      await expect(dialog.getByPlaceholder(/Term/)).toHaveValue('')
      await expect(dialog.getByPlaceholder(/Term/)).toBeFocused()
    }
    await expect(dialog.getByRole('status')).toHaveText('✓ 2')
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByText('3 terms').first()).toBeVisible()
  })

  test('"More fields" adds aliases, domain and source reference, and search finds the term by its alias', async ({ page }) => {
    const dialog = await openDialog(page)
    await expect(dialog.getByPlaceholder(/Other names/)).toHaveCount(0)
    const more = dialog.getByRole('button', { name: /More fields/ })
    await expect(more).toHaveAttribute('aria-expanded', 'false')
    await more.click()
    await expect(more).toHaveAttribute('aria-expanded', 'true')
    await dialog.getByPlaceholder(/Term/).fill('Widget')
    await dialog.getByPlaceholder(/Definition/).fill('A small device')
    await dialog.getByPlaceholder(/Other names/).fill('gadget; gizmo')
    await dialog.getByPlaceholder(/Domain/).fill('Hardware')
    await dialog.getByPlaceholder(/Source reference/).fill('Manual p. 4')
    await dialog.getByRole('button', { name: 'Add term', exact: true }).click()
    await dialog.getByRole('button', { name: 'Close' }).click()
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('__termbox_termbox_terms_fix-a') ?? '[]'))
    expect(saved.at(-1)).toMatchObject({ term: 'Widget', aliases: ['gadget', 'gizmo'], domain: 'Hardware', sourceReference: 'Manual p. 4' })
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await box(page).fill('gizmo')
    await expect(page.locator('li').first()).toContainText('Widget')
  })

  test('a failed save is shown inside the dialog and keeps what was typed', async ({ page }) => {
    const dialog = await openDialog(page)
    await full(page)
    await dialog.getByPlaceholder(/Term/).fill('KEEP')
    await dialog.getByPlaceholder(/Definition/).fill('stays')
    await dialog.getByRole('button', { name: 'Add term', exact: true }).click()
    await expect(dialog.getByRole('alert')).toContainText(/storage|save/i)
    await expect(dialog.getByPlaceholder(/Term/)).toHaveValue('KEEP')
  })
})

test('a 100-character query with spaces is kept whole, finds nothing, and the popup does not scroll sideways', async ({ page }) => {
  await open(page)
  const q = 'what is the difference between a vector database and a plain search index for storing embeddings okay'.slice(0, 100)
  expect(q).toHaveLength(100)
  await box(page).fill(q)
  await expect(box(page)).toHaveValue(q)
  const msg = page.getByRole('status').filter({ hasText: 'No results' })
  await expect(msg).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  const [scroll, client] = await msg.evaluate(e => [e.scrollWidth, e.clientWidth])
  expect(scroll).toBeLessThanOrEqual(client)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('lastQuery'))).toBe(q) // saved once typing pauses
  await page.reload()
  await expect(box(page)).toHaveValue(q) // the remembered search is not cut
})
