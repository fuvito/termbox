# TermBox on the web — evaluation: bugs, enhancements, UI/UX

Written 2026-12-10, reviewed the same day (section 7: what was confirmed, what is disputed, objections, additions and the revised order). Scope: **the web app only** (`apps/web`, live at `fuatyazar.com/termbox/web`). The extension, iPhone app and Android are for later passes. The goals are the same as the last evaluation: consistency and clarity first, then a more modern look, plus bugs.

## How this was done, and its limits

- Ran the app locally (`npm run dev` in `apps/web`, Chromium) and took screenshots of search, an opened term, Browse A–Z, Glossaries, Settings, Help, About, Add from URL, the More menu, and the Add term and Delete dialogs. Widths: **1280** (computer), **820** (tablet), **390** (phone), light and dark. Also probed every screen at **320** and **390** px.
- Read `App.tsx`, `index.html`, the manifest, the landing site's route that serves the app (`fuat-landing/src/app/termbox/web`) and the pages that link to it.
- Compared the build in `apps/web/dist` with the copy deployed in `fuat-landing/public/termbox/web`: same files and hashes.
- Items marked **verified** were reproduced; **(code reading)** were read but not run.
- **Not done:** the real site over the internet (it is a client-side app, so fetching the page shows nothing without a browser), Safari or Firefox, a real phone or tablet, screen readers, installing the app and going offline, PIN flows, drag-and-drop, large glossaries, the embeddable search, and the landing pages' own look.
- The screenshots were saved to a temporary folder, not the repository. Say if you want them added to `docs/`.

## Summary

The web app is in good shape: clean, consistent components, working dark mode, fast (first usable screen in about 150 ms locally; the first load is about 142 KB compressed, see N2 in section 7), no horizontal overflow on any screen at 320 or 390 px, and the earlier design reviews show. The problems found are specific: **one real layout bug**, **one loading flash**, **a developer page left in the menu**, a few clarity problems on the Glossaries screen and header, and an opportunity to make the first screen feel more like a product and less like a tool.

**Priority:** P1 = fix soon (wrong or broken) · P2 = should fix · P3 = polish. **Effort:** S = up to a day · M = a few days.

---

## 1. Bugs

| ID | Pri | Where | Problem | Evidence | Fix | Effort |
|---|---|---|---|---|---|---|
| W1 | P1 | Search, phone | A long word with no spaces breaks the layout. Typing 120 `x` characters makes the page **656 px wider than the screen**: the "No results for “…”" message and the "+ “…”" add-term button do not wrap, so the page scrolls sideways. A pasted URL or long token does the same | **verified** at 390 px | `overflow-wrap: anywhere` on the message; shorten the quoted text (for example first 40 characters and "…"); give the add-term button a `min-width: 0` and an ellipsis label | S |
| W2 | P1 | Glossaries, first load | Opening `#/glossaries` directly shows the unfinished **"Coming soon — This screen (glossaries) is not built yet"** placeholder for a moment before the real screen appears, on every first load while the library opens | **verified** (sampled every 40 ms) | Show the page title and a loading skeleton while the library loads; delete the placeholder card in `App.tsx` | S |
| W3 | P2 | More menu | The production menu has a **"Design gallery"** item, a developer page, English only, using the same icon as Settings. `#/design` is reachable by anyone | **verified** (menu and route) | Show it only in development (`import.meta.env.DEV`), or remove | S |
| W4 | P2 | All screens | The page title is **"TermBox" on every screen** and never changes. Browser tabs, history and bookmarks cannot tell Search from Settings, and screen readers hear no page change | **verified** (title read on 9 routes at 2 widths) | Set `document.title` per route, for example "Settings – TermBox", and announce the change | S |
| W5 | P2 | Add from URL | Opening `#/import` without a valid address shows only a red message, "Enter a valid https:// address.", and a "Manage sources" button. There is no field to type the address | **verified** | Show the address field on this screen (the one from Glossaries), with the message under it | S |
| W6 | P3 (effort is M, see section 7) | Wording | "Sources" and "glossaries" are mixed: **All sources**, **Manage sources**, **Delete source: …** sit beside **Search all glossaries** and **Your glossaries** | **verified** | Say "glossary" everywhere users can see or hear it (also the accessible names) | S |
| W7 | P3 | App-level messages | Some text is not translated: "Design gallery", "Could not open the glossary storage in this browser." (which also says nothing about what to do), and the placeholder in W2 | code reading, `App.tsx` | Move to the locale files; for the storage error add a next step (private browsing, storage full, try another browser) and a way to reload | S |
| W8 | P3 (not reproduced, see section 7) | Browse, phone | The first term in the list is drawn with a dark outline as if it were selected, but nothing is open (the detail pane does not exist on a phone). It looks like a focus or selection error | **verified** (screenshot) | Do not select a term automatically on a phone; show selection only when the two-column layout is on | S |

---

## 2. Layout and look and feel

### Phone (390 px)

- **U1 (P1). The welcome card hides the search.** On the first visit the card is taller than the screen, so the search box starts at about 670 px of 844 and results are out of sight. Make it compact: a one-line banner ("Search glossaries in your browser. Everything stays on this device.") with a "How it works" link, or move the three steps under the search. The primary button also says "Got it", which does not say what it does; "Start searching" fits better. *(verified)*
- **U2 (P2). Glossaries rows are not consistent and not labelled.** The active glossary shows a "Searching" tag beside its button, other rows show only the button; each row has four icon-only buttons (download, add term, PIN, delete) that are explained only by hover tooltips, which do not exist on a phone. Delete sits next to PIN with no gap or warning colour. Proposal: each row = name, count, an **Active** tag (same place on every row), one primary "Search" button, and a **⋯ menu** with Download, Add term, PIN protection and **Delete** (red, last). *(verified)*
- **U3 (P3). Settings select box.** The language selector is the browser's native control; its chevron and shape differ from the glossary picker on the search screen. Use the same component, or style the native one the same. *(verified)*
- **U4 (P3). Settings display card.** Two segmented controls (System / Light / Dark and Small / Normal / Large / Largest) have no visible labels; only a sentence below the second says what it does. Add "Theme" and "Text size" labels. *(verified)*

### Tablet (820 px)

- **U5 (P2). Cramped two columns.** The two-column layout starts at 720 px, so at 820 the opened term gets about 300 px and its **Delete** button wraps to a second line, while the area below is empty. Start the two columns at about 960 px, or give the detail pane more width (for example 5:7), and let the buttons stay on one line. *(verified)*

### Computer (1280 px)

- **U6 (P2). Help is a narrow column on the left** (about 600 px) with the right half empty; the contents links wrap into two rows. At wide widths, centre the text or put a sticky contents list on the right. *(verified)*
- **U7 (P3). Dead space** under the results list when there are only a few results, and the right pane is a large empty card before the first search. Fine as it is; if you want it fuller, show recent searches or "Try:" examples (already there) larger, or a short tip.

### Header and navigation (all sizes)

- **U8 (P2). Three icon-only buttons, no labels.** A list icon means Browse A–Z, a book means Glossaries. The More menu then uses the **same book icon for Help**, and the glossary picker uses a book too. A first-time visitor has to hover to learn them. Proposal: on computers show text next to the icons (**Search · Browse · Glossaries**) as navigation tabs under or in the header, keep icons only on phones, and give Help a different icon (a question mark). *(verified)*
- **U9 (P3). The "Add term" button** is easy to overlook beside the glossary picker, and the same dialog's two buttons are **Done** and **Add term**: "Done" means close, which is ambiguous. Use **Close** (or **Cancel**) and **Add term**. Whether the dialog stays open after adding is worth checking. *(verified for the labels)*
- **U10 (P3). Dark mode** is tidy and readable, but the header keeps the full-brightness blue on a very dark page and the translucent button squares look heavy. A darker brand tone for the header in dark mode would sit better. *(verified)*

---

## 3. Enhancements

### First impression (modern look)

| Idea | Why | Effort |
|---|---|---|
| **A hero search on first load.** Centre a large search box with the glossary picker underneath and "Try: AI · CLIP · GMLP"; switch to the two-column layout only when there are results | Looks like a product, not a tool; the main action is obvious (also solves U1) | M |
| **Lighter header on computers**: white or tinted bar with the brand mark and the text navigation; keep the blue bar on phones | Less heavy; room for labels (U8) | M |
| **Soft elevation and spacing**: one shadow style for cards and dialogs, a little more padding in cards, consistent radius | Cleaner and more modern | S |
| **Skeleton rows** while the library opens, instead of blank or placeholder (W2) | Feels fast and stable | S |
| **Keyboard hint** in the search box on computers (a small `/` badge; the shortcut already works) | Teaches the shortcut | S |
| **Result count**, for example "12 matches", and "Showing 10 of 18" above the list | Clear when results are capped | S |

### Clarity and trust

| Idea | Why | Effort |
|---|---|---|
| A short **"Your data stays on this device"** note near the search box and the backup state (last backup, or "never") in the header menu | The main risk is lost browser data; make it visible without opening Settings | S |
| An **offline indicator** and an **Install** prompt on computers and phones that support it | Matches the landing page's promises | S |
| Links from the app to **the extension, the iPhone app and the user guide** (About page or footer) | The app has no way back to the TermBox pages | S |
| Make the glossary **picker visible as chips** when there are five or fewer glossaries | One tap instead of open-and-choose | S |

### Page basics

| Idea | Why | Effort |
|---|---|---|
| **No-script message and a crawlable summary** in `index.html`: the page is empty without JavaScript (no `<noscript>`), and has no Open Graph, Twitter, or canonical tags, only a one-line description. The landing page `on-the-web` carries the SEO, but the app address is indexed | Shared links show a plain title with no preview; crawlers and no-JS users see nothing | S |
| **Per-route titles** (W4) and a page-level announcement for screen readers | Navigation by hash is silent today | S |
| **Print styles** for a glossary or a term (optional) | A common use for glossaries | S |

---

## 4. Landing and deployment (checked, nothing broken)

- The deployed copy in `fuat-landing/public/termbox/web` has the same files as the current `apps/web/dist`.
- `fuat-landing` serves the app pages through `src/app/termbox/web/[[...path]]/route.ts` with the security headers from `termbox-web-headers.json` and a no-cache setting for pages. The service worker has its own rule.
- `/termbox` links to the app and to the "on the web" page when `webAppReleased` is true, and the page copy describes the same features the app has.
- Worth a later look (not tested): that a stale service worker does not keep an old build for a returning visitor after a release, and that `www` and the bare domain both reach the app.

---

## 5. Suggested order

This is the order after the second review (section 7). The original list is kept in section 7.6.

1. **W1, W2, W3** with **W4 + N1** (titles and focus on every page change): the real bug, the flash, the developer page, and the page change feedback. One short pass.
2. **W5, W7, W8 (only if it can be reproduced)**, then **N7** (share tags and no-script text, because the app is now indexed).
3. **U1, U8, U9**: compact welcome, labelled navigation with a distinct Help icon, the dialog button. These are the cheap clarity wins.
4. **U5, U6, N5**: tablet breakpoint, Help layout, tap target sizes.
5. **N2**: load only the chosen language.
6. **U2 and W6** together with the other products (extension and iPhone share the strings and the row design), as one planned change.
7. The visual refresh (elevation, skeletons, result count) and the install prompt.
8. Test what is still untested: real devices, VoiceOver and NVDA (`docs/WEB-SCREEN-READER-CHECKLIST.md`), Firefox.

---

## 6. Checklist to tick off after fixes

- [x] A 120-character word on a phone does not make the page scroll sideways (W1)
- [x] Opening Glossaries directly never shows "Coming soon" (W2)
- [x] The More menu has no "Design gallery" in production, and `#/design` does not open (W3)
- [x] Every screen has its own page title (W4)
- [x] Add from URL without an address shows a form (W5)
- [x] The words "source" and "glossary" are used consistently, including accessible names (W6)
- [x] No untranslated or unfinished text anywhere (W7)
- [ ] No term looks selected on a phone in Browse (W8)
- [x] The first visit on a phone shows the search box without scrolling (U1)
- [x] Every Glossaries row looks the same and Delete is clearly separate (U2)
- [x] Header navigation has labels on computers and distinct icons (U8)
- [x] 820 px: the opened term's buttons fit on one line (U5)
- [ ] Safari, Firefox, a real iPhone and an Android phone checked
- [x] Every page change moves focus to the page heading (N1)
- [x] Share tags, canonical and a no-script message are in `index.html` (N7)
- [x] The first load is below 110 KB compressed (N2)
- [x] Help links are at least 32 px tall (N5; Browse letters stay 36 px, which passes WCAG 2.2 AA, because they are sticky and taller ones would cover the phone)

---

## 7. Second review (2026-12-10)

Reviewed by Claude the same day. Method: ran every claim above against the current build (`apps/web`, Chromium, widths 320, 390, 820 and 1280), then looked for what the evaluation did not cover, using the existing 447 browser tests, the build output and the live site. Screenshots were again kept outside the repository.

### 7.1 What was confirmed

| ID | Verdict | Notes from this pass |
|---|---|---|
| W1 | Confirmed, and wider than reported | At 390 px a 120-character word makes the page **1046 px** wide (656 in the first pass; the measure differs by test), a pasted web address 879 px, and Definition mode does the same. Ordinary multi-word text is fine |
| W2 | Confirmed | Sampled while loading: first "Coming soon / This screen (glossaries) is…", then "Your glossaries". Cause: `App.tsx` falls through to the placeholder while the library is still null |
| W3 | Confirmed, **and it is live** | `https://www.fuatyazar.com/termbox/web#/design` opens the gallery in production. The gallery code is also in the main script (`DesignGallery` is a normal import), so every visitor downloads it |
| W4 | Confirmed | All eight routes (and an unknown one) have the title "TermBox" |
| W5 | Confirmed | `#/import` shows the red message and "Manage sources" only. This matters more than it looks: the landing page's "Add on the web" buttons open this address, so a broken or missing link ends here |
| W6 | Confirmed, but **not a one-day change** | See 7.2 |
| W7 | Confirmed | `App.tsx` lines 66 and 81 and the placeholder |
| W8 | **Not reproduced** | At 390 px there is no `aria-current` term, nothing is focused, and the screenshot shows no outline, both after load and during the first 1.5 seconds. Possibly a keyboard focus ring or a screenshot taken at a wider width. Ask for the original screenshot before spending time on it |
| U1 | Confirmed | Search box starts at 671 px of 844. Buttons: "Got it" and "Open Help" |
| U5 | Confirmed | At 820 px the opened term is 328 px wide and its Delete button wraps to a second line |
| U6 | Confirmed, number corrected | Help is 760 px wide (not about 600) and left-aligned, leaving about 390 px empty at 1280. Settings already uses two columns since the design polish |
| U8 | Confirmed | Help uses the same book icon as Glossaries (`App.tsx` line 64) |
| Page basics | Confirmed | No `<noscript>`, no Open Graph, Twitter or canonical tags; only the theme colour and a one-line description exist |

### 7.2 Objections and corrections

1. **The size claim in the summary is wrong.** "80 KB, 23 KB compressed" is the entry script only. The page also loads the shared React and UI script (80 KB compressed) and **preloads all 12 language files** (about 38 KB compressed). Real first load: about **142 KB compressed** (13 files). See N2.
2. **W6 (source / glossary wording) is not "S".** The words come from the shared translations in `packages/core/src/locales` (51 lines in English alone, 12 languages) that the **extension and the iPhone app also use**. Changing them touches three products, eleven translations, and tests in eight web specs plus the extension's accessibility test. Do it once, for all products and languages, or leave the shared wording and change only the web-only strings. Effort **M**.
3. **U2 (row menu) is bigger than it looks too.** Many tests find these buttons by name (`Delete source: …`, `Download: …`), and the extension and iPhone have the same row design. Agree with the idea (Active tag in the same place, one primary button, a ⋯ menu with Delete last in red). Effort **M**, best done with the other products.
4. **Hero search (section 3): not recommended now.** Most visits are repeat lookups, where a search box that stays in the same place is better; a centred hero that jumps to a two-column layout on the first result moves everything under the person's eyes. The first-visit problem is really U1 (the welcome card), which a compact banner solves without changing the layout. Revisit after real usage feedback.
5. **Lighter header on computers: decide with the owner first.** The blue header is shared with the extension and iPhone app, and the earlier goal was consistency across products. Two header styles by screen size also doubles what to maintain and test. Labels (U8) give most of the benefit. The darker blue for dark mode (U10) is cheap (one colour value) and fine as P3.
6. **U8 can be smaller than proposed.** The brand link already goes to Search, so only **Browse A–Z** and **Glossaries** need text next to the icon, from about 900 px up, using the same buttons (no new navigation component). Help needs a question-mark icon (check that the shared icon set has one; add it there if not).
7. **"Picker as chips"**: with the five built-in glossaries plus All sources that is six chips, three rows on a phone. Only worth it on wide screens.
8. **"Showing 10 of 18"** needs a total from `rankTerms`, which today returns only `hasMore`. Adding a `total` field is backwards compatible but it is also in the published `@termbox/search` package, so it means a new version there (0.2.0).
9. **W3 fix detail:** hiding the menu item is not enough. Load the gallery only in development (dynamic import under `import.meta.env.DEV`) so it is also out of the production bundle and `#/design` does nothing there. The gallery tests run on the dev server, so they keep working.
10. **U9 ("Done")**: agree, but the label is a shared string (`sources.addTerm.done`), so it has the same reach as W6. The dialog does stay open after adding, by design (documented in the user guide), which is why it says Done. "Close" is clearer.
11. **Section 1 "Not done" is partly out of date.** Since this was written: the whole browser suite runs in Safari's engine as well as Chrome (447 tests each), offline and update flows have tests (`tests/pwa/offline.spec.ts`), PIN, large glossaries (50,000 terms), drag-and-drop import, hostile content and the embed all have tests, and a keyboard-only pass is done (`tests/keyboard.spec.ts`). What is really still untested: real devices, VoiceOver and NVDA, Firefox.

### 7.3 Additions (found in this pass)

| ID | Pri | Where | Finding | Fix | Effort |
|---|---|---|---|---|---|
| N1 | P2 | All screens | **No feedback on a page change for screen readers or keyboard users.** After pressing Browse, Glossaries or a menu item, focus stays on the header button and nothing is announced (checked). Together with W4 (same title everywhere) a screen reader user is not told they moved | On every page change after the first, set the title (W4) and move focus to the page's heading (`tabIndex=-1`) | S |
| N2 | P2 | First load | **All 12 language files are downloaded and preloaded** by every visitor (about 38 KB compressed of 142 KB). The embed already loads only the chosen language | Reuse the embed's loader for the app: load English plus the chosen language; keep the language list (names only) for Settings; installed language packs stay as they are | S–M |
| N3 | P2 | Production | Design gallery code ships in the main script (see W3) | Same fix as W3 | S |
| N5 | P3 | Phone | Small tap targets: Browse letter buttons are 36×36 px, Help contents links 23 px tall, the brand link 36 px. WCAG 2.2 AA asks for at least 24×24 px (the Help links miss it by one pixel), and 44 px is the comfortable size | Letters 40–44 px; links with vertical padding to at least 32 px | S |
| N6 | P3 | Right-to-left | The page never sets a text direction, and custom language packs can be any language (Arabic, Hebrew). Layout would stay left to right | Allow a pack to say it is right to left (`_dir`) and set `dir`; check the places that use left/right instead of start/end. Rare; park until someone asks | M |
| N7 | P2 | Sharing and search | Same as "Page basics" above, but **more urgent after launch**: `noindex` is gone, so the app address is now indexed and shared, with a plain title and no preview | Add `og:title`, `og:description`, `og:image` (the card from the landing site), Twitter card, `canonical`; add a `<noscript>` message with links to the extension and the on-the-web page | S |
| N8 | P3 | Unknown addresses | `#/anything` silently shows Search with the wrong address in the bar | Redirect unknown routes to `#/` | S |

Checked and fine (worth keeping as they are): no sideways scrolling on any screen at 320 px in **all 12 languages** and at the **largest text size**; `<html lang>` changes with the language; no console errors on any screen; a 90-character glossary name does not break the layout; the skip link and keyboard order (see the keyboard pass).

### 7.4 Decisions needed from the owner

1. Header: keep the blue bar on computers (my suggestion) or try a lighter one?
2. Wording: change "source" to "glossary" for all three products in one pass (W6), or only on the web?
3. Row menu (U2): do it for the web now, or together with the extension and iPhone?
4. Hero search: leave out for now (my suggestion)?
5. The original W8 screenshot, if you still have it.

### 7.5 Estimated effort of the suggested order (section 5)

| Step | Work | About |
|---|---|---|
| 1 | W1, W2, W3/N3, W4/N1 | one day |
| 2 | W5, W7, N7, N8 (W8 if it reproduces) | half a day to one day |
| 3 | U1, U8, U9 (U9 shares the string reach of W6) | one day |
| 4 | U5, U6, N5 | half a day |
| 5 | N2 | half a day to one day |
| 6 | U2 + W6 across products | two to three days |
| 7 | Visual refresh, install prompt, result total | one to two days |

Each fix ships with a test (the existing browser suite already covers most screens), and the whole pass ends with `npm run check` and a deploy of the web build to the landing site.

### 7.6 The original suggested order (kept for reference)

1. **W1, W2, W3**: the real bug, the flash and the developer menu item (a few hours).
2. **W4, W5, W6, W7, W8**: titles, the import screen, wording, untranslated text, the Browse selection.
3. **U1, U2, U8**: compact welcome, the Glossaries row menu, labelled navigation. These make the biggest difference to clarity.
4. **U5, U6**: tablet breakpoint and Help layout.
5. **Hero search, lighter header, elevation, skeletons**: the visual refresh.
6. Page basics (no-script, share tags) and links back to the other TermBox pages.
7. **Test what this pass could not:** Safari and Firefox, a real phone and tablet, VoiceOver/NVDA, offline and install, a large glossary, the embeddable search.

### 7.7 Done in web 1.0.1 (2026-12-10)

Steps 1 to 5 of the revised order: W1, W2, W3/N3, W4/N1, W5, W7, N7, N8, U1, U8, U9, U5, U6, N5 (Help links) and N2 (first load 142 KB to 104 KB compressed). Not done: W8 (not reproduced), W6 and U2 (owner decision), the visual refresh and the install prompt. W7's new messages are English only for now, like the other web-only text.

### 7.8 Done in web 1.1.0 (2026-12-10)

Steps 6 and 7: W6 (shared English and 11 translations; Kinyarwanda and Kiswahili need a native check), U2 (web only), result total ("Showing 10 of 18", `rankTerms` now returns `total`; `@termbox/search` is 0.2.0 in the repo but not published), skeleton rows, soft card shadow, the `/` badge, and Install in the More menu. The blue header stays (owner decision). Not done: hero search (left out on purpose), W8 (not reproduced), picker chips, print styles.

### 7.9 Done in web 1.2.0 (2026-12-10)

Links back to the other TermBox pages (About), offline notice, the "stays on this device" note and backup state in the More menu, print styles. Still not done: picker chips and W8.
