import { test, expect, type Page } from '@playwright/test'

// ─── Seed helpers ─────────────────────────────────────────────────────────────

const SID = 'test-src-1'
const SID2 = 'test-src-2'

const BASE_TERMS = [
  { id: `${SID}_0`, term: 'API', fullForm: 'Application Programming Interface', definition: 'A set of rules for software communication', domain: 'Software', sourceReference: null, aliases: [], sourceId: SID, secured: false },
  { id: `${SID}_1`, term: 'PCR', fullForm: 'Polymerase Chain Reaction', definition: 'A technique used to amplify DNA segments', domain: 'Biology', sourceReference: null, aliases: ['qPCR', 'rt-PCR'], sourceId: SID, secured: false },
  { id: `${SID}_2`, term: 'DNA', fullForm: null, definition: 'Deoxyribonucleic acid — the molecule carrying genetic information', domain: null, sourceReference: null, aliases: [], sourceId: SID, secured: false },
]

const BASE_SOURCE = { id: SID, name: 'Test Glossary', type: 'file', url: null, termCount: 3, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false, author: null, authorUrl: null }
const AUTHORED_SOURCE = { ...BASE_SOURCE, author: 'Jane Doe', authorUrl: 'https://jane.dev' }

async function seedGlossary(page: Page, extraSource = false) {
  await page.addInitScript(({ sid, sid2, source, terms, extra }) => {
    const PFX = '__termbox_'
    const sources = [source, ...(extra ? [{ id: sid2, name: 'Second Glossary', type: 'file', url: null, termCount: 1, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false }] : [])]
    localStorage.setItem(PFX + 'termbox_sources', JSON.stringify(sources))
    localStorage.setItem(PFX + `termbox_terms_${sid}`, JSON.stringify(terms))
    if (extra) {
      localStorage.setItem(PFX + `termbox_terms_${sid2}`, JSON.stringify([
        { id: `${sid2}_0`, term: 'GPU', fullForm: 'Graphics Processing Unit', definition: 'A processor optimised for parallel computation', domain: null, sourceReference: null, aliases: [], sourceId: sid2, secured: false },
      ]))
    }
    localStorage.setItem(PFX + 'termbox_prefs', JSON.stringify({ activeSourceId: sid }))
  }, { sid: SID, sid2: SID2, source: BASE_SOURCE, terms: BASE_TERMS, extra: extraSource })
}

async function openMenu(page: Page) {
  await page.getByTitle('More', { exact: true }).click()
}

async function gotoPopup(page: Page) {
  await page.goto('/popup.html?noinit')
}

// ─── Empty state ──────────────────────────────────────────────────────────────

test.describe('empty state', () => {
  test('shows empty state with add-glossary prompt', async ({ page }) => {
    await gotoPopup(page)
    await expect(page.getByText('Load a CSV glossary or acronym list to get started')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add a glossary' })).toBeVisible()
  })

  test('"Add a glossary" opens Sources view', async ({ page }) => {
    await gotoPopup(page)
    await page.getByRole('button', { name: 'Add a glossary' }).click()
    await expect(page.getByText('Glossaries', { exact: true })).toBeVisible()
  })
})

// ─── Search view ──────────────────────────────────────────────────────────────

test.describe('search', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
  })

  test('shows search input and source subtitle', async ({ page }) => {
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Glossary' })).toHaveValue(SID)
  })

  test('finds a term by name', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('API')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Application Programming Interface')).toBeVisible()
    await expect(page.getByText('A set of rules for software communication')).toBeVisible()
  })

  test('finds a term by prefix', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('po')
    await page.keyboard.press('Enter')
    // PCR has fullForm "Polymerase Chain Reaction" — alias prefix match not triggered here
    // but DNA has "Deoxyribonucleic" — let's search "dn"
    await page.getByPlaceholder('Search terms…').fill('dn')
    await page.keyboard.press('Enter')
    await expect(page.getByText('DNA')).toBeVisible()
  })

  test('searches while typing, without Enter', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').pressSequentially('ap')
    await expect(page.getByText('A set of rules for software communication')).toBeVisible()
    await page.getByPlaceholder('Search terms…').fill('')
    await expect(page.getByText('A set of rules for software communication')).toBeHidden()
  })

  test('changing the search mode updates the results at once', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('amplify')
    await expect(page.getByText(/No results for/)).toBeVisible()
    await page.getByRole('button', { name: 'Definition' }).click()
    await expect(page.getByText('A technique used to amplify DNA segments')).toBeVisible()
    await page.getByRole('button', { name: 'Term', exact: true }).click()
    await expect(page.getByText(/No results for/)).toBeVisible()
  })

  test('one letter finds only an exact term', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('a')
    await expect(page.getByText(/No results for/)).toBeVisible()
  })

  test('shows no-results message for unmatched query', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('xyz')
    await page.keyboard.press('Enter')
    await expect(page.getByText(/No results for/)).toBeVisible()
  })

  test('searches by definition', async ({ page }) => {
    await page.getByRole('button', { name: 'Definition' }).click()
    await page.getByPlaceholder('Search terms…').fill('amplify')
    await page.keyboard.press('Enter')
    await expect(page.getByText('PCR')).toBeVisible()
  })

  test('clicking a result shows yellow highlight', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('API')
    await page.keyboard.press('Enter')
    const defn = page.getByText('A set of rules for software communication')
    await defn.click()
    await expect(defn).toHaveCSS('background', /rgb\(254,\s*249,\s*195\)|#fef9c3/)
    await expect(page.getByText('✓ Copied to clipboard')).toBeVisible()
  })

  test('✕ clear button resets results', async ({ page }) => {
    await page.getByPlaceholder('Search terms…').fill('API')
    await page.keyboard.press('Enter')
    await expect(page.getByText('API')).toBeVisible()
    await page.getByTitle('Clear search').click()
    await expect(page.getByText('API')).not.toBeVisible()
    await expect(page.getByPlaceholder('Search terms…')).toHaveValue('')
  })
})

// ─── Sources view ─────────────────────────────────────────────────────────────

test.describe('sources view', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByTitle('Manage glossaries').click()
    await expect(page.getByText('Glossaries', { exact: true })).toBeVisible()
  })

  test('shows loaded source with term count', async ({ page }) => {
    await expect(page.getByText('Test Glossary')).toBeVisible()
    await expect(page.getByText('3 terms')).toBeVisible()
  })

  test('← back returns to search view', async ({ page }) => {
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
  })

  test('creates a new glossary', async ({ page }) => {
    await page.getByRole('button', { name: '+ New glossary' }).click()
    await page.getByPlaceholder('Glossary name').fill('My Terms')
    await page.keyboard.press('Enter')
    await expect(page.getByText('My Terms')).toBeVisible()
    await expect(page.getByText('0 terms')).toBeVisible()
  })

  test('adds a term and it becomes searchable', async ({ page }) => {
    // Open add-term form for the seeded source
    const sourceRow = page.locator('div').filter({ hasText: /^Test Glossary/ }).first()
    await sourceRow.getByRole('button', { name: 'Actions' }).click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
    await page.getByPlaceholder('Term *').fill('LLM')
    await page.getByPlaceholder('Full form (optional)').fill('Large Language Model')
    await page.getByPlaceholder('Definition *').fill('A neural network trained on vast text data')
    await page.getByRole('button', { name: 'Add term', exact: true }).last().click()
    await page.getByRole('button', { name: 'Close' }).click()
    // Go back and search
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByPlaceholder('Search terms…').fill('LLM')
    await page.keyboard.press('Enter')
    await expect(page.getByText('Large Language Model')).toBeVisible()
  })

  test('shows "All glossaries" toggle when multiple sources loaded', async ({ page }) => {
    // This test needs two sources — re-seed via addInitScript before reload
    await seedGlossary(page, true)  // seeds two sources
    await page.reload()
    await page.getByTitle('Manage glossaries').click()
    await expect(page.getByText('All glossaries')).toBeVisible()
  })
})

// ─── About view ───────────────────────────────────────────────────────────────

test.describe('about view', () => {
  test('opens and shows version and links', async ({ page }) => {
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('About TermBox').click()
    await expect(page.getByText('About')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'TermBox' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'User Guide' })).toBeVisible()
    await expect(page.getByRole('button', { name: "What's New" })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Privacy Policy' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Terms & Conditions' })).toBeVisible()
  })

  test('← back returns to search view', async ({ page }) => {
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('About TermBox').click()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByText('TermBox')).toBeVisible()
    await expect(page.locator('header')).toHaveCSS('background-color', /rgb/)
  })
})

// ─── Browse view ─────────────────────────────────────────────────────────────

test.describe('browse view', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByTitle('Browse all terms A–Z').click()
    await expect(page.getByText('Browse')).toBeVisible()
  })

  test('opens from header Az button', async ({ page }) => {
    await expect(page.getByText('Browse')).toBeVisible()
    await expect(page.getByText('Test Glossary')).toBeVisible()
  })

  test('shows term count in header', async ({ page }) => {
    await expect(page.getByText('3 terms')).toBeVisible()
  })

  test('shows all terms sorted A–Z with letter headers', async ({ page }) => {
    // Terms: API (A), DNA (D), PCR (P) — check via strong headings
    await expect(page.locator('strong', { hasText: /^API$/ })).toBeVisible()
    await expect(page.locator('strong', { hasText: /^DNA$/ })).toBeVisible()
    await expect(page.locator('strong', { hasText: /^PCR$/ })).toBeVisible()
  })

  test('clicking a term shows its definition and copies it', async ({ page }) => {
    await page.locator('strong', { hasText: /^API$/ }).click()
    await expect(page.getByText('A set of rules for software communication')).toBeVisible()
    await expect(page.getByText('✓ Copied to clipboard')).toBeVisible()
  })

  test('clicking a term again collapses aliases/source ref', async ({ page }) => {
    // PCR has aliases — click to expand, click again to collapse
    const pcrBtn = page.locator('button', { has: page.locator('strong', { hasText: /^PCR$/ }) })
    await pcrBtn.click()
    await expect(page.getByText(/Also known as/)).toBeVisible()
    await pcrBtn.click()
    await expect(page.getByText(/Also known as/)).not.toBeVisible()
  })

  test('letter strip lists the letters and jumps to one', async ({ page }) => {
    const strip = page.getByRole('navigation', { name: 'Letters' })
    await expect(strip.getByRole('button')).toHaveText(['A', 'D', 'P'])
    await strip.getByRole('button', { name: 'P', exact: true }).click()
    await expect(strip.getByRole('button', { name: 'P', exact: true })).toHaveAttribute('aria-current', 'true')
  })

  test('← back returns to search view', async ({ page }) => {
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
  })
})

// ─── Dark mode ────────────────────────────────────────────────────────────────

test.describe('dark mode', () => {
  test('toggles dark/light mode', async ({ page }) => {
    await gotoPopup(page)
    const body = page.locator('body')
    // Default is light — background is near-white
    await openMenu(page)
    await page.getByTitle('Dark mode').click()
    await expect(body).toHaveCSS('background-color', 'rgb(17, 24, 39)')
    await openMenu(page)
    await page.getByTitle('Light mode').click()
    await expect(body).toHaveCSS('background-color', 'rgb(249, 250, 251)')
  })
})

// ─── Right-click edit / delete ────────────────────────────────────────────────

test.describe('context menu', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByPlaceholder('Search terms…').fill('DNA')
    await page.keyboard.press('Enter')
    await expect(page.getByText('DNA')).toBeVisible()
  })

  test('right-click shows Edit and Delete options', async ({ page }) => {
    await page.getByText('DNA').click({ button: 'right' })
    await expect(page.getByRole('button', { name: /Edit/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Delete/ })).toBeVisible()
  })

  test('edit updates the term inline', async ({ page }) => {
    await page.getByText('DNA').click({ button: 'right' })
    await page.getByRole('button', { name: /Edit/ }).click()
    const defInput = page.getByPlaceholder('Definition *')
    await defInput.clear()
    await defInput.fill('Updated definition')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Updated definition')).toBeVisible()
  })

  test('delete shows confirmation and removes the term', async ({ page }) => {
    await page.getByText('DNA').click({ button: 'right' })
    await page.getByRole('button', { name: /Delete/ }).click()
    // Confirmation appears
    await expect(page.getByText('Delete this term?')).toBeVisible()
    await page.getByRole('button', { name: 'Delete' }).last().click()
    await expect(page.locator('strong', { hasText: 'DNA' })).not.toBeVisible()
  })
})

// ─── Visible Copy / Edit / Delete actions ─────────────────────────────────────

test.describe('result actions', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByPlaceholder('Search terms…').fill('DNA')
    await page.locator('strong', { hasText: 'DNA' }).click()
  })

  test('an opened result shows Copy, Edit and Delete buttons', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Copy' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible()
  })

  test('Copy puts the definition on the clipboard', async ({ page }) => {
    await page.getByRole('button', { name: 'Copy' }).click()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Deoxyribonucleic acid')
  })

  test('Edit changes the term without right-clicking', async ({ page }) => {
    await page.getByRole('button', { name: 'Edit' }).click()
    const defInput = page.getByPlaceholder('Definition *')
    await defInput.clear()
    await defInput.fill('Changed by button')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Changed by button')).toBeVisible()
  })

  test('Delete asks first, then removes the term', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByText('Delete this term?')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('strong', { hasText: 'DNA' })).toBeVisible()
    await page.getByRole('button', { name: 'Delete' }).click()
    await page.getByRole('button', { name: 'Delete' }).last().click()
    await expect(page.locator('strong', { hasText: 'DNA' })).not.toBeVisible()
  })
})

// ─── PIN protection ───────────────────────────────────────────────────────────

test.describe('PIN protection', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByTitle('Manage glossaries').click()
  })

  test('lock button is visible on each source row', async ({ page }) => {
    await expect(page.getByTitle('Add PIN protection')).toBeVisible()
  })

  test('clicking lock button opens PIN setup modal', async ({ page }) => {
    await page.getByTitle('Add PIN protection').click()
    await expect(page.getByText('Add PIN protection')).toBeVisible()
    await expect(page.getByPlaceholder('Choose a PIN (min 4 chars)')).toBeVisible()
  })

  test('mismatched PINs shows an error', async ({ page }) => {
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('1234')
    await page.getByPlaceholder('Confirm PIN').fill('9999')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByText('PINs do not match')).toBeVisible()
  })

  test('short PIN shows an error', async ({ page }) => {
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('12')
    await page.getByPlaceholder('Confirm PIN').fill('12')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByText('PIN must be at least 4 characters')).toBeVisible()
  })

  test('full setup flow: PIN → recovery key → locked source', async ({ page }) => {
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('test1234')
    await page.getByPlaceholder('Confirm PIN').fill('test1234')
    await page.getByRole('button', { name: 'Next' }).click()

    // Recovery key screen
    await expect(page.getByText('Save your recovery key')).toBeVisible()
    const recoveryBox = page.locator('div[style*="monospace"]').first()
    await expect(recoveryBox).toBeVisible()

    // Acknowledge and finalize
    await page.getByLabel("I've saved this recovery key in a safe place").check()
    await page.getByRole('button', { name: 'Set up PIN protection' }).click({ timeout: 15_000 })

    // After setup the source is secured+unlocked — lock it now to verify locked state
    await page.getByTitle('Secured & unlocked — click to manage').click()
    await page.getByRole('button', { name: /Lock now/ }).click()
    await expect(page.getByTitle('Locked — click to unlock')).toBeVisible()
  })

  test('locked source shows lock screen in search view', async ({ page }) => {
    // Set up PIN
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('test1234')
    await page.getByPlaceholder('Confirm PIN').fill('test1234')
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByLabel("I've saved this recovery key in a safe place").check()
    await page.getByRole('button', { name: 'Set up PIN protection' }).click({ timeout: 15_000 })

    // Lock the source (setup leaves it unlocked in current session)
    await page.getByTitle('Secured & unlocked — click to manage').click()
    await page.getByRole('button', { name: /Lock now/ }).click()

    // Go back to search
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(page.getByText(/is locked/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enter PIN' })).toBeVisible()
  })

  test('wrong PIN shows error', async ({ page }) => {
    // Set up PIN first
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('correct')
    await page.getByPlaceholder('Confirm PIN').fill('correct')
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByLabel("I've saved this recovery key in a safe place").check()
    await page.getByRole('button', { name: 'Set up PIN protection' }).click({ timeout: 15_000 })

    // Lock the source before testing unlock flow
    await page.getByTitle('Secured & unlocked — click to manage').click()
    await page.getByRole('button', { name: /Lock now/ }).click()

    // Try to unlock with wrong PIN
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Enter PIN' }).click()
    await page.getByPlaceholder('PIN').fill('wrongpin')
    await page.getByRole('button', { name: 'Unlock' }).click({ timeout: 15_000 })
    await expect(page.getByText('Incorrect PIN')).toBeVisible()
  })

  test('correct PIN unlocks source and shows search', async ({ page }) => {

    // Set up PIN
    await page.getByTitle('Add PIN protection').click()
    await page.getByPlaceholder('Choose a PIN (min 4 chars)').fill('open1234')
    await page.getByPlaceholder('Confirm PIN').fill('open1234')
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByLabel("I've saved this recovery key in a safe place").check()
    await page.getByRole('button', { name: 'Set up PIN protection' }).click({ timeout: 15_000 })

    // Lock the source before testing unlock flow
    await page.getByTitle('Secured & unlocked — click to manage').click()
    await page.getByRole('button', { name: /Lock now/ }).click()

    // Go to search and unlock
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await page.getByRole('button', { name: 'Enter PIN' }).click()
    await page.getByPlaceholder('PIN').fill('open1234')
    await page.getByRole('button', { name: 'Unlock' }).click({ timeout: 15_000 })

    // Should now be able to search
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
    await page.getByPlaceholder('Search terms…').fill('API')
    await page.keyboard.press('Enter')
    await expect(page.getByText('A set of rules for software communication')).toBeVisible()
  })
})

// ─── Download dropdown ────────────────────────────────────────────────────────

test.describe('glossary Actions menu', () => {
  test.beforeEach(async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByTitle('Manage glossaries').click()
    await expect(page.getByText('Glossaries', { exact: true })).toBeVisible()
  })

  test('the Actions menu lists the glossary actions, with Delete last', async ({ page }) => {
    await page.getByRole('button', { name: 'Actions' }).click()
    await expect(page.getByRole('menuitem')).toHaveText(['Add term', '↓ CSV', '↓ JSON', 'Delete glossary'])
  })

  test('arrow keys move through the menu and Escape closes it and returns focus', async ({ page }) => {
    const opener = page.getByRole('button', { name: 'Actions' })
    await opener.click()
    await expect(page.getByRole('menuitem', { name: 'Add term' })).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(page.getByRole('menuitem', { name: 'Delete glossary' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(opener).toBeFocused()
  })

  test('clicking elsewhere closes the menu', async ({ page }) => {
    await page.getByRole('button', { name: 'Actions' }).click()
    await page.mouse.click(5, 5)
    await expect(page.getByRole('menu')).toHaveCount(0)
  })
})

// ─── Language switcher ────────────────────────────────────────────────────────

test.describe('language switcher', () => {
  test('opens language modal from header', async ({ page }) => {
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('Language').click()
    await expect(page.getByText('Language')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Install from file…' })).toBeVisible()
  })

  test('✕ button closes language modal', async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('Language').click()
    // Close the modal with the ✕ button in the modal header (inside the backdrop div)
    await page.locator('[role="presentation"]').getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByPlaceholder('Search terms…')).toBeVisible()
  })
})

// ─── About Credits section ────────────────────────────────────────────────────

test.describe('about credits', () => {
  test('Credits section is shown when a source has an author', async ({ page }) => {
    await page.addInitScript(({ sid, source, terms }) => {
      const PFX = '__termbox_'
      localStorage.setItem(PFX + 'termbox_sources', JSON.stringify([source]))
      localStorage.setItem(PFX + `termbox_terms_${sid}`, JSON.stringify(terms))
    }, { sid: SID, source: AUTHORED_SOURCE, terms: BASE_TERMS })
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('About TermBox').click()
    await expect(page.getByText('Credits')).toBeVisible()
    await expect(page.getByText('Jane Doe')).toBeVisible()
  })

  test('Credits section is hidden when no source has an author', async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await openMenu(page)
    await page.getByTitle('About TermBox').click()
    await expect(page.getByText('Credits')).not.toBeVisible()
  })
})

test.describe('term ids', () => {
  test('adding a term after deleting one does not reuse an id', async ({ page }) => {
    await seedGlossary(page)
    await gotoPopup(page)
    await page.getByPlaceholder('Search terms…').fill('API')
    await page.keyboard.press('Enter')
    await page.locator('strong', { hasText: 'API' }).click({ button: 'right' })
    await page.getByRole('button', { name: /Delete/ }).click()
    await page.getByRole('button', { name: 'Delete' }).last().click()
    await expect(page.locator('strong', { hasText: 'API' })).not.toBeVisible()

    await page.getByTitle('Manage glossaries').click()
    const sourceRow = page.locator('div').filter({ hasText: /^Test Glossary/ }).first()
    await sourceRow.getByRole('button', { name: 'Actions' }).click()
    await page.getByRole('menuitem', { name: 'Add term' }).click()
    await page.getByPlaceholder('Term *').fill('LLM')
    await page.getByPlaceholder('Definition *').fill('A language model')
    await page.getByRole('button', { name: 'Add term' }).last().click()

    const ids = () => page.evaluate(id => (JSON.parse(localStorage.getItem(`__termbox_termbox_terms_${id}`) ?? '[]') as { id: string }[]).map(t => t.id), SID)
    await expect.poll(async () => (await ids()).length).toBe(3)
    expect(new Set(await ids()).size).toBe(3)
  })
})

// ─── Dark mode follows the system until chosen ────────────────────────────────

test.describe('system theme', () => {
  test('starts dark when the system is dark, and the choice sticks', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await seedGlossary(page)
    await gotoPopup(page)
    await openMenu(page)
    await expect(page.getByTitle('Light mode')).toBeVisible()
    await page.getByTitle('Light mode').click()
    await page.reload()
    await openMenu(page)
    await expect(page.getByTitle('Dark mode')).toBeVisible()
  })
})

// ─── Browse of a very large glossary ─────────────────────────────────────────

test('browse of a big glossary draws only the terms near the screen, and letters still jump', async ({ page }) => {
  await page.addInitScript(({ sid, source }) => {
    const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    const terms = Array.from({ length: 6000 }, (_, i) => ({
      id: `${sid}_${i}`, term: `${L[i % 26]}${i}`, fullForm: null, definition: `Definition ${i}`,
      domain: null, sourceReference: null, aliases: [], sourceId: sid, secured: false,
    }))
    const P = '__termbox_'
    localStorage.setItem(`${P}termbox_sources`, JSON.stringify([{ ...source, termCount: terms.length }]))
    localStorage.setItem(`${P}termbox_terms_${sid}`, JSON.stringify(terms))
    localStorage.setItem(`${P}termbox_prefs`, JSON.stringify({ activeSourceId: sid }))
  }, { sid: SID, source: BASE_SOURCE })
  await gotoPopup(page)
  await page.getByTitle('Browse all terms A–Z').click()
  await expect(page.getByText('6,000 terms').or(page.getByText('6000 terms'))).toBeVisible()
  // not one button per term
  expect(await page.locator('strong').count()).toBeLessThan(1500)
  await page.getByRole('navigation', { name: 'Letters' }).getByRole('button', { name: 'Z', exact: true }).click()
  const headingTop = await page.waitForFunction(() => {
    const h = document.querySelector('[data-letter-head="Z"]') as HTMLElement | null
    const box = document.querySelector('[data-letter-head]')?.parentElement as HTMLElement | null
    return h && box && Math.abs(h.getBoundingClientRect().top - box.getBoundingClientRect().top) < 40
  })
  expect(headingTop).toBeTruthy()
  await expect(page.locator('strong', { hasText: /^Z\d+$/ }).first()).toBeVisible()
  expect(await page.locator('strong').count()).toBeLessThan(1500)
})
