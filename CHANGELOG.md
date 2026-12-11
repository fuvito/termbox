# TermBox — Changelog

All notable changes to this project are documented here.

---

## [Unreleased]

### Changed
- Web: on the search screen the glossary picker and the two add buttons no longer wrap onto separate lines: one **Add terms** menu (Add term, Add many) sits beside the picker, as in Browse
- Web: Browse keeps a bar in view while you scroll: the glossary, the term count, one **Add terms** menu (Add term, Add many) and the letters A–Z as one row that marks the letter you are reading; a **Back to top** button appears after a long scroll, and on wide screens the opened term stays beside the list
- iPhone: on a wide screen (an iPad, or a phone turned sideways) every screen keeps its content in a centred, readable column instead of running the full width

### Fixed
- All products: counts now say "1 term" instead of "1 terms" (and "1 change" in the backup reminder) in English, German, Spanish, French, Portuguese, Kiswahili and Kinyarwanda. Language packs can give a singular and other plural forms for a text (`key.one`, `key.few`, …); packs made before keep working

### Added
- All products: CSV files separated by semicolons or tabs (Excel in many countries saves with semicolons) are now read when added from a file or a web address; the header line decides the separator
- iPhone: protected glossaries also lock after a time without a touch (Settings: 1, 5, 15, 30 minutes or never; default 15), in addition to locking after leaving the app
- iPhone: **Copy when opening a result** (Settings, on by default); Search now copies like Browse did
- iPhone: **More fields** when adding or editing a term: other names (aliases), domain and source reference
- TermBox for iPhone 1.0.0: the same glossary lookup as an iPhone app, with five built-in glossaries, add from file or web address, PIN protection and backup (submitted to the App Store, review pending)

### Changed
- Mobile: a share link or address for a glossary you already have now says so and offers **Open** (and **Check for updates**) instead of adding a second copy

## [Web 1.5.0] — 2026-12-10

### Added
- **Add many** (Search and Browse screens, when a glossary is chosen): a table to add many terms at once, one row per term (term, full form, definition, other names). Paste rows copied from a spreadsheet, or type; Enter moves down a row, Tab from the last cell adds a row. Incomplete rows block saving and are named; terms that repeat a row above or are already in the glossary are pointed out but still added. One save adds them all

## [Web 1.4.0] — 2026-12-10

### Added
- Protected glossaries lock after a time without use (Settings: 1, 5, 15, 30 minutes or never; default 15), as in the browser extension. A tab left in the background counts as unused
- **Copy when opening a result** (Settings, on by default): opening a result copies its definition, as the browser extension does; turn it off to copy only with the Copy button

## [Extension 1.2.0] — 2026-12-10

### Added
- Browser extension: the Glossaries screen shows the date of your last backup, and after five changes without a recent backup a reminder offers **Back up now** or **Remind me later** (14 quiet days), as on the web
- Browser extension: **Edit** on a result opens the same dialog as adding a term, with **More fields** (other names, domain, source reference); it opens with them shown when the term has them
- Browser extension: adding a term opens a dialog (the glossary list stays visible, the dialog stays open for several terms); **More fields** adds other names (aliases), domain and source reference
- Browser extension: back up all glossaries to one file and restore from it (Glossaries screen); the file is the same as the web and iPhone backup, and protected glossaries stay encrypted
- Browser extension: protected glossaries lock again after a time without use (choose 1, 5, 15, 30 minutes or never in the **⋯** menu; default 15)
- Browser extension: a setting to stop copying the definition when you open a result (**⋯** menu)
- Browser extension: a keyboard shortcut opens TermBox (Ctrl+Shift+K, Command+Shift+K on Mac; change it at chrome://extensions/shortcuts); About shows the key

### Fixed
- Browser extension: terms that were saved with a repeated id by versions before 1.1.0 (so that editing or deleting one changed another) are repaired when the glossary is opened
- Browser extension: the search box now has focus when the popup opens, and a remembered search is selected so typing replaces it
- Browser extension: a full storage no longer fails silently; importing a file or adding a term now says "Not enough storage space" and no empty glossary is left behind (English only for now)
- Browser extension: the Language and PIN dialogs now take focus, keep it inside, close with Escape and give focus back; changing screen moves focus to the screen title, so keyboard and screen reader users know where they are
- All products: the outline of text fields is a little darker, so the fields are easier to see (extension, web and iPhone)
- Browser extension: every text field now shows a visible ring when you reach it with the keyboard, on every screen (it was only in Search)
- Browser extension: a long word with no spaces is wrapped in "No results", the page language follows the chosen language for screen readers, and the glossary badge and the lock icons are easier to see

### Changed
- Browser extension: the unused "load from a web address" code and the website-access permission it declared are removed; the extension now asks only for `storage`
- Browser extension: when more results exist, the result line shows "Results: 10 / 42" instead of "10+"
- Browser extension: each glossary in the Glossaries screen has one **Actions** menu (Add term, CSV, JSON, Delete in red, last) instead of four small icons; the definition of a new term can have several lines
- Browser extension: the glossary button above the search box is now a list: pick a glossary or **All glossaries** without leaving the search, or choose **Manage glossaries…**
- Browser extension and iPhone: "sources" is now "glossaries" everywhere you see or hear it (for example **Glossaries**, **Manage glossaries**, **All glossaries**, **Delete glossary**); the Kinyarwanda and Kiswahili wording needs a native check

## [Web 1.3.0] — 2026-12-10

### Added
- **More fields** when adding or editing a term: other names (aliases, separated by `;`), domain and source reference; a search for an other name finds the term. The section opens by itself when you edit a term that has them

### Changed
- The outline of text fields is a little darker, so the fields are easier to see

## [Web 1.2.1] — 2026-12-10

### Added
- `@termbox/glossary` (new npm package, 1.0.0): the `<termbox-glossary>` tag can now be loaded from a CDN such as jsDelivr or imported in a bundle; the search is still shown from fuatyazar.com, and `data-embed` on the script tag points it at a self-hosted copy (not published to npm yet)

## [Web 1.2.0] — 2026-12-10

### Added
- Web: **About** links to the browser extension, the iPhone app and the page about putting a glossary on your own website
- Web: a notice appears while you are offline, saying TermBox still works
- Web: the search screen says your glossaries and searches stay on this device, and the More menu shows when you last made a backup (it opens Settings)
- Web: printing a term, results or the A–Z list prints only the content, without the header and buttons

## [Web 1.1.0] — 2026-12-10

### Changed
- Web: each glossary on the **Glossaries** screen now looks the same: a main **Search** (or **Unlock**) button and one **Actions** menu with Download CSV/JSON, Add term, Check for updates, PIN protection and **Delete glossary** (last, in red); the **Searching** tag sits under the name on every row
- All products (English and the other 11 languages): "sources" is now "glossaries" everywhere you see or hear it (for example **All glossaries**, **Manage glossaries**, **Delete glossary**). The Kinyarwanda and Kiswahili wording is new and still needs a native speaker to check it
- Web: when there are more results than shown, the list says **Showing 10 of 18**
- Web: cards have a soft shadow; placeholder rows show while your glossaries open; a small **/** badge in the search box (on computers) teaches the search shortcut
- Web: when your browser can install TermBox as an app, **Install** appears in the More menu

## [Web 1.0.1] — 2026-12-10

### Fixed
- Web: a very long word or pasted address no longer makes the page scroll sideways on a phone
- Web: opening Glossaries directly no longer flashes an unfinished "Coming soon" screen
- Web: the developer design gallery is no longer part of the public app
- Web: opening **Add from URL** without an address now shows a field to type it in
- Web: an unknown address goes back to search instead of showing Search under the wrong address
- Web: the storage error message now says what to try and has a **Try again** button

### Changed
- Web: every screen has its own page title, and changing screen moves focus to the page heading, so screen readers announce where you are
- Web: on a computer the header names **Browse** and **Glossaries**; Help has its own question-mark icon
- Web: the first visit on a phone is shorter, so the search box is visible; the welcome button now says **Start searching**
- Web: the term pane opens beside the results from 960 px wide (was 720 px), so its buttons no longer wrap on a tablet; Help is centred on wide screens
- Web: the dialog button after adding a term says **Close** (English)
- Web: shared links show a title, description and picture, and a page without JavaScript explains what to do
- Web: loads about 27% less on the first visit; a language other than English is downloaded only when you choose it

## [Web 1.0.0] — 2026-12-10

### Added
- `<termbox-glossary>`, a web component for the embeddable glossary search: one script and one tag instead of an iframe snippet, with `theme`, `lang`, `view`, `height` and `label` options
- `@termbox/search` 0.1.0 on npm, with the TermBox search, import and ranking code, without encryption, backups or storage
- TermBox on the web (fuatyazar.com/termbox/web): the same lookup in any current browser, with the five built-in glossaries, add from file or web address, create and edit terms, Browse A–Z, PIN protection, backup and restore, 12 languages, dark mode, offline use and install as an app. Your data stays in the browser; a backup reminder and storage status help keep it safe

## [1.1.0] — 2026-12-06

### Changed
- New look for the popup header and search: three icon buttons (Browse A–Z, Glossaries, **⋯ More** with text size, dark mode, language and About), the active glossary shown as a button above a larger search field with a clear button inside it
- Every screen now uses the same header: a round back button with an arrow icon, and the glossary row buttons (lock, refresh, add term, download, delete) are icons instead of text symbols and emoji
- Screen reader support: the number of results and "no results" are announced, the current search mode is exposed, results open from the keyboard, dialogs are labelled, and low-contrast text in the header and dark mode is fixed. Automated accessibility checks (axe) now run in the tests
- Mobile: form fields are labelled and headings are marked for screen readers; on Android the fields now stay above the keyboard
- Dark mode now starts from the system setting (until you choose light or dark in the ⋯ menu)
- Result cards have more space, a larger term and pill-shaped domain tags
- Muted text is darker in light mode and lighter in dark mode so it is readable (4.5:1 contrast), and keyboard focus is now visible
- Search now runs as you type, and switching between Term and Definition updates the results at once. The search button is gone; Enter is no longer needed
- More results than the first 10 can be reached with **Show more**

### Added
- Opened results show visible **Copy**, **Edit** and **Delete** buttons, so editing no longer depends on right-clicking (the right-click menu still works)
- The part of a result that matches your search is highlighted (the term in Term mode, the definition in Definition mode), including when accents are ignored. A result found through an alias says which alias matched
- Searching ignores accents and case in both directions (`cafe` finds `Café`, `istanbul` finds `İstanbul`, `strasse` finds `Straße`, `isik` finds `Işık`) and extra spaces
- Dark mode: a definition you just copied is readable again (dark text on the yellow highlight)
- A single letter now finds terms that are exactly that letter, such as `R` or `C`

### Fixed
- Adding a term after deleting one could reuse an existing term ID, so editing or deleting one term could affect another. New terms now always get an unused ID. Duplicates already saved are not repaired.

### Notes
- The repository is now an npm workspaces monorepo (`apps/extension`, `apps/mobile`, `packages/core`). The extension itself is unchanged apart from the fix above. The TermBox mobile app for iOS and Android is in development and not released.

---

## [1.0.6] — 2026-10-24

### Added
- **Firefox support** — publish to Firefox Add-ons (AMO) via `npm run package:firefox`; produces `termbox-firefox.zip` with Firefox-compatible manifest (background scripts, gecko block injected at zip time without modifying `dist/`)
- **Firefox: file import workaround** — Firefox closes the extension popup when a file dialog opens; "Add from file" now opens a small `importer.html` window that survives focus loss, saves the file to `chrome.storage`, and hands it back to the popup on reopen
- **5 bundled sample glossaries** — all five CSV files are included in the Chrome and Firefox packages and auto-loaded on first install; AI / ML is set as the default active source:
  - `artificial-intelligence-and-machine-learning.csv` — expanded AI / ML glossary
  - `biotest-diagnostics.csv` — IVD / medical device acronyms with expanded forms
  - `cybersecurity.csv` — 674 terms across application security, cryptography, network security, cloud security, GRC, identity, and incident response
  - `software-engineering-cloud-devops.csv` — 528 terms covering software engineering, cloud infrastructure, DevOps, observability, and architecture
  - `finance-business-intelligence.csv` — 715 terms spanning accounting, banking, tax, financial risk, BI analytics, and regulation
- **Dev server mirrors production** — `npm run serve` now auto-loads all five default glossaries on first open, exactly as the installed extension does; visit `http://localhost:5173/popup.html?reset` to wipe stored data and re-run the first-install flow

### Changed
- Sample CSV files renamed to cleaner, descriptive filenames (e.g. `cybersecurity-acronyms.csv` → `cybersecurity.csv`, `ai-ml-expanded.csv` → `artificial-intelligence-and-machine-learning.csv`)
- Default active source on first install changed from "first source" to **AI / ML**

### Fixed
- Firefox "appears to be corrupt" install error — manifest is now transformed for Firefox: `background.service_worker` replaced with `background.scripts`, `optional_host_permissions` removed (both unsupported before Firefox 128)
- Clearer error when a language pack JSON is loaded via "Add from file": now says "This file is a language pack — use the 🌐 button" instead of the raw technical error
- Default glossaries now auto-load when installing as an unpacked extension via **Load unpacked** (Chrome) or **Load Temporary Add-on** (Firefox) — previously only worked for the packed zip

---

## [1.0.5] — 2026-10-24

### Added
- **12 built-in languages** — English, German, Spanish, French, Japanese, Korean, Portuguese, Kinyarwanda, Kiswahili, Turkish, Vietnamese, Chinese (Simplified)
- **Language picker modal** — click the globe icon (🌐) in the header to switch language; replaces the old click-to-cycle button
- **Custom language pack loading** — install any language from a `.json` file; codes are normalized to 3 uppercase characters (padded with `#` if shorter)
- **Glossary source packs in JSON** — load a glossary source from a `.json` file (in addition to CSV); supports `_name`, `_author`, `_url` metadata fields
- **CSV author credits** — add `# author: Name` and `# url: https://…` comment lines at the top of a CSV file; the information is stored with the source and displayed in the About page
- **Author credits in About page** — a Credits section lists authors of loaded glossary sources and installed custom language packs
- Language packs support an `_author` field; installed custom pack authors are shown in the About page Credits section

### Changed
- About page is now scrollable when content exceeds the popup height
- Language button in header changed from cycle-click to modal picker

---

## [1.0.4] — 2026-10-23

### Added
- **Browse view** — A–Z alphabetical term list accessible from the header; sticky letter headers, click any term to copy its definition and expand aliases / source reference
- Inline delete confirmation for glossary sources — no accidental removals
- Duplicate source names are auto-disambiguated: loading the same CSV twice yields "Name" and "Name - 2", then "Name - 3", and so on

### Changed
- Icon redesigned: T inside a white box outline on the BRAND blue background — all three sizes (16 px, 48 px, 128 px) and the promo tile updated to match
- Popup root given 12 px rounded corners
- Search mode selector replaced by a pill segment toggle (Term / Definition)
- Header buttons reorganised with a visual separator between font/theme controls (A−, A+, ☾/☀) and navigation (Az, ≡, ⓘ)
- Source rows highlight on hover; clicking anywhere on the source name or term count now selects the source (previously required clicking the radio button precisely)
- Result rows in Search and Browse views animate background on hover
- About screen logo updated from "TB" text to the T-in-a-box SVG

---

## [1.0.3] — 2026-10-22

### Added
- PIN protection for any glossary source — terms are encrypted with AES-256-GCM (Web Crypto API)
- Recovery key shown once during PIN setup — use it to reset PIN if forgotten
- Unlocked state persists for the browser session; re-entry required only after browser restart
- Locked sources show a padlock screen in search; selecting, adding terms, downloading, or deleting requires the PIN

---

## [1.0.2] — 2026-10-22

### Added
- Create a glossary from scratch directly inside the extension (no CSV required)
- Add terms manually — term, full form, and definition via the Sources panel
- Copy definition to clipboard on click, with yellow highlight feedback
- Export any loaded glossary back to CSV (↓ button per source)
- Active source name shown as subtitle in the popup header
- Terms & Conditions document
- Disclaimer in About view with links to Privacy Policy and Terms & Conditions
- Edit and delete individual terms from search results via right-click context menu
- Delete confirmation dialog (no browser-native confirm)
- Restore last search query and mode when reopening the popup
- Clear search button (✕) to reset results

### Changed
- "Add from URL" button removed from Sources view (URL loading disabled for security)
- "New glossary" button moved next to "Add from file"

---

## [1.0.1] — 2026-10-21

### Added
- Biotest Diagnostics and AI/ML glossaries bundled and auto-loaded on first install
- Active source name displayed as subtitle in popup header
- CSV export — download any loaded glossary back to a CSV file
- Security notice shown when "Add from URL" is clicked

### Fixed
- Missing `getTerms` import causing CSV download to fail

---

## [1.0.0] — 2026-10-19

### Initial release
- Load glossaries from local CSV files
- Search by term or by definition
- Smart result ranking: exact → prefix → alias → substring
- Multiple named sources — search one or all at once
- Acronym expansion via `full_form` column
- Aliases support via semicolon-separated `aliases` column
- Dark mode, adjustable font size, resizable popup
- Fully offline after first load
- Chrome MV3 extension (Edge compatible out of the box)

---

## Future Releases

Planned features and improvements for upcoming versions. No timeline committed.

| Feature | Notes |
|---|---|
| Safari support | Xcode wrapper via `safari-web-extension-converter` |
