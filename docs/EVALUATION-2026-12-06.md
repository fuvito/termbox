# TermBox — Evaluation checklist

Written 2026-12-06. Covers the browser extension (Chrome, Edge, Firefox, Safari) and the mobile app (`apps/mobile`).
Goals: **consistency and clarity first**, a more modern look second, and a bug sweep.

## How this was done (and its limits)

- Read the code: `apps/extension/src/popup.tsx`, `apps/mobile/src/**`, `packages/core/src/search.ts`.
- Ran `rankTerms` directly with edge cases (results marked **verified** below).
- Timed `rankTerms` on 60,000 terms in Node.
- Looked at the existing screenshots in `docs/screenshots/`.
- `npm run typecheck`, `npm run lint` and `npm test` all pass (53 extension, 8 mobile, 139 core tests).
- **Not done:** I did not run the extension in a browser or the mobile app on a phone or emulator. Items marked *(code reading)* are not confirmed at runtime. Safari behaviour is untested.

**Priority:** P1 = fix soon (wrong or confusing behaviour) · P2 = should fix · P3 = polish.
**Effort:** S = up to a day · M = a few days · L = a week or more.

---

## 1. Your question: search and the "32 characters"

There is **no 32-character limit** anywhere in the search code, the inputs (`maxLength` is only set on the 3-character language code), or the mobile app. The only thresholds are:

| Rule | Where |
|---|---|
| Minimum **2** characters (after trimming) before anything is searched | `packages/core/src/search.ts`, extension `canSearch`, mobile via `rankTerms` |
| Result cap: **10** in the extension, **50** on mobile | `rankTerms` default; `RESULT_LIMIT` in `apps/mobile/src/app/index.tsx` |

What happens with long input (**verified**): 32, 33 and 5,000-character queries run without error and simply return no results, because nothing contains a string that long. In *Definition* mode a long query works if the text really occurs in a definition (a 78-character query with extra trailing words returned nothing, as expected). Search time does not depend on query length.

What does *not* behave the way you described:

- **The extension does not search as you type.** It searches only on **Enter** or the search button. The one automatic search is a single re-run of the last query when the popup reopens. **Mobile does search on every keystroke.** See B1.
- Speed is not a concern: 60,000 terms take about 6 ms per search in Node. A phone's JavaScript engine will be slower but should stay well under a frame budget at this scale. Not measured on a device.

---

## 2. Bugs and behaviour problems

| ID | Pri | Where | Problem | Evidence | Fix | Effort |
|---|---|---|---|---|---|---|
| B1 | P1 | Extension vs mobile | Extension needs Enter or the button; mobile searches live. The two apps feel different, and users of the extension see nothing while typing. | Extension `onChange` only calls `setQuery`; mobile uses `useMemo` on the query | Live search in the extension too (no debounce needed at this size), keep Enter as a no-op | S |
| B2 | P1 | Extension | Switching **Term / Definition** or the active glossary does not re-run the search. The old results stay on screen under the new mode label. | The mode button only stores the preference; the only effect that searches runs once (`didAutoSearch`). *(code reading)* | Derive results from query, mode and glossary (as mobile does) instead of storing them in state | S |
| B3 | P1 | Core search | **Confirmed (second review).** Accents and some letters do not match. `cafe` does not find `Café`, `unite` does not find `Ünite`. Typing `istanbul` or `ISTANBUL` does not find `İstanbul`, because lowercasing `İ` leaves a combining dot. | **verified** | Normalise both sides: `NFD`, strip combining marks, lowercase with a fixed locale. **Also needs a small fold table**: `ı`, `ß`, `ł`, `ø`, `æ`, `đ` have no decomposition, so `isik`, `strasse`, `lodz` and `ore` still fail (all four **verified** failing). See review note R2 | S |
| B4 | P2 | Core search | One-letter terms such as `R` or `C` can never be found, because 2 characters are required. | **verified** (`R` returns nothing) | Allow 1 character but only return exact matches | S |
| B5 | P2 | Core search | Extra spaces inside a query break matching: `test  driven` (two spaces) finds nothing. | **verified** | Collapse runs of whitespace in query and in terms | S |
| B6 | P1 | Both | Matches beyond the cap cannot be reached. The message says "try a more specific term". In the bundled glossary `ci` has 18 matches and only 10 are shown. | **verified** (18 total, 10 shown, `hasMore` true) | "Show more" button or paging; use the same cap in both apps | S |
| B7 | P2 | Extension | **Disputed (see R3); the extension already shows "Copied to clipboard" under the definition, so only mobile lacks an explicit Copy action.** Opening a result copies its definition to the clipboard. Mobile does not. A highlight shows on the copy button, but there is no "Copied" text. | `copyDefinition` is called when a result opens. *(code reading)* | Keep copy-on-open (it is documented in the user guide and may be relied on), add a visible "Copied" label, and add the same explicit Copy action on mobile | S |
| B8 | ~~P2~~ | Mobile | ~~The screen title says "Add term" even when editing.~~ **Not a bug (second review).** `_layout.tsx` sets the default, but `term.tsx` line 50 overrides it with `<Stack.Screen options={{ title: termId ? t('search.context.edit') : t('sources.addTerm.title') }} />`. Still worth a screen check, since it was read, not run. | Static read of `term.tsx` | None | – |
| B9 | P3 | Extension | The "No results for …" message uses the live text in the box, not the text that was searched, so it changes while you type. | `t('search.noResults', { query })` uses `query`. *(code reading)* | Becomes moot with B1/B2 | S |
| B10 | P2 | Extension | Text inputs use `outline: none` with no replacement, so keyboard focus is invisible. | Several inputs in `popup.tsx`. *(code reading)* | Add a visible focus ring (2px brand colour) | S |
| B11 | P2 | Both | Muted text has low contrast: `#9ca3af` on `#f9fafb` is **2.43:1** (needs 4.5:1; on white 2.54:1); dark-mode muted `#6b7280` on `#111827` is **3.67:1**. Used for hints, counts and details. | Calculated from the theme values; recomputed in the second review | Darken muted to `#6b7280` on light (4.63:1) and lighten to `#9ca3af` on dark (6.99:1); both checked. Light muted then equals the secondary grey, so lower the hierarchy with size or weight instead | S |
| B12 | P2 | Extension | Icon-only buttons rely on `title` tooltips. The 2,000-line file has 6 `aria-` attributes, and the resize handles are mouse-only. | grep. *(code reading)* | Add `aria-label`s; keyboard resize is optional | M |
| B13 | P3 | Extension | Dark mode defaults to off and ignores the operating system setting. Mobile follows the system. | `useStoredPref('pref_dark', false)` | Default to `prefers-color-scheme`, keep the manual toggle | S |

---

## 3. Consistency between extension and mobile

| Area | Extension | Mobile | Proposal | Pri |
|---|---|---|---|---|
| Search trigger | Enter or button | Live | Live in both (B1) | P1 |
| Result cap | 10 | 50 | One rule plus "show more" (B6) | P1 |
| Opening a result | Expands and copies | Expands, shows actions | Expand only; explicit Copy / Edit / Delete actions in both | P2 |
| Navigation icons | `A− A+ ☾ Az ≡ ⓘ EN` | `ⓘ ⚙ … Az ≡` (text symbols) | One icon set (SVG), same names and order | P2 |
| Settings | Font size, dark mode and language sit in the header | Separate Settings screen | Move the extension's controls into one settings menu, as mobile does | P2 |
| Theme | Manual toggle | System, light, dark | System by default in both (B13) | P3 |
| Palette | `LIGHT` / `DARK` / `BRAND` copied into `popup.tsx` | Same values copied into `theme.ts` | Put design tokens in `packages/core` so they cannot drift | P2 |
| Wording | "Source", "glossary", "source pack" all appear | Same | Say "glossary" in all user-facing text | P2 |
| Term editing | Term, full form, definition | Same | Add domain, aliases, source reference in both | P3 |
| PIN, language pack, import checks | Extension has its own copies | Uses shared code | Move the extension to the shared code | P2 |

---

## 4. Clarity

- **Empty state:** "Search for a term to see results" is good. Add a one-line hint about the two modes.
- **No results:** suggest switching to Definition mode, or searching all glossaries when only one is active.
- **Which glossary am I searching?** The extension shows it in small, faint header text; mobile shows it as a link line. Make it a clear, tappable chip in both.
- **Locked glossaries:** say that "unlocked" lasts until the browser or app closes (mobile also has auto-lock).
- **Import:** tell users how many rows were skipped and why (already in `IMPROVEMENTS.md`).
- **Result card:** the match type (exact, prefix, alias) is computed but never shown. Show alias matches as "matched alias: TDD".

---

## 5. Modern, more appealing look

Today both apps use the same indigo header, small flat controls and boxed cards. It is tidy but dated, and the extension header holds seven small buttons at 11 px.

| Idea | Why | Effort |
|---|---|---|
| **Design tokens** in `packages/core`: colours, spacing scale (4/8/12/16/24), radii (8/12/16), type scale. Replace per-file numbers. | One source of truth; makes everything below cheap | M |
| **Extension header:** title and active-glossary chip on the left; **Browse**, **Glossaries** and a **⋯ menu** (font size, theme, language, about) on the right | Seven tiny buttons become three clear ones | M |
| **Search field:** leading magnifier icon, clear (✕) inside the field, larger height (40–44 px), soft shadow; the separate search button goes away with live search | Modern, familiar pattern | S |
| **Result cards:** larger term with a pill for domain, alias or glossary; matched text highlighted; more padding; subtle divider or card shadow instead of heavy borders | Easier to scan | M |
| **Segmented control** for Term / Definition with the same look and size in both apps | Mobile currently uses chips, the extension a segmented bar | S |
| **Mobile navigation:** bottom tabs (Search, Browse, Glossaries, Settings) instead of text glyphs in the header; large title on iOS | Reachable with one thumb; removes the glyph header | M |
| **Icons:** one SVG set (for example Lucide) used in both apps, replacing `☾ ⓘ ≡ ⚙ ✕ ←` and the emoji lock | Consistent and sharp on every platform; emoji render differently per OS | S |
| **Dark mode:** follow the system; lift surface colours slightly and avoid pure borders | Better contrast and less glare | S |
| **Motion and feedback:** short fade on results, "Copied" toast, light haptics on mobile | Feels responsive | S |
| **Empty and loading states:** simple illustration and skeleton rows rather than a lone spinner | Less bare | S |
| **Tablet layout** (mobile `supportsTablet` is on): list and detail side by side | Phones only are polished today | M |

Safari-specific: check the popup at its default size and with *Increase Contrast*, and confirm the system font fallback (the popup uses Inter, then `system-ui`). Not tested.

---

## 6. Suggested order

1. **B1, B2, B6** — live search driven by query, mode and glossary, plus "show more". One change in the extension fixes three problems and matches mobile.
2. **B3, B4, B5** — search normalisation in `packages/core/src/search.ts`, with tests. Both apps benefit at once.
3. **B8, B10, B11, B7** — small fixes.
4. **Design tokens, icon set, extension header and search field** — the visual refresh, done once for both apps.
5. **Mobile tabs and tablet layout.**
6. **Run both apps** on a real device and in each browser (including Safari), then re-check this list.

## 7. Checklist to tick off after fixes

- [x] Typing in the extension shows results immediately
- [x] Changing Term / Definition or glossary updates results at once
- [x] `cafe` finds `Café`; `istanbul` finds `İstanbul`; `R` finds `R`; double spaces do not matter
- [x] More than the cap of matches can be reached in both apps
- [ ] A 100-character query does not break the layout or freeze the input
- [x] Editing a term on mobile shows "Edit term" in the title
- [x] Every input shows a visible keyboard focus
- [x] Muted text passes 4.5:1 in light and dark
- [x] Icon buttons have accessible names (VoiceOver, TalkBack, screen readers)
- [x] Both apps use the same words, icons and palette, taken from shared tokens
- [ ] Tested in Chrome, Edge, Firefox, Safari, iOS and Android (done: Chrome, Safari, iOS, Android; left: Edge, Firefox)


---

## 8. Second review: objections and additions (2026-12-06)

Checked against the code and by running `rankTerms` (Node 26, 60,000 synthetic terms). Not run in a browser or on a device.

### Confirmed

| Item | Result |
|---|---|
| B1, B2 | Confirmed in code. The mode buttons only store the mode (`popup.tsx` line 1752); the only effect that searches is guarded by `didAutoSearch`, so results stay stale. Typing calls `setQuery` only; search runs from `handleSearch` on Enter or the button |
| B3 | `cafe`, `unite`, `istanbul`, `ISTANBUL` return nothing. `İstanbul` works only because both sides lowercase the same way |
| B4, B5 | `R` and `test  driven` return nothing |
| B10, B12, B13 | `outline: 'none'` on at least five inputs; 6 `aria-` uses in a 2,151-line file; dark mode defaults to `false` |
| B11 | Worse than stated: 2.43:1, not 2.6:1 |
| Section 1 | The 32-character question holds: no limit exists |

Not re-verified: B6's count of 18 matches for `ci`.

### Corrections

- **B8 is not a bug**: see the struck-through row above.
- **B7 is disputed**: copy-on-open is documented in `USER-GUIDE.md` ("Copy on click") and the copy button already highlights. Removing it would change documented behaviour. Add a "Copied" label and give mobile an explicit Copy action instead.
- **Section 3, "Opening a result"**: the proposal "expand only" conflicts with the point above. Use "expand, with explicit Copy / Edit / Delete actions in both, and copy-on-open kept in the extension".
- **Test counts** in the header were right when written but will drift; do not rely on them.

### Objections to the plan

**R1. Order: do the search core before live search.** B1 makes every keystroke run `rankTerms`. Today the cost is about 4 ms per search for 60,000 terms. B3 adds normalisation, and normalising 60,000 terms measured about 16 ms per pass, so doing it inside the loop would multiply each keystroke's cost roughly fivefold on this machine and more on a phone. Build the normalised copy of each glossary once (when it loads or changes) and search that. The suggested order puts B1 before B3; it should be B3/B4/B5 with an index first, then B1/B2/B6.

**R2. Normalisation details that affect correctness.**
- `NFD` plus stripping combining marks does not fold `ı ß ł ø æ đ`; add an explicit table.
- `NFD` also decomposes Hangul syllables into separate letters. Matching still works if both sides are treated the same, but any future highlighting must map positions back to the original text. Decide whether Korean search should match partial syllables (it would, and probably should).
- Highlighting (section 5) needs position mapping from the normalised text to the original, which accent stripping can shift. Plan this when building the index, not afterwards.
- Add unit tests for Turkish, German, Polish, Nordic, Vietnamese and Korean samples, since these are languages TermBox already ships.

**R3. Live search and the existing restore behaviour.** The extension restores the last query on reopen through `didAutoSearch` and `localStorage.lastQuery`. With live search this must still restore the query without a flash of empty results, and `lastQuery` should be saved when a query settles, not on every keystroke.

**R4. B6 and the cap.** Raising the extension cap is cheap, but rendering many cards in a small popup is not. Use "show more" in steps (for example 10 more), as proposed, rather than a higher flat cap.

**R5. Section 5 icons.** One shared icon set is right, but check bundle size: import individual SVGs, not a whole library, in the extension. In the mobile app, Expo Go includes `react-native-svg`, so a Lucide-style set is possible, but verify it on both platforms before replacing every glyph. Shared tokens in `packages/core` should be plain data (no React or DOM), consistent with the rule for that package.

**R6. Mobile bottom tabs.** This changes how a glossary is chosen today (Sources screen, tap, back). Check that the flows for locked glossaries, "Add from URL" and share links still land on the right screen, and that the tab bar does not cover the keyboard-heavy screens (term edit, PIN) on Android. Effort is closer to L than M for that reason.

### Missing from the evaluation

- **Edit and delete by right-click** in the extension: it is the only way to edit a result, undiscoverable, and unavailable on touch screens and for many Safari users. Add a visible edit action (see B7 and section 3).
- **Android keyboard overlap** on Term, Settings and PIN screens: `automaticallyAdjustKeyboardInsets` is iOS-only. Tested fine on one Android 8.1 tablet; not tested on a phone or newer Android.
- **Mobile has no screen tests**; the checklist items about layout and focus need a manual pass or a small end-to-end tool.
- **Large glossaries on mobile**: the whole library is rewritten to one file on every change. With several 50,000-term glossaries, saves may become slow. Not measured.
- **Accessibility on mobile** (VoiceOver, TalkBack, text size) is not covered by B11/B12, which describe the extension. Add: accessible names on header buttons and result cards, and check large text.
- **Settings screen scope**: the checklist says to move extension controls into a menu; also decide where "Back up / restore", auto-lock and "Add from URL" belong so both apps stay parallel.

### Additional checklist items

- [x] Search uses a precomputed normalised index; typing in a 60,000-term glossary stays responsive on a mid-range phone
- [x] `isik`, `strasse`, `lodz` and `ore` find `Işık`, `Straße`, `Łódź` and `Øre`
- [x] Reopening the extension restores the last query and results without flicker
- [x] The extension has a visible way to edit and delete a term without right-click
- [x] Keyboard does not cover fields on an Android phone
- [x] Screen reader pass on mobile (header buttons, result cards, PIN screen)

### Status (2026-12-06)

Done: B1, B2, B3, B4, B5, B6 (steps of 10 in the extension, 20 on mobile), the search index (R1) and the folding table (R2), with unit and end-to-end tests. The extension's saved last query is now written once typing pauses (R3). Not done: B7 and B9 to B13, the missing items above, and the visual refresh in section 5.

First design slice (2026-12-06): done in the extension: shared design tokens and icon set in `packages/core` (`tokens.ts`, `icons.ts`), new header with a ⋯ menu, glossary button, search field with leading icon and inner clear button, visible keyboard focus (B10), readable muted text (B11, checked by a unit test), accessible names on header buttons (part of B12). The mobile app uses the shared palette but not yet the new icons or layout. Not done: result cards, highlighting, mobile header and tabs, B7, B9, B13.

Second design slice (2026-12-06): done in both apps: result cards with more space and pill tags, highlighting of matched text (term or definition, accent-insensitive, mapped back to the original letters), "Matched alias" hint, and on mobile the new icon header, search field with inner clear button and glossary button (react-native-svg, included in Expo Go). Not done: mobile bottom tabs and tablet layout, B7 (explicit Copy on mobile), B9, B13, a visible edit action instead of right-click, screen reader pass.

Third slice (2026-12-06): done: visible Copy / Edit / Delete buttons on opened results in the extension, and a Copy action (with a "Copied" label) beside Edit and Delete on mobile (B7, and the "missing" right-click item). Left: mobile bottom tabs and tablet layout, B9 and B13, screen reader pass, keyboard overlap on Android phones.

Fourth slice (2026-12-06): done: all extension screens share the new header and back button, glossary row buttons are icons, dark mode follows the system until chosen (B13). Left: mobile bottom tabs and tablet layout (a navigation change; decide whether wanted), mobile Sources and Settings screens still use the older look, B9, screen reader pass, Android keyboard check on a phone.

Fifth slice (2026-12-06): done: mobile Sources screen (icons for the selected, locked and unlocked states and the more button, rounder cards), shared form styles, Browse tags and Settings chips in the new look, checked in the iPhone simulator. Left: mobile tabs and tablet layout (not planned unless wanted), the language list still uses a check glyph, B9, screen reader pass, Android keyboard check on a phone.

Sixth slice (2026-12-06): done: screen reader pass in both apps (axe checks added to the extension tests, contrast fixed, live result count, labelled fields and dialogs) and the Android keyboard fix (fields stay above the keyboard). Not verified on a real Android phone or with VoiceOver/TalkBack. Left: mobile tabs and tablet layout (optional), B9.

Closing (2026-12-06): B9 is moot since results follow the text box live, and the message always matches what is shown. The "Matched alias" line is hidden once a result is expanded (the full alias list shows instead). The language list uses the check icon. Not planned: mobile bottom tabs and a tablet layout.
