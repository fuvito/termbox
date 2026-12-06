# TermBox — Improvements and feature ideas

Written 2026-12-05, from work on the `mobile` branch. These are proposals, not commitments.

**Effort:** S = up to a day · M = a few days · L = a week or more. Estimates are rough.

---

## 1. Do these first

✅ marks items done as of 2026-12-06. Items 2 and 3 are fixed in code, but not yet released.

| # | Item | Why | Effort |
|---|---|---|---|
| 1 | ✅ Test and merge `mobile` into `main`; load the rebuilt extension in each browser | Everything since the restructure is unreleased | S |
| 2 | Release the extension's duplicate term ID fix, with a version bump and changelog entry | Editing or deleting one term can affect another | S |
| 3 | Repair duplicate IDs already saved by users | The fix only prevents new ones | S |
| 4 | ✅ Update the privacy policy for mobile and URL downloads | Needed for store review and to stay accurate | S |
| 5 | ✅ Run the app on an Android device or emulator | It has only been bundled, never run | M |
| 6 | Add continuous integration running `npm run check` | Both apps now share code; a change can break either | S |

## 2. Consistency between extension and mobile

| Item | Today | Proposal | Effort |
|---|---|---|---|
| PIN logic | Mobile uses `core/secure.ts`; the extension has its own copy in `popup.tsx` | Move the extension to the shared code | S |
| Language pack parsing | Mobile validates entries; the extension accepts any object | Use `parseLanguagePack` in both | S |
| Empty imports | Mobile rejects a file with no usable terms; the extension does not | Move the check into `importGlossary` | S |
| Result limit | 10 by default in shared search, 50 on mobile | Decide on one rule, with "show more" | S |
| Add from URL | Mobile has it; the extension has it disabled | Revisit in the extension using optional host permissions | M |
| Error messages | Some from the parser are English only | Return error keys and translate them | S |
| Wording | "Source", "glossary" and "source pack" are mixed | Say "glossary" everywhere users can see | S |
| Versions | Extension 1.0.6, mobile 0.1.0 | Keep separate, with tagged releases and one changelog section each | S |
| `popup.tsx` | One very large file | Split by screen, as mobile is | M |

## 3. Clarity

- **Import preview:** show the name, term count and a few sample rows before adding. (M)
- **Report skipped rows:** rows without a term or definition are dropped silently. Say how many, and why. (S)
- **Explain locking:** state that "unlocked" lasts until the app or browser is closed. (S)
- **Warn on export:** exported files from protected glossaries are plain text. (S)
- **Keep credits in CSV export:** write the `# author` and `# url` lines back. (S)
- ✅ **Documentation:** the user guide covers only the extension. Add a mobile section with screenshots. Refresh `TECHNICAL_DESIGN.md`. (M)
- **Plural forms:** fix counts such as "1 terms" and review languages with more than two forms. (S)
- **Translations:** have native speakers check the strings added for mobile, especially Kinyarwanda and Swahili. (S)

## 4. UI and UX

### Search
- ✅ Ignore accents when matching (`cafe` finds `café`) and handle Turkish dotted and dotless i. (S)
- ✅ Allow one-character searches for exact matches such as `R` or `C`; search now needs two. (S)
- ✅ Highlight the matching text. (S)
- Tolerate typos ("did you mean"). (M)
- Recent searches and favorite terms. (M)

### Browsing and editing
- Letter index for jumping in Browse. (M)
- A full term page with copy and share buttons. (M)
- Edit domain, aliases and source reference, not only term, full form and definition. (S)
- Undo after deleting. (S)
- Rename and reorder glossaries; search a chosen subset. (M)
- Restore bundled glossaries after deleting them. (S)

### Mobile
- Auto-lock after a chosen time in the background, and Face ID or fingerprint unlock. (M)
- Faster unlocking through an own development build with native key derivation. (M)
- Proper icon, splash screen and header icons in place of text symbols. (S)
- "Open in TermBox" for CSV files from Mail and Files. (M)
- Home screen widget ("term of the day"), Siri and Spotlight search. (L)
- Tablet layout with list and detail side by side. (M)
- Refresh a glossary added from a URL, showing what changed. (M)

### Extension
- Keyboard shortcut to open, and full keyboard navigation of results. (S)
- Select text on a page, right-click, "Look up in TermBox". (M)
- Browser side panel for use while reading. (M)
- Address bar keyword search (`tb API`). (S)

### Accessibility
- Test with VoiceOver, TalkBack and desktop screen readers. (M)
- ✅ Check contrast of muted text in both themes. (S)
- Respect the phone's text size setting alongside the app's own. (S)

## 5. Reliability and security

- ✅ Back up and restore the whole library, including protected glossaries. This is also the simplest way to move between devices without accounts. (M)
- Neutralize cells starting with `=`, `+`, `-` or `@` in CSV export, so spreadsheets do not run them as formulas. (S)
- Accept semicolon and tab separated files, common from Excel in many countries. (S)
- Store each glossary separately on mobile; every change now rewrites the whole library. (M)
- Test large files (50,000 terms) and set a clear limit. (S)
- Encourage longer PINs. Four characters can be guessed quickly by someone who copies the stored data. (S)

## 6. New features

| Idea | Value | Effort |
|---|---|---|
| Excel (`.xlsx`) and Google Sheets import | Most glossaries start in a spreadsheet | M |
| Flashcards and quizzes with spaced repetition | Gives students a daily reason to return | L |
| Anki import and export | Reaches an existing study community | M |
| Pronunciation using the device voice | Helps language learners | S |
| Bilingual glossaries (term in two languages) | Opens translation and localization uses | M |
| Subscribe to a glossary URL for updates | Teams keep one shared list current | M |
| Optional sync through the user's own cloud drive | Cross-device without running a server | L |

## 7. Growing the user base

### Who to focus on (decided)

**1. Employees**, especially new hires learning company acronyms. **2. Students**, afterwards.

| | Employees | Students |
|---|---|---|
| Problem | Internal acronyms nobody explains | Heavy terminology and exams |
| Who shares | Team lead, onboarding, HR | Teacher, classmates |
| Build first | Team onboarding kit, import preview, Excel import, backup, subscribe to a glossary URL | Flashcards, Anki import, favorites |
| Message | "Your team's acronyms, private and offline" | "Learn your course vocabulary" |

Company glossaries are often confidential. Share links need a publicly downloadable file, so for internal lists recommend sending the file and using **Add from file**.

### Ideas
| Idea | Notes | Effort |
|---|---|---|
| Glossary gallery on the website | One page per glossary with an "Add to TermBox" button. Pages can be found through search engines | M |
| Creator program | Recruit teachers, trainers and authors; credit them in the app. See `SHARE-LINKS.md` | M |
| Universal links | One link that works with or without the app | M |
| "Share this glossary" in the app | Every user becomes a distributor | S |
| Online CSV checker and link maker | Removes the hardest step for creators | M |
| Team onboarding kit | Template, guide and a one-page pitch for managers and HR | S |
| Short demo videos | One per audience, 30–60 seconds | S |
| Better store listings | Screenshots and descriptions in the languages you already support | M |
| Community contributions | Accept glossary and translation pull requests with a clear template | S |
| Launch posts | Product Hunt, relevant forums and newsletters, once mobile is released | S |
| Ask for a rating | Only after repeated successful use, using the store's own prompt | S |

### Measuring without tracking
TermBox promises no tracking. Keep it, and use what is already available: store dashboards (installs, ratings), website statistics that respect privacy, GitHub stars and issues, and a feedback link on the About screen.

## 8. Content checks for published glossaries

Check **what TermBox publishes or promotes** (gallery, bundled and community glossaries) automatically. Do not scan or block people's private glossaries.

1. **On submission:** a script in continuous integration validates format, size and links, and flags profanity, slurs and hateful phrases using word lists for each supported language.
2. **Optional second pass:** a moderation model or service for context that word lists miss. Only submitted public content is sent to it, and contributors are told.
3. **Human decision:** flagged entries go to a reviewer; the filter does not decide alone.
4. **After publishing:** a "Report this glossary" link, quick removal, and published content rules.

| Limit | Handling |
|---|---|
| Medical, legal and security terms can look offensive | Keep an allow list, and review instead of blocking |
| A word can be harmless in one language and offensive in another | Match whole words, using the glossary's language |
| Word lists may be weak for some languages, such as Kinyarwanda and Swahili | Find native-speaker reviewers |
| A linked file can change after approval | Host the approved copy, or record its checksum and recheck |
| Filters miss coded or contextual hate | Keep reporting and human review |

Share links to other people's websites are not covered; the confirmation screen is the only safeguard there. Before adding a gallery inside the app, check the current App Store and Google Play rules for user-generated content.

## 9. Suggested order

1. **Release safely:** section 1.
2. **Polish:** accent-insensitive search, import preview, skipped-row report, backup and restore, icon.
3. **Ship mobile:** store builds, auto-lock, faster unlock, universal links.
4. **Grow with employees:** team onboarding kit, glossary gallery with content checks, in-app sharing.
5. **Then students:** flashcards, favorites, Anki import, creator program.

## Decisions and open questions

**Decided:** employees first, then students. TermBox is free.

- Will you accept and review other people's glossaries, and who reviews flagged entries?
- How much does "no server, no accounts" limit what you want to build?
