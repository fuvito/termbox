# TermBox browser extension — evaluation: bugs, enhancements, UI/UX

Written 2026-12-10, as a companion to `WEB-EVALUATION-2026-12-10.md`. Scope: **the browser extension only** (`apps/extension`, version 1.1.0: Chrome, Edge, Firefox and Safari builds share one popup). The iPhone app and Android are for a later pass. The goals are the same as for the web: consistency and clarity first, then a more modern look, plus bugs. This is a first pass; its second review is in **section 8** (what was confirmed, corrections, objections, additions, and a revised order).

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
  - The Playwright suite (49 tests) and `npm run check`. *(Second review: the suite has 60 tests and passes; see 8.2.)*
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
4. **U1** (glossary menu) and **U5 + U6** (row menu and add-term form). Do U5 with the web and iPhone as one planned change (the web evaluation lists the same item as U2); the English words already say "glossary", so the web's W6 wording change does not apply here (`Visit source` and the internal "Source security data not found" are the only remaining places). *(Second review: this is out of date, see 8.2 item 1.)*
5. The **backup** (M), the **keyboard shortcut** (S), and the decision on **Add from URL**.
6. **X9** (Firefox importer window), **U2, U3, U4, U9**, and the code health items.
7. Test what is still untested: install the build in Chrome, Edge, Firefox and Safari; a real quota; VoiceOver and NVDA; the Playwright suite and `npm run check`.

Each fix ships with a test (the Playwright suite and the axe checks in `apps/extension/tests` already cover most screens), and a release ends with a version bump, a changelog section and the store checklists.

---

## 6. Checklist to tick off after fixes

- [x] Opening the popup and typing puts the text in the search box, and a remembered search is selected (X1)
- [x] A failed storage write shows a message and leaves no empty glossary behind (X2)
- [x] Language and PIN dialogs take focus, keep it, close on Escape and return focus (X3)
- [x] Changing screen moves focus to the screen title (X4)
- [x] A 120-character word shows in full or is shortened with "…" in "No results" (X5)
- [x] `<html lang>` follows the chosen language (X6)
- [x] The glossary badge and the lock icons meet the contrast rules, with an axe test using two glossaries (X7)
- [x] Every text field on every screen has a visible keyboard focus (X8)
- [ ] The Firefox import window uses the chosen language and theme (X9)
- [x] Input borders reach 3:1 (X10)
- [x] The glossary button opens a list of glossaries (U1)
- [x] Glossary rows are labelled and Delete is clearly separate (U5)
- [x] Add-term form has a multi-line definition and does not hide the list (U6: now a dialog, with More fields)
- [x] Backup and restore exist in the extension, or the owner decided against it (built, decision 5)
- [x] Add from URL is built, or its leftover code and the unused permission are removed (removed, decision 1)
- [ ] Installed and checked in Chrome, Edge, Firefox and Safari; screen readers checked

---

## 7. Decisions needed from the owner

1. **Add from URL in the extension:** build it (using the permission that is already declared), or remove the dead code and the unused `optional_host_permissions`?
2. **Storage limit:** add `unlimitedStorage` (a stronger permission to explain at each store), or keep the default limit and warn?
3. **Row menu (U5) and glossary menu (U1):** do the extension now, or together with the web and iPhone so the three stay the same?
4. **Copy on open (U2):** keep as it is, make it a setting, or change the Copy button's meaning?
5. **Look up selected text:** worth a new permission (`contextMenus`)?
6. **A second review**, like the web evaluation had: someone should re-run each item above, especially X1 and X2, in an installed build before work starts.

---

## 8. Second review (2026-12-10)

Reviewed by Claude the same day. Method: ran the popup on the dev server (`npm run serve`, Chromium, 360 × 420 and 700 px, the storage mock) and re-ran each bug, calculated the colour numbers again from `packages/core/src/tokens.ts`, read `storage.ts` and the import code in `popup.tsx`, and ran the extension's Playwright suite (60 tests, all passing). Like the first pass, it did **not** run an installed extension, Firefox or Safari.

### 8.1 What was confirmed

| ID | Verdict | Notes from this pass |
|---|---|---|
| X1 | **Confirmed** | After opening and waiting 1.2 s, focus is on `BODY` and typing "api" leaves the box empty. With a remembered search the box is empty in the dev run only because the first typing went nowhere, so the "text not selected" half is by code reading (`inputRef.current?.focus()` with no `select()`) |
| X2 | **Confirmed by reading** | `storageSet` is `new Promise(resolve => chrome.storage.local.set(…, resolve))`: `lastError` is never read. `importFileContent` does `setSources` then `setTerms`, inside a `try` that only catches a rejection that can never happen. The same pattern is in `background.js` for the first install (check) |
| X3 | **Confirmed** | Language dialog: focus stays on `BODY` after opening, and **Escape leaves the dialog open** (dialog count 1 before and after) |
| X4 | **Confirmed** | After Glossaries, focus is on `BODY` and the document title stays "TermBox" |
| X5 | **Confirmed** | The "No results for …" line is 879 px wide in a 360 px popup (`overflow-wrap: normal`). The popup clips it, so nothing scrolls, but the end is not readable |
| X6 | **Confirmed** | `document.documentElement.lang` stays `en` |
| X7 | **Confirmed, numbers reproduced** | Badge: muted on border 3.90:1 (light) and 4.06:1 (dark). Lock icons: orange `#f97316` on white **2.80:1**, green `#16a34a` **3.30:1**. In dark mode the same colours are fine (orange 5.24:1, green 4.45:1 on the surface), so the fix is for light mode only |
| X8 | **Confirmed** | A focused add-term field has `outline: none` and no box shadow, so there is no visible focus. The New glossary field uses the browser's own ring (it has no `outline: none`), so the list in the document should say "add-term form, PIN fields, language-pack name", not "new-glossary name" |
| X10 | **Confirmed** | 1.47:1 (light, on white), 1.94:1 (dark, on the surface) and 2.35:1 on the page background |
| U5 | **Confirmed** | Four 29 × 27 px icon buttons per row, Delete directly after Download |
| Other | Dead code | `showUrlInput`, `requestOriginPermission` and `hasOriginPermission` still have 6 references in `popup.tsx`, as stated |

### 8.2 Corrections and objections

1. **The wording note in 5.4 is out of date.** Since the evaluation was written, the shared English strings changed (web 1.1.0, committed `d9f3c3a`): the extension now says **Glossaries** (was "Glossary Sources"), **Manage glossaries**, **All glossaries**, **Delete glossary**, **Unlock glossary** and the 11 translations changed too. The extension's tests were updated. This is **not in an extension release yet**, and the changelog entry sits under Web 1.1.0, so the next extension release (1.1.1 or 1.2.0) needs its own changelog line (added to `[Unreleased]`) and a store "what's new" note. The two exceptions the document names (`Visit source` and the internal error) are still English-only "source" and should be changed in the same pass, since "source" there means the origin of a glossary: keep **Visit source**, but say "glossary" in the PIN error.
2. **"The Playwright suite (49 tests) … not run" is stale.** There are 60 tests (49 popup, 7 accessibility, 4 more), they run in `npm run check`, and they pass. The a11y tests use one glossary, which is exactly why X7 was invisible; the new two-glossary test is the right fix.
3. **U1 (glossary button opens a menu): agree with the goal, change the means.** On the web, the search screen has a **native-style picker** (a labelled `select`) that lists every glossary and "All glossaries" and was accessible without any custom menu code. Use the same idea here (a `select`, or a menu with `role="listbox"`) rather than a new custom popover; it is the smallest change that makes the pill do what its chevron says, it keeps the web and extension the same, and it works with the keyboard and touch from day one. Keep "Manage glossaries…" as the last row. Effort stays S–M.
4. **U2 (copy on open): this is a consistency problem, not only a surprise.** The web version copies **only** when you press Copy (`TermDetail.tsx`), the extension copies on open. A person who uses both gets two behaviours. My recommendation: keep it in the extension (documented and used), add a setting "Copy a definition when I open it" (on by default for existing users), and say so in the user guide's comparison table. Not before X1 to X7.
5. **U9 (A–Z jump bar): a lesson from the web.** Letter buttons that stay on screen take about 170 px of a phone-height view in 3 rows; in a 360 × 420 popup that would be **40% of the height**. Do it as one horizontally scrolling row, not sticky, or skip it (the search box is the faster way into a glossary in a popup).
6. **"Look up selected text" is worth less than it looks.** The popup cannot be opened by an extension at will: `chrome.action.openPopup` exists only in recent Chrome, needs a user gesture and is not in Safari, and `minimum_chrome_version` is 102. A context-menu item would have to open the web app or a separate window, which is a different product. Recommend **not** doing this; the keyboard shortcut plus a clipboard-aware search (below) gets most of the value with no new permission.
7. **X2 fix detail.** "Save the terms before the glossary entry" is the right order and enough. Also decide the limit: raising `minimum_chrome_version` from 102 to **114** (10 MB quota, still four years old) removes the 5 MB case without any new permission; `unlimitedStorage` is a stronger permission to explain at every store submission, so use it only if a 10 MB limit proves too small. A 5 MB CSV is roughly 40,000 terms.
8. **X10 touches the iPhone app too.** `inputBorder` is a shared token, so changing it changes the iPhone app's borders. Proposed values (calculated): light `#878f9c` (3.26:1 on white, 3.12:1 on the page background), dark `#727b8a` (3.44:1 on the surface, 4.15:1 on the page background). Check the iPhone screens before changing; or add a second token used only for text fields.
9. **Code health: do the split first, not fifth.** `popup.tsx` is 2,110 lines (not 2,254 after formatting). Every fix in the first four steps (X1, X3, X4, X8, the row menu, the add-term form) changes the same big file, so the split reduces conflicts and review size. Suggested split, as small commits that change no behaviour: `Dialog` (Language and PIN), `AboutView`, `BrowseView`, `SourcesView`, `SearchView`, and a shared `focus.ts` and `theme.ts`.
10. **Bundle size is "check first", agreed.** The built `popup.js` is 401 KB. The popup opens its search box in about 142 ms on the dev server (unminified, with all 12 languages), so this is not a problem to spend time on yet. If it is measured in a real popup and is slow, reuse the web's one-language loader (`apps/web/src/localeLoader.ts`).

### 8.3 Additions (found in this pass)

| ID | Pri | Where | Finding | Fix | Effort |
|---|---|---|---|---|---|
| Y1 | P2 | Testing | **No test runs the real extension.** The suite uses a mock for `chrome.storage`, so the quota, `lastError` (X2), `storage.session`, the real popup URL and the toolbar are untested. This is the gap the first review lists as "not done" | Add one Playwright project that loads `dist` as an unpacked extension (a persistent context with `--load-extension`, new headless mode) and opens `chrome-extension://<id>/popup.html`. Use it for X1, X2 (fill the quota), a PIN flow and a smoke test of every screen. Not tried here; it is a normal Playwright pattern | M |
| Y2 | P2 | Result count | The shared `rankTerms` now returns the **total** number of matches (added in web 1.1.0), so U3 can say "Showing 10 of 42" exactly like the web instead of "10+" | Use `total` in the extension's result line (one line plus a string) | S |
| Y3 | P3 | Row menu | The web now has the row design U5 asks for (one main button plus an Actions menu with Delete last in red; commit `d9f3c3a`). The extension already has a similar "⋯" menu on results, so no new component is needed | Copy the web's item order and labels so the two match | M |
| Y4 | P3 | Release | The extension is 1.1.0 and carries a new wording and the same shared strings; Firefox and Safari builds are produced at packaging time | At the next release: version bump, changelog (see 8.2 item 1), store listing screenshots re-taken if they show "Glossary Sources" | S |
| Y5 | P3 | Settings | There is no way to change the popup size or to see the shortcut; once a shortcut exists (X-order step 5), About should show the key and link to `chrome://extensions/shortcuts` | One line in About | S |
| Y6 | P3 | Add from URL | My recommendation for the owner decision: **remove it.** The web and iPhone apps already cover addresses and `termbox://` links, the extension's CSP and Firefox popup behaviour make it the hardest place to support, and removing it deletes six code paths, the "not available" strings in 12 languages, the unused `optional_host_permissions` and an explanation at every store submission | Delete the code and the permission; keep the sentence in the guide that says to download the file and use **+ Add from file** | M |

Checked and fine: the built `dist` loads the five glossaries as files; the manifest only declares `storage` plus the optional host permission; Manifest V3 and the content security policy are as described; the popup opens its search box in about 142 ms on the dev server.

### Notes on the second review (checked against the repository)

These notes check section 8 against the code and the docs. Section 8 itself is unchanged.

- **Devin:** 8.1 X8 correction is wrong. It says the New glossary field uses the browser's own focus ring. `popup.tsx` line 1199 has `outline: 'none'` on that field, like the other three in the footer, and no rule outside `SearchView` replaces it. The original X8 list (add-term form, new-glossary name, PIN fields, language-pack name) was right.
- **Devin:** 8.2 item 6 (look up selected text) has the wrong reasoning. `chrome.action.openPopup()` has needed no user gesture since Chrome 127, and Safari 16+ supports it. The calls would need a fallback while `minimum_chrome_version` is 102. Leaving the feature out is still defensible (a new `contextMenus` permission, and the text has to reach the popup through storage), but not for the reason given. The "clipboard-aware search (below)" it mentions is not described anywhere below.
- **Devin:** 8.2 item 7 overstates the storage limit. "A 5 MB CSV is roughly 40,000 terms" is about three times too high: the quota counts the stored JSON, and a typical term (id, term, full form, definition, domain, source id) is about 350 bytes. That gives roughly **28,000 terms in 10 MB** and **14,000 in 5 MB**. The advice (raise `minimum_chrome_version` to 114, warn on large files) still works. Chrome 114 is about three and a half years old, not four.
- **Devin:** 8.2 item 9 gives the wrong size. `popup.tsx` is **2,254 lines**, not 2,110. Splitting it first is still sensible.
- **Devin:** 8.2 item 2 gets the test count's breakdown wrong. The total of 60 is right (`playwright test --list`), but it is 49 popup tests plus 11 accessibility runs (7 `test(` blocks, four of them run in both light and dark), not "7 accessibility, 4 more".
- **Devin:** the 142 ms figure (8.2 item 10 and the "Checked and fine" line above) is not backed by a measurement I can find. Treat it as unmeasured until someone times it in a real popup.
- **Devin:** 8.2 item 5 (the letter bar would take about 40% of the popup) is plausible and not measured. The web's Browse screen does have a `nav` of letters (`BrowseScreen.tsx`), so the comparison is fair.
- **Devin:** confirmed, so no change needed: commit `d9f3c3a` and the new glossary wording in the shared strings and extension tests; `rankTerms` returns `total` (Y2); the web `GlossaryPicker` is a `<select>` (8.2 item 3); the web copies only on pressing Copy (8.2 item 4); the contrast numbers, including the proposed X10 borders (3.26:1 light, 3.44:1 dark on the surface); the dead-code references (7 matches in `popup.tsx`, not 6).
- **Devin:** small wording issues in section 8: Y5 refers to "X-order step 5", which is not a label in the document, and the X2 row says "(check)" for `background.js`. It uses the same `storageSet`, so the same silent-failure pattern applies there.

### 8.4 Revised order

1. **Split `popup.tsx`** into screen files and a shared dialog and focus helper (8.2 item 9). No behaviour change; its own commit.
2. **X1** (focus on open) with a test, then **X2** (storage errors; decide the limit, 8.2 item 7), then **X5, X6, X7** (long word, language tag, light-mode lock colours and badge, with the two-glossary axe test).
3. **X3 + X4** with the shared dialog (focus in, Escape, focus back; focus on screen change), then **X8** and **X10** (focus styles and the border token; check the iPhone screens first).
4. **U1** as the same glossary picker the web has (8.2 item 3), **Y2** (result total), then **U5 + U6 + Y3** (row menu and a multi-line add-term form, with the web's labels).
5. **Y1** (real-extension test project), the **keyboard shortcut** (`_execute_action`), and the owner decisions (Add from URL, backup, copy on open).
6. **X9** (Firefox importer window), **U3, U4, U7, U9** (as a scrolling row or skipped), and **Y4/Y5** at release time.
7. Install the build in Chrome, Edge, Firefox and Safari; screen readers; a real quota.

### 8.5 Decisions needed from the owner (updated)

1. **Add from URL:** remove it (recommended, Y6) or build it?
2. **Storage limit:** raise `minimum_chrome_version` to 114 and warn on large files (recommended), or add `unlimitedStorage`?
3. **Row and glossary menus:** do them now with the web's wording (recommended; the web side is already done, and only the iPhone app is left to match).
4. **Copy on open:** keep and add a setting (recommended), or follow the web (copy only on pressing Copy)?
5. **Look up selected text:** leave out (recommended, 8.2 item 6)?
6. **Backup in the extension:** build it with the shared `backup.ts` (the web has it), or rely on per-glossary Download?
7. **X10:** change the shared border colour for both the extension and the iPhone, or add a separate text-field token?

### 8.6 Response to the notes above, and progress

Accepted, with the correction made here (section 8 itself is left as written, so the history stays readable):

- **X8:** Devin is right. The New glossary field also has `outline: 'none'` (line 1199 of the old `popup.tsx`); my check focused the wrong input. All four footer fields, the PIN fields and the language-pack name have no visible focus. X8 stands as written in the first pass.
- **Look up selected text (8.2 item 6):** my reasoning was too strong. `chrome.action.openPopup()` works without a user gesture in recent Chrome and Safari 16+. The recommendation to leave it out still holds because it needs the `contextMenus` permission (the extension asks for `storage` only, which is a selling point), a fallback while `minimum_chrome_version` is 102, and it would be the only feature that reads page text. Keep it as an owner decision (8.5 item 5), not a technical impossibility.
- **Storage size (8.2 item 7):** "5 MB is about 40,000 terms" was about three times too high. At about 350 bytes of stored JSON per term, 5 MB is roughly **14,000 terms** and 10 MB roughly 28,000. The 50,000-term glossary tested on the web would not fit in the extension without `unlimitedStorage`. This makes the decision in 8.5 item 2 more important, and the large-file warning more useful.
- **File length:** `popup.tsx` was 2,254 lines (I counted non-empty lines).
- **Test count:** 60 = 49 popup tests + 11 accessibility runs (7 test blocks, four in both light and dark).
- **142 ms:** measured once on the dev server (unminified, mock storage, time from page load to the search box being visible). It is not a measurement of the real popup; treat it as unmeasured, as Devin says.

Done so far (committed locally): the **split** of `popup.tsx` into one file per screen (`apps/extension/src/popup/`), then **X1, X2, X5, X6, X7** with `tests/fixes.spec.ts` (10 tests; 8 of them fail on the old code) and a unit test for the storage error. Details: focus and select when the search box appears; a failed save now rejects with a `StorageError` (quota detected), imports save the terms first and remove them again if the glossary entry cannot be saved, and any other failed save shows a red message bar; the long word wraps; `<html lang>` follows the language (removed for a custom pack, so the browser decides); the result badge uses the secondary text colour, and the lock icons are darker in light mode (`#c2410c`, `#15803d`; 5.18:1 and 5.02:1 on white). The lock icons are graphics, so axe cannot check them; that part rests on the calculation. New English strings `sources.error.storageFull` and `sources.error.saveFailed` are not translated yet (other languages show English until they are).

Done after 8.6 (X3 and X4): one `useModal` hook (`src/popup/useModal.ts`) gives the Language and PIN dialogs focus on open, a Tab loop, Escape from anywhere (a field that wants Escape for itself calls `preventDefault` first, as the language-name step does) and focus back to the opener (the More button when the opener is a closed menu item). Each screen title is now an `h1` that takes focus when the screen changes; Search focuses its own box. Three tests in `tests/dialogs.spec.ts`, all failing on the old code. The opener is read during render, because a field with `autoFocus` takes focus before any effect runs.

Done after X3/X4: **X8**. The focus style moved out of `SearchView` into one `<style>` in `App`, covering buttons, fields, selects, links and menu items on every screen (a `!important` outline beats the inline `outline: none`). Two tests in `tests/dialogs.spec.ts`, both failing on the old code. **X10** (input borders) is next; it changes a shared token, so the iPhone screens come first.

Done: **X10**, with a **separate token** (owner decision 7 not needed): `fieldBorder` (light `#878f9c`, dark `#727b8a`; 3.12 to 4.15:1 against the page and card colours) is used only for the edge of text fields, in the extension (all 10 field styles), the web (search box and text fields) and the iPhone app (the search field and the shared `input` style, plus settings). `inputBorder` and `border` are unchanged, so buttons, chips and cards look the same as before. A contrast test in `packages/core/src/tokens.test.ts` and one on the real search field in `apps/extension/tests/dialogs.spec.ts`. The iPhone app was not run (typecheck only): look at the search, add-term, PIN and language-code screens in the simulator before release; the change is a darker grey outline on those fields.

Done: **U1**. The pill above the search box is now a real `select` (accessible name "Glossary"): All glossaries with the term count (only when there are two or more), each glossary (a lock shows on protected ones), and **Manage glossaries…** as the last entry, which opens the full screen. Choosing a glossary searches it at once and keeps the typed query. Same pattern as the web's glossary picker. Five tests in `tests/fixes.spec.ts`, all failing on the old code. Next: U5 + U6 + Y3 (row menu and the add-term form).

Done: **U5 + Y3** (new `RowMenu`): each glossary row now has the radio and name, the PIN lock, and one **Actions** button (accessible name "Actions") with Add term, Refresh from URL (URL glossaries only), ↓ CSV, ↓ JSON and **Delete glossary** last and red, the same order as the web. Arrow keys, Home/End, Escape (focus returns to the button) and click-away work. **U6 (part)**: the definition is a multi-line field (Enter adds a line, Ctrl/Cmd+Enter adds the term). Not done: the footer form still takes space, and aliases, domain and source reference fields are still missing; both depend on your decision in 8.5 (dialog or footer, and whether to add the extra fields). Tests: three menu tests in `popup.spec.ts` and one in `fixes.spec.ts`. Next: Y2 (use the result total), then Y1 (real-extension Playwright project).

Done: **Y2** (the result line says "Results: 10 / 42" when there are more, without a new string, so all 12 languages work) and **Y1**: `apps/extension/playwright.real.config.ts` and `tests-real/real.spec.ts` build `dist`, load it as an unpacked extension in Chromium (new headless mode, `channel: 'chromium'`) and test the real popup address and focus, real `chrome.storage` save and search, a real full quota (filled to the byte; the app shows "Not enough storage space"), and every screen without console errors. `npm run test:e2e:real -w @termbox/extension` builds first; it is part of `npm run check`. Note for the 8.5 storage decision: the real quota is 10 MB because the manifest has no `unlimitedStorage`. Next in the order: keyboard shortcut, then the owner decisions.

Done: **keyboard shortcut and Y5**. The manifest has `commands._execute_action` with `Ctrl+Shift+K` (`Command+Shift+K` on Mac); it opens the popup, and with X1 the search box is focused, so "shortcut, type, read" works. About shows the current key ("Open with") from `chrome.commands.getAll`, so it also shows a key the person changed at `chrome://extensions/shortcuts`. Chrome ignores a suggested key that another extension already uses; the person then sets it there. Tests in `fixes.spec.ts` and in the real-extension project (the real browser accepts the manifest and reports the key). The "Open with" label is English until translated (other languages fall back to English). The Safari package keeps the commands block; check the key in Safari before release.

**Owner decisions (2026-12-10):** 1 remove Add from URL in the extension (the iPhone app keeps it; bringing it back with auto sync is a backlog idea); 2 keep the 10 MB limit; 3 copy-on-open becomes a setting on all platforms; 4 look-up-selected-text to the backlog; 5 backup as JSON; 6 add-term dialog on all platforms; 7 release after. Done: **decision 1**: refresh, auto-refresh, the web-address loader, the permission helpers, the dead "not available" notice, `optional_host_permissions` and the store-listing rows for it are gone; a glossary saved earlier as a web address keeps working as a normal one (data is kept, there is just no Refresh). The extension now asks for `storage` only.

Done: **decision 3 (extension)** and **auto-lock (extension)**. The header menu has a switch "Copy when opening a result" (default on; the Copy button always works) and "Lock after no use" (1, 5, 15, 30 min, Never; default 15). Use is noted when the popup opens and on clicks and keys (saved at most every 10 s). On open, a protected glossary unused for longer than the setting is locked (key removed); while the popup is open a 15-second check does the same. When the popup is closed nothing runs (no `alarms` permission), so the key stays in session storage until the next open or browser restart; it is extension-only storage, and the next open locks it. Three tests in the real-extension project (one fails on the old code) and five in `fixes.spec.ts`. Web and iPhone parts are in the backlog (TASKLIST 3b, 8b).

Done: **decision 5, backup as JSON**. The Glossaries screen has a **Backup** section ("Back up library", "Restore from backup", with the warning that glossaries without a PIN are readable in the file). It makes the same `termbox-backup` file as the web and the iPhone app (shared `@termbox/core/backup`), so a file moves between all three. Protected glossaries go in encrypted and come back unchanged (tested: no readable term in the file, opens with the same key). Restore only adds glossaries that are missing and reports "Added: N · Already here: M". **Add from file** also recognises a backup file, so the same flow works in Firefox, where the popup closes during the file dialog and the importer window is used. If the storage fills during a restore, nothing half-written is left. Not done: the web's "Last backup" date and reminder (backlog). Tests: 5 unit tests (`src/backup.test.ts`) and 3 browser tests.

Done: **decision 6 (add-term dialog and more fields), all platforms**. Shared: `TermDraft` has optional `aliases` (separated by `;` like CSV), `domain` and `sourceReference`; a form that leaves them out changes nothing already on a term; `draftOf(term)` fills a form. Extension: a dialog (focus in, Tab kept inside, Escape closes and returns focus), the list behind it stays full size, it stays open for several terms ("✓ 2"), a failed save is shown inside with the text kept, "More fields" disclosure. Web (already a dialog): the same disclosure, open when an edited term has values. iPhone (already its own screen): same disclosure, not run on a device. Search already ranked aliases, so a term is found by its other name (tested in the extension and web). Strings in all 12 languages (Kinyarwanda and Kiswahili need a native check). Not done: the extension's in-list edit still has three fields.
### 8.7 Corrections to 8.6, from a re-check on 2026-12-11

A second pass re-ran lint, typecheck and all tests (extension 107 mock-storage tests and 8 real-extension tests; core 211, web 162 unit tests) and re-checked X1, X3, X4, X5 and X8 in the running popup: all fixed. It found these statements in 8.6 and the opening of this document out of date. Section 8.6 is left as written so the history stays readable.

- **"Last backup date and reminder: not done (backlog)":** it was done afterwards (commit `45fd512`; reminder after 5 changes or 14 quiet days, stored in `termbox_prefs`).
- **In-list edit "still has three fields":** it was replaced by the term dialog with **More fields** (commit `ba99e3c`), so editing and adding have the same fields.
- **"Committed locally" and "version 1.1.0":** the work is in the main history and pushed; the extension is **1.2.0** (`manifest.json`, `package.json` and the changelog agree). The store packages were rebuilt on 2026-12-10 from the later code.
- **Five texts were English only in every language** (`about.shortcut`, `sources.actions`, `sources.error.storageFull`, `sources.error.saveFailed`, `search.glossary`, not the two named in 8.6). They are now translated in all 11 other languages, and the translation test requires them. The Kiswahili and Kinyarwanda texts still need a native speaker's check.
- **X9 (`importer.html`, English and light only) is still open**, as the checklist says.
- **User guide:** the keyboard shortcut and the **Copy when opening a result** setting were missing from `USER-GUIDE.md`; added. Auto-lock was already there.
- **Not re-verified** in this pass: the per-fix test counts and "N of them fail on old code" in 8.6, a real Firefox or Safari install, VoiceOver, the iPhone app on a device.

