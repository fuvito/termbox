# TermBox browser extension — evaluation: bugs, enhancements, UI/UX

Written 2026-12-10, as a companion to `WEB-EVALUATION-2026-12-10.md`. Scope: **the browser extension only** (`apps/extension`, version 1.1.0: Chrome, Edge, Firefox and Safari builds share one popup). The iPhone app and Android are for a later pass. The goals are the same as for the web: consistency and clarity first, then a more modern look, plus bugs. This is a first pass: it has **not had a second review yet**, so treat every finding as "one person's reading" until it has.

## How this was done, and its limits

- Ran the popup page on the dev server (`npm run serve` in `apps/extension`, Chromium, with the built-in storage mock) and took screenshots of: search (idle, results, an opened result, dark), the ⋯ menu, Glossaries (two glossaries and the five built-in ones), the add-term form, the delete confirmation, the PIN dialog, Browse A–Z, About, the Language dialog, the 700 × 550 popup, and text size 17. Default popup size is 360 × 420.
- Read all of `src/popup.tsx` (2,254 lines), `storage.ts`, `background.ts`, `importer.ts` and `importer.html`, `popup.html`, `public/manifest.json`, the shared tokens (`packages/core/src/tokens.ts`) and the English strings.
- Probed with scripts: focus and keyboard order, dialog behaviour, overflow with a 120-character word, text size 17, the Search screen in 9 of the 11 other languages, and the contrast of every colour pair in the shared palette (calculated).
- Ran `npm test` in `apps/extension`: 53 unit tests pass.
- Read `docs/EVALUATION-2026-12-06.md`, `docs/IMPROVEMENTS.md`, `docs/CWS-CHECKLIST.md` and the changelog so this does not repeat work that was already done. Most of the 2026-12-06 items (live search, accent-insensitive matching, "Show more", visible Copy / Edit / Delete, contrast, focus ring in Search, dark mode following the system) are in 1.1.0 and I saw them working; I did not re-test each one.
- Items marked **verified** were reproduced; **(code reading)** were read but not run.
- **Not done:**
  - The extension installed in a real browser. The popup page runs on a dev server with a mock for `chrome.storage`, so popup sizing by the browser, `chrome.storage.session`, the real quota, the permissions prompt and the toolbar behaviour are untested.
  - Safari and Firefox (the Firefox importer window in particular).
  - VoiceOver, NVDA and JAWS.
  - The full PIN flows (set up, recovery, forgot PIN) beyond opening the dialog.
  - Large glossaries.
  - The Playwright suite (49 tests) and `npm run check`.
  - The Search screen in Vietnamese and Chinese, and every other screen in languages other than English.
  - The store listings and screenshots.
- The screenshots were saved to a temporary folder, not the repository. Say if you want them added to `docs/`.

## Summary

The popup is in good shape. It is clean and consistent, the same header and back button appear on every screen, live search and highlighting work, dark mode is tidy, and nothing overflowed at text size 17 or in the nine languages checked. The problems are specific: **the search box is not focused when the popup opens** (the most visible one, since the popup is for typing straight away), **storage write errors are ignored**, the **dialogs do not manage focus**, a **long search word is cut off**, a few **contrast and language-tag gaps**, and a Glossaries screen whose icon-only rows and dropdown-looking glossary button are the main clarity problems. There is also leftover code for a feature that is switched off (Add from URL).

**Priority:** P1 = fix soon (wrong or broken) · P2 = should fix · P3 = polish. **Effort:** S = up to a day · M = a few days.

---

## 1. Bugs

| ID | Pri | Where | Problem | Evidence | Fix | Effort |
|---|---|---|---|---|---|---|
| X1 | P1 | Search, every open | **The search box is not focused when the popup opens.** Typing "api" straight after opening leaves the box empty. Cause: `SearchView` is first drawn with no glossaries (they load a moment later), so the empty state is shown and the box does not exist yet; the focus effect in `popup.tsx` (`useEffect(() => { inputRef.current?.focus() }, [])`) runs once, at that moment, and never again. When a last search was remembered, the text comes back with the cursor at the end and **not selected**, so typing adds to it ("ci" + "api" gives "ci") | **verified** on the dev server (first open, and with a remembered search). The real popup loads the same way, but it is not run in a browser here | Focus the box when it appears (depend on `noSources` and `activeIsLocked`), and select the remembered text so typing replaces it. Add a test: open, type, expect the text in the box | S |
| X2 | P1 | Every save | **Storage write errors are ignored.** `storageSet` resolves whatever happens (`chrome.storage.local.set(…, resolve)`) and never reads `chrome.runtime.lastError`. When the quota is full, an import "succeeds": `importFileContent` saves the glossary entry first and the terms second, so a failed second write leaves a glossary that says "N terms" and finds none. The manifest has no `unlimitedStorage`, so the limit is about 10 MB in current Chrome (5 MB in Chrome 102 to 113, the declared minimum). The web version was tested with 50,000 terms; the extension was not | **(code reading)**; the quota was not reached | Reject on `lastError`, show the message, and save the terms before the glossary entry (or remove the entry again on failure). Decide whether to add `unlimitedStorage` (one more permission to explain to the stores) or warn when a file is large. Test with a mocked failing `set` | S–M |
| X3 | P2 | Language and PIN dialogs | **Dialogs do not manage focus.** Opening Language leaves focus on the page behind (`document.activeElement` is `BODY`), **Escape does not close it** (the key handler is on the dialog, and no key reaches it), and Tab leaves the dialog after a few presses (20 presses ended outside it), although it says `aria-modal`. The PIN dialog does focus its first field, but Tab also leaves it after a few presses. A keyboard or screen reader user can reach the page behind and cannot tell | **verified** (language: Escape and 20 Tab presses; PIN: 8 Tab presses) | Move focus into the dialog when it opens, keep it inside (or use `<dialog>` with `showModal()`), close on Escape from anywhere, and give focus back to the button that opened it. One small shared dialog helper fixes Language, PIN and the importer | S–M |
| X4 | P2 | All screens | **Changing screen drops focus and announces nothing.** After pressing Glossaries, focus is on `BODY`; Browse and About go through the same code. Screen readers are not told the screen changed, and keyboard users start from the top of the page. Only the return to Search recovers, because the search box is drawn again and the focus effect runs | **verified** (Glossaries; the others by code reading) | On each screen change, move focus to the header title (`tabIndex={-1}`), the same fix as N1 in the web evaluation. Give the popup a document title per screen if the browser shows it | S |
| X5 | P2 | Search | **A long word with no spaces is cut off in "No results for …".** With 120 characters the message is 879 px wide in a 360 px popup. The popup hides the overflow instead of scrolling (nothing moves sideways, unlike the web, W1), so the end of the word, and the closing quote, are simply not visible | **verified** (screenshot, `scrollWidth` 879 against 360) | `overflow-wrap: anywhere` on the message, or quote only the first 40 characters and "…" | S |
| X6 | P2 | All screens | **The page language never changes.** `popup.html` has `<html lang="en">` and nothing sets it, so in German, Japanese or any other language a screen reader uses English pronunciation. Checked in 9 languages | **verified** (`document.documentElement.lang` stays `en`) | Set `document.documentElement.lang` when the language changes. Custom language packs may later need a direction too (see the web evaluation, N6) | S |
| X7 | P2 | Results, Glossaries | **Two text and icon colours are below the contrast rules.** The glossary badge on results (`muted` text on `border`) is **3.90:1 in light and 4.06:1 in dark**, at 11 px; the minimum is 4.5:1. It only appears when more than one glossary exists, and the axe tests use one glossary, so no test sees it. The orange "locked" icon is **2.80:1** on white (3:1 is the minimum for icons that carry meaning) and the green "unlocked" one 3.30:1 | calculated from `tokens.ts`; **verified** the badge only shows with several glossaries | Give the badge a darker text colour (or a lighter background); darker orange. Add an axe test with two glossaries and one locked | S |
| X8 | P3 | Glossaries, PIN, Language, add-term | **No visible keyboard focus on text fields outside Search.** The focus ring (`outline` plus a 3 px halo) is defined in a `<style>` block inside `SearchView`, so other screens use the browser default for buttons (fine, checked) but their inputs have `outline: none` and nothing replaces it (add-term form, new-glossary name, PIN fields, language-pack name). The 2026-12-06 evaluation (B10) fixed Search only | **(code reading)**; buttons verified | Move the focus styles to `popup.html` (or one shared `<style>`) so every screen has them | S |
| X9 | P3 | Firefox | **The import window is English only, light only and unstyled.** `importer.html` is the small window Firefox needs for choosing a file: fixed English text ("Import Glossary", "Select file…", "Reading…", "✓ Done — return to TermBox"), a light grey page whatever the theme, no language | **(code reading)** (not run in Firefox) | Read the stored language and theme, use the shared strings | S |
| X10 | P3 | Input fields | **Input borders are faint:** `#d1d5db` on white is **1.47:1** in light and `#4b5563` on `#111827` is 2.35:1 in dark (WCAG 2.2 asks for 3:1 for the edge of a control that is not otherwise obvious). Text fields rely on the border alone in Glossaries, PIN and Language | calculated | Darken the input border by one step (shared token; the iPhone app uses the same value) | S |

---

## 2. Layout and look and feel

### Search

- **U1 (P2). The glossary button looks like a dropdown but is not one.** The pill above the search box ("AI / ML ⌄") has a chevron, and opening it goes to the full Glossaries screen, with no list under the button. Changing glossary is then four steps: pill, tap the radio button, back, look at the results. This is the most frequent action after searching. Proposal: open a small menu with the glossaries (and "All glossaries" with its count) and a "Manage glossaries…" row at the end. Keep the full screen for managing. *(verified)*
- **U2 (P3). "Copied to clipboard" appears on every opened result**, because opening a result copies its definition (documented in the user guide). It is useful and also surprising: someone who just wants to read a definition has their clipboard replaced, and the Copy button then does the same thing a second time. Keep it (people may rely on it) but decide: a setting ("Copy when opening a result"), or remove the Copy button's duplicate role by labelling it "Copy again". *(verified)*
- **U3 (P3). The result count is only for screen readers.** "Results: 10+" is spoken but nothing visible says there are more than 10 until the end of the list. A small line above the list ("10+ results") also explains the "Show more" button. *(verified)*
- **U4 (P3). Header buttons are icons only** (Browse A–Z, Glossaries, ⋯). The Glossaries icon (a book) is also the icon in the glossary pill beside the search box. On the popup's widest size (700 px) there is room for words next to the icons, the same idea as the web's U8. Not needed at 360 px. *(verified)*

### Glossaries

- **U5 (P2). Rows are icon-only.** Each glossary has four 29 × 27 px icon buttons (lock, add term, download, delete) that are explained only by a tooltip, which shows after a delay and not at all on touch (Safari on iPad, Firefox for Android). The delete button sits next to Download with no gap. The active glossary is a radio button with no word saying what it means. Proposal, the same as the web's U2: name, count, one clear **Active** mark, a **⋯ menu** (Add term, Download, PIN protection, **Delete** in red, last). Do it together with the web and iPhone. *(verified)*
- **U6 (P3). The add-term form takes most of the screen.** With the five built-in glossaries and the form open, the list is **166 px tall** (about three rows), and the form is three single-line fields. A long definition scrolls inside one line. Make the definition a multi-line field, and consider a dialog instead of a footer form. The form also has no fields for aliases, domain or source reference, although CSV files and search use them, so these can only be added by editing a file. *(verified)*
- **U7 (P3). Long names are cut with no way to read them** ("Finance & Business Inte…"); the full name is not in a tooltip or an accessible name. Show the full name as the row's title. *(verified)*

### Dialogs, About, Browse

- **U8 (P3). Dialog look is not the same as the screens.** Language and PIN are small cards (272 px) on a dark backdrop with a rounded blue header only in Language; the PIN dialog has none. Both work. If dialogs get the shared helper for X3, give them the same header. *(verified)*
- **U9 (P3). Browse is clean** but copying happens on every tap (as in Search) and there is no jump bar for A–Z, so a 1,000-term glossary needs a long scroll. The web version has letter buttons. Add them (they are cheap here) or a search shortcut. *(verified for the screens; the jump bar is not implemented)*
- **U10 (P3). Dark mode** is tidy and readable. The header keeps the full-brightness blue on a very dark page (same as web U10); brand blue as text on dark is 2.56:1, but it is only used as a fill, which is fine. *(verified)*

---

## 3. Enhancements

### Clarity and trust

| Idea | Why | Effort |
|---|---|---|
| **A backup that includes everything** (glossaries, PINs' encrypted data, preferences) with a reminder, using the shared `packages/core/src/backup.ts` the web already has | Data lives only in `chrome.storage.local`; removing the extension or resetting the profile deletes it. Per-glossary Download (CSV, JSON) exists and works, but it does not keep PINs or settings, and nothing reminds people to use it. The web version has backup and restore | M |
| **Decide on Add from URL.** Either build it (the manifest already declares `optional_host_permissions`; mobile and web have it) or remove the dead code | The button is gone, but `showUrlInput`, `handleRefresh`, `requestOriginPermission`, `hasOriginPermission`, the auto-refresh loop in `App`, the "not available" strings in every language, and the manifest permission are still there. The store checklists have to explain a permission "not used at runtime" at each submission (`CWS-CHECKLIST.md`) | M |
| **Import preview and a count of skipped rows** | Already in `IMPROVEMENTS.md` (section 3); rows without a term or definition are dropped silently | M |
| **Link to the web version and the extension's own page** from About | About links to GitHub files only (guide, changelog, privacy, terms). The web app and `fuatyazar.com/termbox` are not linked, and a popup is a poor place to work with a big glossary | S |
| **Say how long "unlocked" lasts** next to the lock icon or in the PIN dialog | Also in `IMPROVEMENTS.md`; the tooltip says "Secured & unlocked — click to manage" and nothing about the browser session | S |

### Speed of use

| Idea | Why | Effort |
|---|---|---|
| **Keyboard shortcut to open the popup** (`commands` with `_execute_action`) | In `TASKLIST.md` and `IMPROVEMENTS.md`, not done. With X1 fixed, "shortcut, type, read" becomes the whole use of the product | S |
| **Look up selected text** (a right-click item "Look up in TermBox") | The most natural use of a glossary while reading; needs the `contextMenus` permission and a place to show the result (the popup can be opened with the text already filled in). Weigh against the current "storage only" permission list, which is a selling point | M |
| **Arrow keys in the results list and Enter to open** (they are Tab stops today) | Tab through 10 results to reach the last one | S |
| **Remember the Browse position and the last screen** | Reopening the popup always starts on Search; for a quick lookup that is right, so this one is optional | S |

### Code health (affects speed of fixing everything above)

| Idea | Why | Effort |
|---|---|---|
| Split `popup.tsx` (2,254 lines) by screen, as the web and mobile are | Every fix above touches the same file; the focus, dialog and style fixes (X3, X4, X8) fit in shared pieces | M |
| Move the extension's own PIN code to `packages/core/src/secure.ts` | Listed in `IMPROVEMENTS.md`; the PIN dialog and unlock code are copied into `popup.tsx` | S |
| The popup script is 401 KB (about 114 KB compressed) because all 12 languages are included; the web loads one | Nothing downloads (it is a local file), so only parsing time at each open is affected. **Not measured**; check before spending time | S |

---

## 4. Packaging and stores (checked, nothing broken)

- `public/manifest.json`: Manifest V3, only the `storage` permission, `optional_host_permissions: <all_urls>`, a content security policy with `script-src 'self'`, icons 16/48/128. The description matches what the product does.
- Firefox and Safari manifests are produced at packaging time by the scripts in `apps/extension/scripts` (see `zip-firefox.mjs`); I only read them, I did not install either build.
- The built `dist` folder is 1.5 MB: the popup script is 401 KB, the Inter font files 218 KB, and the rest is mostly the five bundled CSV glossaries.
- `background.js` loads the five built-in glossaries once at install and makes the first one active; nothing runs afterwards. It does not run for people who already installed and removed glossaries, which is the intended behaviour.
- Worth a later look (not tested): that a user who has deleted all glossaries gets a helpful empty state (the screen exists, I did not capture it; the dev server reloads the defaults on `?reset`), and what an update does to a glossary the person edited.

---

## 5. Suggested order

1. **X1** (focus on open) with its test. It is the one most visitors will feel every day, and it is small.
2. **X2** (storage errors), then **X5, X6, X7**: the silent failure, the cut-off message, the language tag and the two colours. One short pass, each with a test (add the two-glossary axe test for X7).
3. **X3 and X4 together**: one dialog helper and focus on every screen change. Then **X8** (focus styles for every screen) and **X10** (input border), which share the same style block and token.
4. **U1** (glossary menu) and **U5 + U6** (row menu and add-term form). Do U5 with the web and iPhone as one planned change (the web evaluation lists the same item as U2); the English words already say "glossary", so the web's W6 wording change does not apply here (`Visit source` and the internal "Source security data not found" are the only remaining places).
5. The **backup** (M), the **keyboard shortcut** (S), and the decision on **Add from URL**.
6. **X9** (Firefox importer window), **U2, U3, U4, U9**, and the code health items.
7. Test what is still untested: install the build in Chrome, Edge, Firefox and Safari; a real quota; VoiceOver and NVDA; the Playwright suite and `npm run check`.

Each fix ships with a test (the Playwright suite and the axe checks in `apps/extension/tests` already cover most screens), and a release ends with a version bump, a changelog section and the store checklists.

---

## 6. Checklist to tick off after fixes

- [ ] Opening the popup and typing puts the text in the search box, and a remembered search is selected (X1)
- [ ] A failed storage write shows a message and leaves no empty glossary behind (X2)
- [ ] Language and PIN dialogs take focus, keep it, close on Escape and return focus (X3)
- [ ] Changing screen moves focus to the screen title (X4)
- [ ] A 120-character word shows in full or is shortened with "…" in "No results" (X5)
- [ ] `<html lang>` follows the chosen language (X6)
- [ ] The glossary badge and the lock icons meet the contrast rules, with an axe test using two glossaries (X7)
- [ ] Every text field on every screen has a visible keyboard focus (X8)
- [ ] The Firefox import window uses the chosen language and theme (X9)
- [ ] Input borders reach 3:1 (X10)
- [ ] The glossary button opens a list of glossaries (U1)
- [ ] Glossary rows are labelled and Delete is clearly separate (U5)
- [ ] Add-term form has a multi-line definition and does not hide the list (U6)
- [ ] Backup and restore exist in the extension, or the owner decided against it
- [ ] Add from URL is built, or its leftover code and the unused permission are removed
- [ ] Installed and checked in Chrome, Edge, Firefox and Safari; screen readers checked

---

## 7. Decisions needed from the owner

1. **Add from URL in the extension:** build it (using the permission that is already declared), or remove the dead code and the unused `optional_host_permissions`?
2. **Storage limit:** add `unlimitedStorage` (a stronger permission to explain at each store), or keep the default limit and warn?
3. **Row menu (U5) and glossary menu (U1):** do the extension now, or together with the web and iPhone so the three stay the same?
4. **Copy on open (U2):** keep as it is, make it a setting, or change the Copy button's meaning?
5. **Look up selected text:** worth a new permission (`contextMenus`)?
6. **A second review**, like the web evaluation had: someone should re-run each item above, especially X1 and X2, in an installed build before work starts.
