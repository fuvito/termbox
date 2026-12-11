# TermBox web version — tasklist

Created 2026-12-09. Plan: `docs/WEB-BRIEF.md` (local-first, no server, no accounts in the first version) and `docs/WEB-VERSION.md` (ideas). Address: `fuatyazar.com/termbox/web`, `apps/web` in this repository.

Tick a box when it is done and add the date. New requests go in `docs/TASKLIST.md` first (project rule); this file holds the detailed web steps.

**Goal:** the same functions as the extension, in a design that is clearer, more consistent, self-explanatory and better looking. Same brand and the same colours, a bigger canvas.

---

## 0. Decisions to confirm first

- [ ] Owner confirms `docs/WEB-BRIEF.md` (audience, scope, local-first)
- [x] (2026-12-10, decided with the owner) How suggestions arrive: by email, from the person's own mail app (no outside form service, nothing for strangers to post to), to termbox365@gmail.com
- [x] UI library: plain React and CSS variables built from `packages/core/src/tokens.ts`, no CSS framework, as in the extension (2026-12-09, `src/theme.ts`)
- [x] Router: hash-based (`#/glossaries`), so refresh works on static hosting (own 30-line router in `src/route.ts`, 2026-12-09)
- [ ] Name shown on the page and for the installed app: "TermBox"

## 1. Foundation

Started 2026-12-09: the app shell builds and runs (placeholder page, hash router, theme variables from the shared tokens, 100% unit-test coverage). `popup.tsx` is not shared; screens are built fresh in the next sections.

- [x] (2026-12-09) Create `apps/web` as an npm workspace (`@termbox/web`): Vite 8, React 19.3 (latest), TypeScript, same lint (`biome`) and test setup as the extension
- [x] (2026-12-09) Vite `base` set to `/termbox/web/`; build output is plain static files (checked: preview serves `/termbox/web/` with assets under that path)
- [x] (2026-12-09) Root scripts: `npm run web` (dev server on port 5174), `npm run build:web`; the web app is in `npm run check` for lint, typecheck and unit tests (end-to-end tests for the web come with the first real screens)
- [x] (2026-12-09) `index.html` has `noindex` while testing (remove at launch)
- [x] (2026-12-10) Content-security rules suitable for a static page: `apps/web/security.ts` (own scripts and styles only, no inline code, no eval, https only for glossary downloads, no frames, no plugins) is put into the built page as a `<meta>` policy with a no-referrer rule, and written to `dist/headers.json` as real headers for the host (adds `frame-ancestors 'none'`, nosniff, a locked-down Permissions-Policy, and `Cache-Control: no-cache` for `sw.js`). Tested on the built app: the whole app runs with zero violations; inline script, eval, outside scripts, plain http, inline handlers and form posts to other sites are blocked. Glossary text with markup and bad links is only ever shown as text (`tests/hostile.spec.ts`)

## 2. Storage and shared code

- [x] (2026-12-09) Put storage behind one interface: `KeyValueStore` in `apps/web/src/storage/kv.ts` (IndexedDB, sessionStorage for the unlocked PIN, in-memory for tests), with the extension's functions and key names on top in `store.ts`. The extension keeps `chrome.storage` for now; moving it onto the shared interface is a later, optional step
- [x] (2026-12-09) Keep clear of other pages on the shared origin (`www.fuatyazar.com`): own IndexedDB database `termbox-web`, session keys prefixed `termbox_web_session_`; the web app never touches localStorage
- [ ] (in use so far: crypto, import, defaults, tokens, types; the rest as the screens need it) Reuse `packages/core` for CSV and JSON parsing, import, search and ranking, browse, edit, crypto and PIN, backup, labels, i18n and locales, highlight, link, refresh, tokens and icons. Nothing new in `core` that touches the DOM or the server
- [x] (done 2026-12-10: Settings "Storage on this device" shows kept / not promised / unknown and an "Ask the browser to keep it" button) Ask the browser to keep the data (`navigator.storage.persist()`), and show the result in Settings (the request runs at start-up and the status function exists, `persist.ts`; the Settings display comes with the Settings screen)
- [x] (done 2026-12-10: the same card shows used of available space) Show storage used and available in Settings (`storageStatus` and `formatBytes` are ready; display comes with the Settings screen)
- [x] (2026-12-09) First launch loads the five built-in glossaries (same as the app), AI / ML active; deleted ones stay deleted. Checked in Chromium: 5 glossaries, kept after a reload
- [x] (2026-12-09) Tests for the storage adapter (the extension's cases plus IndexedDB, session and first-launch tests; 98% coverage). Still to do: a very large glossary (tens of thousands of terms) in the browser matrix, section 7

## 3. Design system (look and feel)

Keep: the brand blue (`#3B4BC8`), the light and dark palettes from `tokens.ts`, the icon set, the pill tags, highlighted matches, 4.5:1 contrast, visible focus. Improve: layout, spacing, clarity and first-time guidance.

- [x] (2026-12-09) Write a one-page design guide for the web (`docs/WEB-DESIGN.md`): principles, colour, type scale, spacing, layout, components, voice, accessibility
- [x] (done and checked 2026-12-10 in screenshots at 390, 820 and 1280 px, light and dark) Responsive layout: phone, tablet, desktop. On desktop, a two-column view (list of results on the left, term detail on the right) instead of a narrow popup (the one-column / two-column switch at 720 px is built and tested in the gallery; the real search screen uses it in section 4)
- [x] (done: logo, search box, glossary picker and the three actions; checked 2026-12-10) Header: logo, the search box as the centre of the page, glossary picker, and the same three actions as the extension (Browse A-Z, Glossaries, More) (header with the three actions is built, `Shell.tsx`; the search box and glossary picker come with the search screen)
- [x] (2026-12-09) One set of components (button, icon button, search field, segmented switch, tag, card, dialog, toast, menu, empty state) in `apps/web/src/ui/`, live gallery at `#/design`; use them for every screen, no one-off styles
- [x] (2026-12-09) Every icon-only button has a visible tooltip (hover and keyboard focus) and an accessible name (`IconButton` requires a `label`; tested)
- [ ] (search screen done 2026-12-09: no glossaries, nothing typed yet, no results) Empty states say what to do next ("No glossary yet: add one or use a built-in one") (the `EmptyState` component is built; each screen needs its own text)
- [x] (2026-12-10) First-visit welcome: three short steps (search, add your own, back up), shown above the search without blocking it, dismissed with Got it (remembered) and brought back from Help
- [x] (2026-12-10) Inline help text where a choice is not obvious (PIN setup explains itself and says it is not a password manager; the add-a-glossary card names the CSV columns and links to Help); a Help page with the user guide content (searching, browsing, adding, CSV format, updates, PIN, data and backups, languages and display, keyboard). The Help text is English only for now
- [x] (2026-12-09) Dark mode that starts from the system setting, with a choice in the More menu (as in the extension); remembering the choice comes with Settings
- [x] (2026-12-10) Text size setting (Small, Normal, Large, Largest), and a layout that still works at the largest size on a 320 px wide screen (tested on search, browse, glossaries and settings)
- [x] (2026-12-09) Motion kept small and respectful of "reduce motion" (transitions under 0.15 s, switched off when the user asks)
- [ ] (2026-12-10: screenshots of every screen at 390, 820 and 1280 px wide in light and dark reviewed, and the owner found desktop and phone good; polish done: Glossaries row buttons stay grouped on a phone, a gap under the welcome card, Settings in two columns on wide screens, no underline on link buttons. Still to do: a pass on a real phone and tablet) Design review on real phone, tablet and laptop, light and dark

## 4. Features (same functions as the extension)

- [x] (2026-12-09) **Search** as you type, Term and Definition modes, same ranking (shared `rankTerms`), accent- and case-insensitive, highlighted matches, result count announced, clear button, "Show more", glossary picker with "All sources" (remembered), "Try" examples on the empty screen
- [x] (2026-12-09) **Result and term detail:** term, full form, definition, domain tag, aliases and the alias that matched, source reference, glossary, author credit; Copy puts the definition on the clipboard and shows "Copied to clipboard". Two columns from 720 px, full-width view with Back on phones
- [x] (2026-12-09) **Browse A-Z** with letter headers and quick jump: every term of the chosen glossary (or all), the same opened-term panel with Copy, Edit and Delete, Add term, locked and empty states; the glossary picker, result row and term dialogs are now shared with search
- [x] (2026-12-09) **Add, edit and delete a term**; duplicate-ID safety as fixed in 1.1.0 (unit-tested: ids are never reused after a deletion). Add from the glossary list, from the search screen, and from a no-results search (term pre-filled); Edit and Delete on the opened term, with a confirmation for delete; editing keeps domain, aliases and source reference; PIN-protected glossaries cannot be edited until unlocked
- [x] (2026-12-09) **Glossaries screen:** list, active glossary marked "Searching", "Search all glossaries", term counts, last loaded time, author; opens from the header
- [x] (2026-12-09) **Add a glossary:** from a CSV or JSON file (button and drag and drop anywhere on the page), from a TermBox JSON pack, from a web address (https only, 5 MB, 20 s, already-have-it check), create an empty glossary
- [x] (2026-12-09) **Check for updates** on a glossary loaded from a web address: counts new, changed and removed terms, asks before replacing
- [x] (2026-12-09) **Export** any glossary to CSV or JSON (Download menu on each glossary; the JSON keeps the author)
- [x] (2026-12-10) **PIN protection:** set (PIN twice, then a recovery key shown once that must be confirmed saved), lock now, unlock, forgot PIN (recovery key, then a new PIN), remove; same encryption as the extension and the iPhone app (`packages/core/src/secure.ts`). A protected glossary can be edited while unlocked and stays encrypted; locked it shows a notice with an Unlock button in search, browse and the list. It stays unlocked in the tab and locks when the tab or browser is closed, so there is no timer setting on the web
- [x] (2026-12-10) **Backup and restore** of the whole library (same file format as the iPhone app, shared code in `packages/core/src/backup.ts`): Settings, Backup; restore adds what is missing and changes nothing; protected glossaries stay encrypted in the file; shows when the last backup was made
- [x] (2026-12-10) **Languages:** the 12 built-in languages and installing a language pack from a JSON file (code naming, replace asking first, remove, falls back to English); kept between visits
- [x] (2026-12-10) **Display settings:** appearance System/Light/Dark (System follows the computer live), text size; the More menu's dark mode entry uses the same choice
- [x] (2026-12-10) **About:** version, licence, website and source links, privacy and terms links, credits for glossaries with an author and language packs; outside links open in a new tab
- [ ] (2026-12-10 keyboard pass, `tests/keyboard.spec.ts`, 19 tests in Chrome and Safari's engine: every control on every screen is reachable with Tab; found and fixed: no way past the header (skip link added), Enter on a result left focus in the list so Copy, Edit and Delete were dozens of Tab presses away in the two-column view (focus now moves to the opened term, Escape returns), focus was lost when a term was opened on a phone and when Back was used in Browse, and the Help contents links left focus on the link) (done 2026-12-09: `/` focuses search, arrow keys, Home and End move through results, Enter opens, ArrowUp from the first result returns to the box; dialogs and menus close with Esc) Keyboard: `/` focuses search, arrow keys move through results, Enter opens, Esc closes dialogs; all documented in Help (documented in the Help page, 2026-12-10)
- [x] (2026-12-10) **Import by link:** `#/import?url=...` opens the import screen (the web equivalent of `termbox://import`), so the landing site's glossary buttons can offer "Open in TermBox on the web". It shows the address that will be requested (a GitHub file page becomes the file) and downloads only after the person chooses; refuses non-https, credentials and non-glossary pages; already-have check; blocked sites point to Add from file. The link to put on a button is `https://fuatyazar.com/termbox/web/#/import?url=` + the address with `encodeURIComponent`

## 5. Web-specific work

- [x] (2026-12-09) **Web address import and CORS:** a web page can only fetch addresses that allow it (the extension could fetch any). Raw GitHub files work. A blocked site gives a clear message pointing to Add from file (tested with a blocked request)
- [x] (2026-12-10) Installable web app (PWA): manifest (`start_url` and `scope` `/termbox/web/`), icons (192, 512, maskable 512, Apple touch icon, favicon), service worker generated at build time (`apps/web/sw/sw.template.js` + plugin in `vite.config.ts`) with scope `/termbox/web/`, works offline after the first load; Settings has an Install button where the browser offers one and the Safari instructions elsewhere. For hosting: serve `sw.js` with `Cache-Control: no-cache` so updates are noticed
- [x] (2026-12-10) Offline test: no network after the first load, reload, every screen opens from its own address, search works, editing works and is still there when back online, fonts saved, other sites' downloads untouched (`tests/pwa/offline.spec.ts`, run against the built app on port 5175)
- [x] (2026-12-10) Update flow: a new version waits until the person chooses; a notice with Reload to update appears; the old saved copy is removed after the switch; no notice on the very first install (tested by changing the real worker file)
- [x] (2026-12-10) Backup reminder: after 5 changes (a glossary added, removed or created, a term added, edited or deleted, an update applied) with no backup in the last 14 days; Back up now or Remind me later (quiet for 14 days); shown on search, browse and glossaries, not on Settings; rules in `src/reminder.ts`
- [x] (2026-12-10) Message about browsers that may clear data (Safari) with the Home Screen install steps, in Settings; Settings also shows storage status (kept or not promised, space used) with a button to ask the browser to keep the data; Help explains it
- [ ] Share a glossary by file only (no link sharing in the first version)

## 6. Suggestions and ideas form

- [x] (2026-12-10) Channel chosen: email. Built as a "Send a suggestion" card on Help: **Write an email** opens the mail app with the address, a subject and a short body with the app version; **Copy the address** is the fallback for webmail. No type or glossary fields: the person writes what they want
- [x] (2026-12-10) The card says the email app opens, that TermBox sends nothing itself and that the message tells us only what the person writes (tested: no request leaves the page)
- [x] (2026-12-10) Spam: nothing to protect. There is no form or endpoint; abuse can only reach the mailbox, which has its own filters
- [x] (2026-12-10) No outside service, so `PRIVACY.md` needs no new entry (it already describes the person's own mail app)

## 7. Quality

- [x] (2026-12-10: 157 unit tests and `npm run check` passes) Unit tests for every new module; `npm run check` passes
- [x] (2026-12-10: 411 browser tests now, each run in Chrome and in Safari's engine; the earlier breakdown of 188 is out of date) (2026-12-09: 188 browser tests so far: design gallery 19, search 19, glossaries 25, terms 13, browse 10, settings 12, backup 7, PIN 13, guide 12, import 16, offline 12, data protection 15, policy 5, hostile content 4, limits and round trip 6; all in `npm run check`) End-to-end tests (Playwright) for search, browse, add and edit, import, export, PIN, backup and restore, languages, dark mode
- [ ] (gallery, dialog, menu, search, glossaries and the term dialogs pass in light and dark, 2026-12-09) Accessibility tests (axe) in light and dark, on every screen and dialog; keyboard-only pass; screen reader pass (VoiceOver and NVDA) (checklist for the owner's pass: `docs/WEB-SCREEN-READER-CHECKLIST.md`)
- [ ] (2026-12-10: the whole browser suite now also runs in WebKit, Safari's engine, as part of `npm run check` (one-time `npx playwright install webkit`); found and fixed in the app: a closed dialog left focus on the page in Safari; the saved preferences finishing their load could undo a choice made a moment before (language, theme, text size); the app kept its database open when something wanted to delete or upgrade it (now released and reopened); a screen change made in the first moments after load could be missed. Not done: Firefox (Playwright's Firefox build does not start on this machine; run with `TERMBOX_FIREFOX=1 npx playwright test --project=firefox` elsewhere, or check by hand), Edge is Chrome's engine, and real Safari on a Mac and Safari and Chrome on a phone) Browser matrix: current Chrome, Edge, Firefox, Safari on a computer, and Safari and Chrome on a phone
- [x] (2026-12-10) Performance: measured with 10,000 to 30,000 terms: import under 1 s, search 8 to 47 ms, typing 18 characters 96 ms, Browse opens in 0.7 s, letter jump 11 ms; a test with 20,000 terms keeps time limits. Files over 5 MB are refused with a message (about 30,000 typical terms). First load is about 127 KB gzipped (script) plus fonts
- [x] (2026-12-10) Storage test: a full browser now says "There is no room left to save this… Nothing was changed" instead of the wrong "could not read the file" (fixed), and the same file is added once there is room; after site data is cleared the app starts again like a first visit with the five built-in glossaries
- [x] (2026-12-10) Round trip: the three apps share one import/export/backup package; the web test downloads a glossary with commas, quotes, line breaks, accents, Japanese and a snowman as CSV and as JSON and opens it again with every term identical. Opening the files by hand in the real extension and iPhone app stays in the device review

## 8. Documents and legal

- [x] (2026-12-10) `PRIVACY.md`: web version added (what is stored where, loading the page, adding from an address, nothing else; suggestions are the person's own email, so no outside service)
- [x] (2026-12-10) `TERMS.md`: web version added, with the backup responsibility
- [x] (2026-12-10) `USER-GUIDE.md`: Web row, "On the web" notes in sections 1, 4, 5, 7, 8, 9 and a new "keeping your glossaries safe" part
- [x] (2026-12-10) `README.md`: platform table (Web: coming soon)
- [ ] (2026-12-10: entry written under Unreleased; set the date and version at release) `CHANGELOG.md`: user-facing entry at release
- [x] (2026-12-10, committed in `fuat-landing`, not pushed) Landing page (`fuat-landing`): "Open TermBox on the web" button (hero and bottom call to action) and "Add on the web" on every glossary, both hidden until `webAppReleased` is set to true in `src/content/termbox-glossaries.json` (`?app=preview` shows them for testing); checked on the built site, the link opens the web import confirmation

## 9. Hosting at fuatyazar.com/termbox/web

- [x] (2026-12-10) Script in this repository: `npm run deploy:web` (scripts/deploy-web.mjs) builds `apps/web`, replaces `fuat-landing/public/termbox/web/` and writes `fuat-landing/termbox-web-headers.json`; it commits and pushes nothing
- [x] (2026-12-10, change is in the landing working folder, not committed there) Landing repository: rewrites for `/termbox/web` and `/termbox/web/`, and the app's headers read from `termbox-web-headers.json` after the site-wide ones. The landing server removes a trailing slash, so the app's service worker, manifest and scope now cover `/termbox/web` with or without it (header `Service-Worker-Allowed`)
- [x] (2026-12-10; real address checked after the deploy, see the next item) Check the page, the service worker scope, the manifest and the icons: page 200, worker takes control with scope `/termbox/web`, icons load, app opens offline at `/termbox/web`, `/termbox/web/` and with a `#` screen, headers and `no-cache` for `sw.js` as intended. The Vietnamese font is not kept offline by design
- [x] (2026-12-10) Finding at the first real deploy: Amplify serves everything in `public/` from its CDN, so Next.js headers and rewrites do not apply to those files (`/termbox/web` gave 404 and `sw.js` had no `Service-Worker-Allowed`). Fixed: the pages and the service worker live in `fuat-landing/termbox-web/` and are served by a route handler (`src/app/termbox/web/[[...path]]/route.ts`) with the build's headers; scripts, styles, icons and the manifest stay static in `public/`. `npm run deploy:web` writes both places. Tested on a standalone server with no `public/` folder, like the host. Checked at the real address (https://www.fuatyazar.com/termbox/web) after the second deploy: page 200 with the security headers, worker takes control with scope `/termbox/web`, icons load, app opens offline with and without the slash, the embed loads in a page on another site while the app and landing pages refuse framing
- [ ] Later: let the landing build fetch and build `apps/web` itself, so built files are not committed

## 10. Release

- [x] (2026-12-10 launched: flag set, projects summary and demo link updated, README and USER-GUIDE rows flipped; the `/termbox` page already says "Web version … coming soon" and switches to "Also on the web" with the buttons when the flag is set) At launch in `fuat-landing`: set `webAppReleased` to true in `src/content/termbox-glossaries.json`; update the static summary of TermBox in `src/content/projects.json` (line ~93, still says extension and iPhone only); remove `noindex` from the app (`apps/web/index.html`) and redeploy with `npm run deploy:web`; (the sitemap adds `/termbox/web` and `/termbox/on-the-web` by itself when the flag is true; rehearsed 2026-12-10 in a local build: home hero and card, web page button, glossaries buttons, sitemap, share card all switch correctly); flip the Web rows in README and USER-GUIDE from "Coming soon"; push the landing repo and sync the prod fork (see memory: landing deploy)
- [x] (2026-12-10) Remove `noindex`, add the site to the sitemap and the landing page
- [ ] Final check on every browser in section 7
- [x] (2026-12-10) Tag the release and write the changelog entry (Web 1.0.0, tag `web-v1.0.0`)
- [ ] Watch for questions about sync or sharing before deciding on stage 2 (accounts and sync, see the brief)

## 11. Embeddable version (idea, later)

Idea recorded 2026-12-09: other websites embed a TermBox glossary search. Not part of the first release; do the design work so it stays easy.

- [x] (2026-12-12, accepted as done: the embed uses its own in-memory store) Keep every screen free of direct storage calls: screens take a store and a glossary as input (the `KeyValueStore` interface already allows an in-memory store)
- [x] (2026-12-10) Embed model decided: **iframe** first, as a separate page `embed.html?src=…&theme=…&lang=…` (not a `#/embed` route: framing rules and the service worker are per path, and it gets its own small entry). Web component still to do: **iframe** first (isolated, simplest), then a **web component** `<termbox-glossary src="...csv or json address..." theme="light|dark|auto" lang="en">` using Shadow DOM so the host page's styles cannot break it
- [x] (2026-12-10; search, copy and A–Z browse done, with a `view` option) Embed mode: search, browse and copy only; no editing, no PIN, no add or import, no backup; no first-launch glossaries; the glossary comes from `src` (or inline JSON/CSV)
- [x] (2026-12-10, tested: no storage, no cookies, only the glossary request) The embedded copy keeps its data in memory; it cannot see the visitor's own library, because storage belongs to the host site's origin
- [x] (2026-12-10, as the page `embed.html` with query options) Route `#/embed?src=...&theme=...&lang=...` in `apps/web` (the iframe address)
- [x] (2026-12-10, checked with a real cross-origin frame: the embed loads, the app and the landing pages are refused) Landing site: allow framing for `/termbox/web/` embed only (currently `X-Frame-Options: DENY` for every path); use `Content-Security-Policy: frame-ancestors` instead; keep DENY elsewhere
- [x] (2026-12-10, in USER-GUIDE section 16 and the embed's own message) `src` must allow cross-site requests (CORS) when it is on another site; document this, and show a clear error when it does not
- [x] (2026-12-12 ticked) (2026-12-10: separate entry without settings, backup, editor, PIN or storage code, tested; now 80 KB compressed shared plus about 3 KB for the chosen language, tested that only one language file is fetched) Small and fast: separate light build for the embed (no settings, backup or editor code)
- [ ] (2026-12-12: CSS variables left out on purpose until someone asks for custom colours; the rest works) (2026-12-10: `theme`, `lang`, `view`, `height` and `label` options on the `<termbox-glossary>` tag and the Powered by TermBox link are done; CSS variables are not, the look comes from the page inside the frame) Theme options through attributes and CSS variables; link back to TermBox ("Powered by TermBox"), switchable off is the publisher's choice to decide later
- [ ] (2026-12-10: axe in light and dark on search, results and an opened term, phone width, works in an iframe, Chrome and Safari's engine; a screen reader pass is still to do; the embed is a named region instead of a main landmark when framed, found by the axe check on a host page) Accessibility and keyboard checks inside the iframe and the web component
- [x] (done 2026-12-10: USER-GUIDE section 16, and the live preview with snippet on /termbox/developers) (2026-12-10: USER-GUIDE section 16 with a snippet; the landing page with a live preview is still to do) Embed guide page with copy-paste snippets and a live preview; add to the user guide and the landing page
- [x] (2026-12-10) Privacy: the embed makes no requests except fetching the glossary; no cookies, no tracking; say so in `PRIVACY.md`

---

## Risks to watch

- Browser storage can be cleared by the user or the browser; backup is the safety net
- Web address import is limited by CORS
- One origin (`www.fuatyazar.com`) is shared with the landing site; prefix keys and avoid collisions
- The extension screens are in one large file (`popup.tsx`); copy ideas, not the file, and share logic through `packages/core`
