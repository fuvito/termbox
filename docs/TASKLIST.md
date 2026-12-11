# TermBox — Task List

This is the working backlog. Rules: when a new assignment or bug comes in, **add it here first** (under Assignments or Bugs), then do the work, then tick it with the date and, where useful, the commit. Ideas that are not committed to go in `IMPROVEMENTS.md`.

## Assignments

- [x] Checked and updated `MOBILE-STORE-REQUIREMENTS.md`, `MOBILE-STORE-STEPS.md` and `MOBILE-RELEASE.md`; iPhone first, Android later (2026-12-06)
- [x] A0 decisions made (2026-12-06): individual account, developer name Fuat Yazar, iPad off, version 1.0.0, bundle ID unchanged. Set in `app.json`; encryption declaration still open
- [x] Encryption declaration (2026-12-06): `ios.config.usesNonExemptEncryption` set to `true` in `app.json` (the app encrypts users' protected glossaries with AES-256-GCM; not treated as exempt). Expect export-compliance follow-up questions in App Store Connect
- [x] iPhone prep that needs no account (2026-12-06): splash screen added, five iPhone screenshots in `docs/store/iphone-6.9/`, privacy policy re-read and updated
- [x] Apple Developer enrolment approved and Expo project linked (2026-12-07)
- [x] First iOS production build with EAS finished (2026-12-07); Apple sign-in failed at first ("first argument must be of type string…"), then worked
- [x] (resolved: ITMS-90592, fixed below; app is on TestFlight) Apple emailed about a problem with the delivery of build 5 (version 1.0.0); the issue list was cut off in the message, so get the full text, fix it, and upload a new build (2026-12-07)
- [x] (B chosen, `usesNonExemptEncryption` set to `false`; rebuild and submit still to do) Apple rejected build 5 with ITMS-90592 (Invalid Export Compliance Code: `app.json` says non-exempt encryption but the Info.plist has no code matching the documentation in App Store Connect). Choose: A) add the code from App Information → App Encryption Documentation as `ios.infoPlist.ITSEncryptionExportComplianceCode`, or B) declare the app exempt (`usesNonExemptEncryption: false`). Then rebuild and submit (build 6) (2026-12-07)
- [x] App Store Connect app record exists; Apple ID `6844037538` added to `eas.json` as `ascAppId` (2026-12-07)
- [x] (old line) Create the App Store Connect app record (Apps → New App, bundle ID `com.fuatyazar.termbox.mobile`, SKU `termbox-mobile`) and note its Apple ID for `ascAppId` in `eas.json`
- [x] Rebuilt with the exempt declaration and submitted; the app is on TestFlight (2026-12-07). Command was: `npx eas-cli@latest submit --platform ios --latest` from `apps/mobile`; answer the export-compliance questions and keep a note of the answers
- [ ] Check `eas credentials -p ios` for a stale App Store Connect API key (the first `eas submit` said Apple rejected the API credentials; the second attempt was waiting, 2026-12-07); remove or replace it if the message returns
- [x] (user reported TestFlight works, 2026-12-09; detailed checks not itemised) TestFlight check on a real iPhone (A3): splash screen, `termbox://import?url=…` with the app closed and open, PIN unlock speed, VoiceOver
- [ ] When the iPhone app is public: set `mobileAppReleased` to `true` in `fuat-landing/src/content/termbox-glossaries.json` (until then the Add to TermBox buttons show only at `/termbox/glossaries?app=preview`), add the App Store link to the landing page, and change "iPhone coming soon" in the guide, README and landing page
- [x] (2026-12-09: project prepared, A2/A3/A4 prep boxes ticked in MOBILE-STORE-STEPS, listing text written; fields in App Store Connect and the submit click are the owner's) Prepare the project for iPhone submission
- [x] (submitted to App Review 2026-12-09; waiting for Apple, usually 1-2 days) App Store listing and submission (A4), with the screenshots in `docs/store/iphone-6.9/`
- [x] Repo checked for secrets (2026-12-07): no keys, certificates, passwords or Team ID in tracked files or history; `.gitignore` covers `.env`, `.p8`, `.p12`, `.jks`, `.mobileprovision`, `.pem`
- [ ] Decide whether to rewrite git history so older commits use one author email (two personal emails appear in public commit metadata; optional)
- [x] (done 2026-12-08: guide, privacy, terms, README, landing page; both repos still to be pushed) Make the user guide, privacy policy and other public documents (and the landing page) correct for all platforms: Chrome, Edge, Firefox, Safari, iPhone (Android later); they were written for Chrome only (2026-12-08). Plan first
- [x] Pushed `termbox` and `fuat-landing` (2026-12-08)
- [x] Live landing page checked after the deploy (2026-12-08)
- [x] (2026-12-08) Put the exact Firefox Add-ons listing address in place of the search link (user guide, README, landing page `STORES`)
- [x] (submitted 2026-12-08, awaiting review) Update the Chrome extension to 1.1.0 in the Chrome Web Store (zip, new screenshots and promo images, store text, review) (2026-12-08)
- [x] (submitted 2026-12-08) Update the Firefox extension to 1.1.0 on addons.mozilla.org
- [ ] Publish the Safari extension (SUBMITTED for review 2026-12-09; REJECTED same day for more information (Guideline 2.1), see `docs/APP-REVIEW-LOG.md`; tick when approved and add the Mac App Store link to the guide, README and landing page; Mac App Store; 2026-12-08: Xcode project refreshed to 1.1.0, version 1.1.0, exempt encryption and Productivity category set, test build succeeds; Safari shows 1.1.0 after removing stale builds (2026-12-09); bundle IDs `com.fuatyazar.termbox` and `.Extension` registered 2026-12-09; Xcode team shows as enrolled after re-adding the account; app record `TermBox for Safari` (SKU termbox-safari) created; archived and uploaded 2026-12-09 (Safari-only manifest description shortened to 103 characters, limit 112); still to do: wait for build processing, listing, submit): archive in Xcode, app record, listing, export compliance, submit (2026-12-08)
- [ ] Resolve the Safari rejection (owner will do this later, when there is time; the texts are ready) (Guideline 2.1, Information Needed, 2026-12-09): record the screen video, reply with answers 1-7, add them to the review Notes; details in `docs/APP-REVIEW-LOG.md`
- [x] (2026-12-09) Create `docs/APP-REVIEW-LOG.md` to keep every review rejection and reply for future reference
- [x] (2026-12-09) Rewrite the web brief as local-first (data in the browser, no server in the first version; accounts and sync moved to a later stage)
- [x] (2026-12-09) Write the product brief for the web version: `docs/WEB-BRIEF.md` (draft for the owner to confirm)
- [x] (2026-12-09) Decide the web version's address: `fuatyazar.com/termbox/web`, hosted as static files inside the landing site (`fuat-landing`); recorded in `docs/WEB-BRIEF.md` and `docs/WEB-VERSION.md`
- [ ] When `apps/web` exists: add the copy script (build to `fuat-landing/public/termbox/web/`), the landing rewrite `/termbox/web` -> `/termbox/web/index.html`, base path and PWA scope `/termbox/web/`, `noindex` while testing
- [ ] **Next phase: web version of TermBox** (accounts, glossaries users create, maintain and export, collection of ideas and glossary suggestions). Idea stage; notes and open questions in `docs/WEB-VERSION.md`. Decided 2026-12-09: first version is local-first (no server). Next step: confirm the brief in `docs/WEB-BRIEF.md`, then choose the stack
- [x] (2026-12-09) Record the next phase (web version) in `docs/WEB-VERSION.md`
- [x] (2026-12-09) Note that the Safari resubmission (video, reply, Notes) is the owner's to do later, when there is time
- [x] (2026-12-09) Add "Where the code lives" to `docs/WEB-VERSION.md`: free web version in `apps/web`, anything private in a separate repository
- [x] (2026-12-09) Create the web version tasklist: `docs/WEB-TASKLIST.md` (same functions as the extension, a clearer and better-looking design)
- [x] (2026-12-09) Create `apps/web` and start the web foundation (section 1 of `docs/WEB-TASKLIST.md`), with the latest React: workspace, Vite base `/termbox/web/`, shell, hash router, theme tokens, tests, root scripts (`npm run web`, `npm run build:web`); remaining foundation item: content-security rules
- [x] (2026-12-09) Web storage interface (section 2 of `docs/WEB-TASKLIST.md`): key-value store behind an interface, IndexedDB for the web, same storage functions as the extension; first launch adds the five glossaries. Open in section 2: Settings display of persistence and storage use
- [ ] Idea (2026-12-09): make the web version embeddable so other sites can show a TermBox glossary search; plan in section 11 of `docs/WEB-TASKLIST.md`. Not started; keep screens separate from storage so it stays possible
- [x] (2026-12-09, first part) Web design system (section 3 of `docs/WEB-TASKLIST.md`): design guide `docs/WEB-DESIGN.md`, shared components, header shell, gallery at `#/design`, Playwright and axe tests. Still open in section 3: welcome screen, inline help and Help page, text size and 200% zoom, review on real devices
- [x] (2026-12-09) Web search screen (section 4 of `docs/WEB-TASKLIST.md`): search box, Term/Definition, ranked results with highlights, opened term panel, Copy with toast, glossary picker, keyboard use; 19 browser tests including accessibility in light and dark
- [x] (2026-12-09) Web Glossaries screen (section 4 of `docs/WEB-TASKLIST.md`): list, choose active, add from file (button and drop), from a web address, create empty, export CSV/JSON, delete, check for updates; 24 browser tests incl. accessibility. Also fixed: hidden tooltips made pages scroll sideways on phones; long toasts now wrap
- [x] (2026-12-09) Web: add, edit and delete terms (section 4 of `docs/WEB-TASKLIST.md`): term form dialog, Edit and Delete on an opened term, Add term from the Glossaries list, the search screen and a no-results search; 13 browser tests incl. accessibility. Also fixed: stacked layouts could not shrink below their widest content (sideways scroll on phones)
- [x] (2026-12-09) Web: Browse A-Z screen (section 4 of `docs/WEB-TASKLIST.md`): letter groups, quick jump, open a term, same actions as search; 10 browser tests incl. accessibility. Search and Browse now share the picker, result row and term dialogs
- [x] (2026-12-10) Web: Settings screen with display (theme: system/light/dark, text size) and languages (12 built-in, install and remove language packs from a JSON file); remembered between visits; 12 browser tests incl. accessibility. Also fixed: quick preference changes could overwrite each other; a dialog's close handler ran when the page closed it (broke Replace pack)
- [ ] Xcode Cloud builds on every commit and fails (the Safari project is not in git): the workflow is set up in App Store Connect and has to be deleted or disabled there (reported 2026-12-10)
- [x] (2026-12-10) Web: Backup and restore of the whole library from Settings (same backup file as the iPhone app; restore adds what is missing, changes nothing existing; shows when the last backup was made); 6 unit tests, 7 browser tests incl. accessibility. Also fixed: jumping to a letter in Browse could land in the wrong place (removed the lazy rendering that moved sections as they loaded)
- [x] (2026-12-10) Web: PIN protection (section 4 of `docs/WEB-TASKLIST.md`): add a PIN with a recovery key, unlock, lock now, forgot PIN (recovery key, new PIN), remove protection; protected glossaries open from search, browse and the glossary list; stays unlocked until the tab or browser is closed; 7 unit tests, 13 browser tests incl. accessibility
- [x] (2026-12-10) Web: About, Help and first-visit welcome (section 3 and 4 of `docs/WEB-TASKLIST.md`): About screen (version, licence, links, credits), Help page (user guide content, keyboard, CSV columns), three-step welcome that can be dismissed and reopened, inline help for PIN and CSV columns, About and Help in the More menu; 12 browser tests incl. accessibility
- [x] (2026-12-10) Web: import by link (`#/import?url=...`, section 4 of `docs/WEB-TASKLIST.md`): shows the address and asks before downloading, already-have check, errors, then opens the glossary; 16 browser tests incl. accessibility. The landing site's buttons can now link to it
- [x] (2026-12-10) Web: installable and offline (section 5 of `docs/WEB-TASKLIST.md`): manifest and icons, service worker scoped to `/termbox/web/`, offline after the first load, update notice, install button; 11 browser tests on the built app
- [x] (2026-12-10) Web: put the TermBox icon in the header just before "TermBox on the web" so the brand looks clickable (icon plus name is one link, highlights on hover; 1 browser test)
- [x] (2026-12-10) Web: protect people's data (section 5 of `docs/WEB-TASKLIST.md`): backup reminder, storage status in Settings, Safari data-clearing message with install steps; 7 unit tests, 15 browser tests incl. accessibility
- [x] (2026-12-10) Web: content security policy (section 1 of `docs/WEB-TASKLIST.md`): strict policy in the built page, `dist/headers.json` for hosting, 5 policy tests and 4 hostile-content tests, 5 unit tests. Also fixed: if the built-in glossaries cannot be loaded on the first visit the app now opens (empty state) and retries next launch instead of showing a storage error
- [x] (2026-12-10) Web quality tests (section 7 of `docs/WEB-TASKLIST.md`): performance at 10,000 to 30,000 terms measured, 20,000-term test, oversize file message, storage-full message (new, the old one was wrong), cleared-data recovery, CSV and JSON round trip with tricky text; 6 browser tests, 1 unit test
- [x] (2026-12-10) Web documents (section 8 of `docs/WEB-TASKLIST.md`): PRIVACY.md, TERMS.md, USER-GUIDE.md, README.md and the changelog entry (under Unreleased) now cover the web version. Still open: the suggestions-by-email button, which needs the address
- [x] (2026-12-10) Web hosting (section 9 of `docs/WEB-TASKLIST.md`): `npm run deploy:web` copies the build into the landing repo; landing `next.config.mjs` has the rewrite and headers (uncommitted in `fuat-landing`, waiting for your review); service worker, manifest and scope fixed to work with and without the trailing slash the landing server enforces; checked through the landing server
- [x] (2026-12-10) Landing page web buttons (section 8 of `docs/WEB-TASKLIST.md`): done and committed in `fuat-landing` with the hosting changes; hidden behind `webAppReleased` (false). Not pushed, not synced
- [x] (2026-12-10) Web browser matrix (section 7 of `docs/WEB-TASKLIST.md`): browser tests now also run in WebKit (Safari's engine) in `npm run check`; fixed focus not returning after a dialog closes in Safari, an early choice being undone when saved preferences finish loading, the database staying open when the browser wants to delete or upgrade it, and a screen change in the first moments after load being missed; Firefox could not be run on this machine (opt-in with TERMBOX_FIREFOX=1), real Safari and phones still to check by hand
- [x] (2026-12-10) Web: suggestions by email: "Send a suggestion" card on Help (Write an email, Copy the address) to termbox365@gmail.com; 3 unit tests, 8 browser tests incl. accessibility, phone width and that nothing leaves the page
- [x] (2026-12-10) Web: embeddable version, first part (section 11 of `docs/WEB-TASKLIST.md`): iframe page `embed.html` (search and copy, theme and language options, in-memory), framing allowed for that page only, guide and privacy text, 5 unit tests, 17 browser tests plus 3 on the built app. Still to do: browse in the embed, web component, load one language only, live preview page on the landing site
- [x] Landing: refresh the copied web app, push `fuat-landing` and sync the production fork to deploy (done 2026-12-10, web 1.5.0)
- [x] (2026-12-11) Web: About, Import and Settings centred on wide screens like Help (the iPhone app already centres every screen; the extension popup has a fixed width); test added; deployed as web 1.6.1
- [x] (2026-12-11) Review notes on the extension evaluation: five English-only texts translated into 11 languages (native check of Kiswahili and Kinyarwanda still owner's), section 8.7 added to the evaluation, release note and user guide corrected (shortcut, Copy when opening a result)
- [x] (2026-12-11) Web: the page shifted sideways when a scroll bar appeared (owner report); the scroll bar track is now always kept (`overflow-y: scroll` on the page); test added (`tests/scrollbar.spec.ts`); not yet deployed. (`scrollbar-gutter: stable` was tried: the strip beside the blue header stayed pale and a background could not fill it)
- [x] (2026-12-12) DONE: windowed from 1,500 terms (`useWindowedBlocks.tsx`), test added; owner decided 'do extension Browse windowing'. Measured earlier: (2026-12-11) Extension Browse measured with 14,000 short terms (84,026 page elements): 0.7 s from click to first term, 2.4 s at 4x slower CPU, 5.6 s at 8x slower; no freeze but visible lag on a slow computer, and heavier with real definitions. Option: the same windowing as the web (`BrowseList.tsx` idea) for glossaries over about 1,500 terms. Owner to decide
- [x] (2026-12-11) Browse draws every term at once: FIXED for the web (windowed list from 1,500 terms, see `docs/WEB-DESIGN.md`; 160,280 -> 1,107 page elements for 20,000 terms; tests added). It explained the 20,000-term test failing on GitHub's slow runners. iPhone list is already windowed; the extension's Browse is limited to ~14,000 terms by storage and was not measured. Deployed as web 1.6.2
- [x] (2026-12-11) Web 1.6.0: Browse sticky bar, Add terms menu, "1 term" fix; docs, landing page copy; deployed (see CHANGELOG)
- [x] (2026-12-10) Web design review (section 7 of `docs/WEB-TASKLIST.md`): screenshots at three widths in light and dark reviewed; polish: grouped row buttons on phones, welcome card gap, two-column Settings on wide screens, link buttons not underlined. Owner: desktop and phone look good
- [x] (2026-12-10) npm package `@termbox/search` (packages/search): search, import and ranking only (no encryption, backup, storage), built from the shared core source; README, test on the built output, dry-run pack 6.9 kB. Published by the owner as 0.1.0; clean install and import checked in Node and under node16 module resolution; library section added to USER-GUIDE (17) and README
- [x] (2026-12-10) Embed loads only the chosen language: shared script 107 kB to 80 kB gzipped (about 3 kB per language), test that only one language file is fetched
- [x] (2026-12-10) Embed: A–Z browse (Search / A–Z switch, letter buttons, `view=browse` option), tests in Chrome and Safari's engine incl. accessibility in light and dark
- [x] (2026-12-10) Landing: channel cards on /termbox (extension, web, iPhone, developers; states follow the release flags) and a new /termbox/developers page (live embed preview with theme, start view and language options and a copy-paste snippet, npm `@termbox/search` section). Committed in the landing repo; push and sync of the prod fork waits for the owner's go-ahead. Still to do: a /termbox/extension page, an /termbox/iphone page when the App Store link exists
- [x] (2026-12-10) Landing pages complete for every channel: /termbox/extension (live), /termbox/on-the-web and /termbox/iphone (full pages with a Coming soon notice until `webAppReleased` / `mobileAppReleased` are true; sitemap lists them only then), all linked from the home cards. Home cards and developers page are live (checked at the real address: embed preview works, A–Z view). The new pages are committed in the landing repo (53130bf), push and sync wait for the owner. At launch: flip the flags, add real iPhone screenshots and the App Store link to /termbox/iphone
- [x] (2026-12-10) Landing pushed and the prod fork synced (extension, web and iPhone pages). Share images for /termbox/extension, /developers, /on-the-web and /iphone (brand card; "Coming soon" on the card until the flag flips), committed in the landing repo, not yet pushed
- [x] (2026-12-10) Web keyboard-only pass: skip link, focus moves to an opened term and Escape returns, focus kept when opening/closing terms on a phone and in Browse, Help links move focus; `tests/keyboard.spec.ts` (19 tests). Screen reader pass (VoiceOver/NVDA) is still the owner's
- [x] (2026-12-10) Web component `<termbox-glossary>` (`apps/web/public/termbox-glossary.js`, plain script, ~3 kB): attributes src, theme, lang, view, height, label; adds `allow="clipboard-write"` so Copy works in a cross-origin frame (the iframe snippet in the guide now has it too); 8 tests incl. axe on a host page (found: two main landmarks, fixed by using a region when framed). Landing preview has a Tag / iframe toggle (checked against a built landing server with the real GitHub glossary: 7 results in the tag)
- [x] (2026-12-10) Bug found by a flaky Safari-engine test: the first launch could add the five glossaries twice (the app boots twice in development, and two tabs opened together can do the same), leaving the active glossary pointing at one that no longer exists. Boot now runs once per page and takes a browser lock shared by tabs; test with two tabs
- [x] (2026-12-10) Screen reader checklist for the owner's VoiceOver / NVDA pass: `docs/WEB-SCREEN-READER-CHECKLIST.md` (25 checks with a notes column). Waiting for the owner's results
- [x] (2026-12-10) CDN/npm/GitHub for the embed tag: script finds the embed page by itself (public address unless it is served from /termbox/web/ or has data-embed), new package packages/glossary (`@termbox/glossary` 1.0.0, NOT published), tests, guide section 16. Owner: `npm publish -w @termbox/glossary`, then add the jsDelivr line to the landing developers page
- [ ] Extension evaluation follow-up — done 2026-12-10: split of popup.tsx, X1, X2, X5, X6, X7 (see 8.6); X3+X4 done (shared useModal, focus on screen change); X8 and X10 done (separate fieldBorder token; iPhone only typechecked, check in the simulator); U1 picker, U5/Y3 Actions menu, U6 multi-line definition done; Y2 result total and Y1 real-extension tests done; keyboard shortcut + About key done; next: owner decisions (8.5) (check iPhone first), then U1/U5/U6; (original entry:) (`docs/EXTENSION-EVALUATION-2026-12-10.md`, second review in section 8): start after the web is signed off; order in 8.4 (split popup.tsx first, then X1, X2, X5-X7, X3/X4/X8/X10, U1/U5/U6, Y1, shortcut); owner decisions in 8.5
- [x] Web 1.2.0 (2026-12-10): About links to other TermBox pages, offline notice, data note + backup state in More menu, print styles (from the evaluation's enhancements)
- [x] Web evaluation follow-up (steps 1–5 done 2026-12-10 as web 1.0.1: W1 W2 W3 W4 W5 W7 N1 N2 N3 N5 (Help links; the Browse letters stay 36 px because they are sticky) N7 N8 U1 U5 U6 U8 U9; W8 not reproduced; steps 6–7 done 2026-12-10 as web 1.1.0: W6 wording in all products and 12 languages, U2 row menu on the web only (extension and iPhone keep their own row layouts), result total, skeleton rows, elevation, / hint, Install in the More menu; `@termbox/search` 0.2.0 (adds `total`) is bumped but NOT published) (`docs/WEB-EVALUATION-2026-12-10.md`, reviewed 2026-12-10, section 7): fix in this order, each with a test, `npm run check`, then deploy:web. 1) W1 long word overflow, W2 "Coming soon" flash, W3/N3 design gallery (hide in production and out of the bundle), W4/N1 page titles and focus on page change. 2) W5 import screen field, W7 untranslated text, N7 share tags and no-script text, N8 unknown routes, W8 only if reproduced. 3) U1 compact welcome, U8 labelled navigation and a Help icon, U9 dialog button. 4) U5 tablet breakpoint, U6 Help layout, N5 tap targets. 5) N2 load only the chosen language in the app. 6) U2 + W6 across all products (owner decision). 7) visual refresh, install prompt. Open owner decisions are in section 7.4
- [ ] _(new assignments go here, newest first)_
- [ ] (2026-12-12) PARKED until 2026-12-13 (owner): re-submit the Safari extension (reply to Guideline 2.1, new package: run `npm run package:safari` first, then Xcode settings) and the iPhone app (TestFlight build 9 is the one tested and good; confirm which build is attached to the review). Claude: help when the owner is back
- [x] (2026-12-12) Android Play listing material prepared in `docs/PLAY-LISTING.md` (short and full description, what's new, content rating, target audience, data safety answers, permissions check, screenshot plan, release steps) and the graphics in `docs/play-store/` (512 icon, 1024x500 feature graphic). Owner: screenshots from the phone and tablet, enter everything in Play Console after verification
- [ ] (2026-12-12) Android: Play Console developer account created by the owner (old Google account); identity verification to be finished next week after Wednesday (owner). Preview APK ready (build d5e1fee1, https://expo.dev/artifacts/eas/96wRxpydOoV1GJTi_dOq_Yl4P90RBEAjzxgY_TOWh7g.apk). Rule: nothing Android is installed on the Mac; owner tests on the Windows PC (Android Studio), phone and tablet. Next for Claude (no account needed): prepare the Play listing texts, screenshots list and data safety answers
- [x] (2026-12-12) Owner rule: the official TermBox email is termbox365@gmail.com; never show fyazar@gmail.com anywhere TermBox is shown. Checked: the termbox repo, the web app, the TermBox landing pages and the deployed web app show only termbox365@gmail.com. fyazar@gmail.com remains only on the owner's personal site pages (home, about, blog, projects) and on the unrelated Interview Prep privacy page; not changed
- [ ] (2026-12-12) Android decisions (owner): personal Play account, developer name Fuat Yazar, support email termbox365@gmail.com; owner has an Android phone and tablet and will sign up for (or already has) a Play Console account. UPDATE: the owner will use an old personal Google account for Play Console (created before 13 Nov 2023), so the 12-tester 14-day closed test is expected not to apply (confirm in the dashboard); the support email on the listing stays termbox365@gmail.com
- [ ] (2026-12-12) **Android start** (owner: first release on all platforms is nearly done; owner sends the Apple replies and submits; Android begins now). Steps in `docs/MOBILE-STORE-STEPS.md` Part B. Claude: check the adaptive icon, build the preview APK on EAS, find out whether an emulator is available, list what the owner must decide (B0) and do (Play Console account). DONE 2026-12-12: adaptive icon checked (transparent corners, artwork inside the centre 62%, background #3B4BC8 matches); Android keystore generated by EAS (kept on Expo's servers; download a backup later with `eas credentials -p android`); preview APK build started (d5e1fee1, https://expo.dev/accounts/fuatyazar/projects/termbox/builds/d5e1fee1-86be-4d2a-88c7-690b6b14d523); no Android SDK or emulator on this computer. Owner: Google Play account and the B0 decisions, install the APK on a real Android phone
- [ ] (2026-12-12) Owner: screen reader pass (VoiceOver, NVDA) on the embedded glossary search inside a frame on a host page (automated axe checks already pass); then tick the accessibility item in `docs/WEB-TASKLIST.md` section 11. Embedding is otherwise done and live; CSS-variable theming left until asked
- [x] (2026-12-12) Extension packages rebuilt (`termbox.zip`, `termbox-firefox.zip`, still 1.2.0 because nothing was uploaded yet) with Browse letter strip and windowed Browse; release notes updated. Safari package not rebuilt (owner builds it in Xcode)
- [x] (2026-12-12) iPhone Browse: lint fix (letter choice belongs to its glossary); no behaviour change, so no new build needed
- [ ] (2026-12-12) iPhone Browse letter strip (simulator, after build 8's fix): one jump worked, the next went to the wrong letter, then it stopped. Position-guessing in a list of rows of different heights is unreliable, so it is replaced: tapping a letter draws the list from that letter on (fresh list, exact start); a '‹ A–K' button at the top brings the earlier letters back. Owner to check in the simulator; needs build 9 for the phone
- [x] (2026-12-12) iPhone About shows the build number (1.0.0 (8)); in Expo Go (simulator while developing) it shows 'Expo Go' because the simulator runs live code from the computer, not a build. Takes effect in build 9
- [ ] (2026-12-12) iPhone Browse letter strip (build 7): jumped, then went back to the top and stopped answering (owner, TestFlight). Cause: when a far row is not drawn yet, the fallback scrolled to 0 x row height while no row had been measured, so it went to the top. Fix: guess 110 px per row, retry up to 10 times as rows are drawn, offset for the sticky letter heading. Not verified on a device: needs build 8
- [ ] (2026-12-12) iPhone build 7 (version 1.0.0; Browse letter strip, glossary chip, centred column) built on EAS and submitted to App Store Connect for TestFlight (submission a24afc1d, in queue). Owner: when it shows in TestFlight (10-15 min after processing), update the app and check Browse (letters jump, glossary chip) and the iPad/landscape column
- [x] (2026-12-12) iPhone Browse letter strip showed but did not jump in a long glossary (rows of different heights are not drawn yet; `onScrollToIndexFailed` did nothing): now goes to a close guess and retries; the current letter follows the scroll. NOT verified on the simulator (no way to tap it from here): owner to check
- [x] (2026-12-12) DONE (test added) Web Browse on a wide screen: one full-width top bar (glossary, Add terms, count, letter strip across the whole width); below it the scrolling term list on the left and the opened term on the right, starting under the bar (now the bar is only as wide as the list column and the term card sits beside it from the top). Owner screenshot 'web browse.png'
- [x] (2026-12-11) iPhone Browse: glossary name is a chip that opens the glossary list (like Search); done, committed locally
- [ ] (2026-12-11) Owner: look at the iPhone Browse in the simulator (Expo Go, started with `npx expo start --ios`; `expo run:ios` needs CocoaPods, not installed): letter strip jumps and marks the current letter, glossary chip opens the list, long glossary jumps land correctly
- [ ] (2026-12-11) Browse screen redesign, WEB DONE 2026-12-11 (sticky bar with glossary, count, Add menu and a one-row A–Z strip marking the current letter; Back to top; detail card scrolls inside itself; tests added); EXTENSION and IPHONE letter strip DONE 2026-12-11 (iPhone not run on a device; glossary name on the iPhone Browse is now a tap-to-switch chip like Search; iPhone not run on a device). Original task: after scrolling down, the glossary picker, Add buttons, count and A–Z letters are out of reach and the person must scroll all the way back. Web first (sticky toolbar, A–Z strip that follows, detail pane that stays in view, back to top), then the iPhone letter index and the extension. Design under discussion with the owner
- [ ] (2026-12-10) Owner decisions: **Add from URL**: not coming back to the extension; sync (checking a glossary's web address for changes) is only for glossaries that were added from a web address, in the web and iPhone apps (already how they work); everything else about it is postponed. Look up selected text: postponed (no new permission). Face ID: far future. **Tablet layout: do it**
- [x] Tablet layout (iPad) for the iPhone app: centred readable column done (`src/Column.tsx`); a two-column search with a detail pane is not done (the column is enough for now)

## Bugs

- [x] (fixed 2026-12-08, test added, screenshot retaken) Dark mode: the definition highlighted after copying is pale text on pale yellow and unreadable (extension Browse; visible in the `full_screen_image.png` store screenshot) (found 2026-12-08)

- [ ] _(none open)_

## Open to-do

- [x] (2026-12-08) Push the local commits (`git push origin main`)
- [x] Version bumped to 1.1.0 and store zip built (2026-12-06)
- [x] Store screenshots and promo images retaken with the new look (2026-12-06; the promo scripts now use real popup screenshots)
- [ ] Upload 1.1.0 to the Chrome Web Store and Firefox (AMO), and build and submit Safari; then tag the release and create the GitHub release
- [x] (2026-12-10) Repair duplicate term IDs already saved by users: the extension repairs them when a glossary is read (`repairTermIds` in core; the first term keeps its id, later ones get new ids; saved at once, protected glossaries at the next change)
- [x] (2026-12-10, green on GitHub after one fix: the web browser tests now run with reduced motion, because a dark-mode accessibility check caught a button half way through a fade on the slower CI machine; a full run takes about 12 minutes) Add continuous integration running `npm run check`: `.github/workflows/check.yml` (Node 24, Ubuntu, Chromium and WebKit installed by Playwright; runs on pushes to main and on pull requests)
- [x] Test in Safari after the redesign (2026-12-06: new look and functions work; Xcode needed the app bundle ID lowercased to `com.fuatyazar.termbox`)
- [ ] Test in Firefox and Edge after the redesign
- [x] (2026-12-10) Test a 100-character query: browser tests for the extension and the web (computer and phone widths, with spaces and as one long word: the text is kept whole, no sideways scrolling, the empty result fits; the extension keeps it for the next opening). The iPhone app is not covered by an automated test: type 100 characters into its search box in the simulator and look at the empty-result line
- [ ] Mobile release prep: follow `MOBILE-STORE-STEPS.md` (requirements in `MOBILE-STORE-REQUIREMENTS.md`; store text in `MOBILE-RELEASE.md`) (accounts, builds, splash screen, store listing, Kinyarwanda and Swahili review)
- [ ] Mobile: Face ID or fingerprint unlock: FAR-FUTURE backlog (owner, 2026-12-10, no need to think about it now)
- [x] Mobile: tablet layout (iPad): done 2026-12-10, every screen keeps its content in a centred column (760 wide) on wide screens; seen on the iPad Pro 13-inch simulator (search, Settings, Browse). `supportsTablet` in `app.json` is still `false`: turning it on makes the app an iPhone and iPad app, which needs iPad screenshots in the store listing and a new build — OWNER DECISION
- [x] Extension: keyboard shortcut to open (done in 1.2.0); semicolon and tab separated imports (done 2026-12-10 in core, so for the extension, web and iPhone: the header line decides the separator)
- [ ] Content check for published glossaries (profanity, hate speech)
- [x] (2026-12-10) Plural forms review: none of the 12 built-in languages has more than two forms (German, Spanish, French, Portuguese, Kiswahili, Kinyarwanda and English have singular and general; Turkish, Vietnamese, Japanese, Korean and Chinese one form). Added plural variants to the translator (`key.one`, `.few`, `.many`, `.two`, `.zero` by the language's own rules; Kinyarwanda and unknown codes use the English rule), so a language pack for Russian, Arabic or Polish can be written correctly; "1 terms" fixed; packs made before keep working. Other texts with a number (e.g. `bulk.*`) are worded so they need no plural form

## Done since the mobile app began (2026-12)

- [x] Mobile app: search, Browse A–Z, Sources, create and edit terms, export, settings, About
- [x] Mobile: PIN protection, auto-lock, backup and restore, Add from URL and share links, check for updates
- [x] Both apps: live search, accent folding, single-letter search, show more, match highlighting
- [x] Both apps: shared design tokens and icons, new header, result cards, visible Copy, Edit and Delete
- [x] Extension: same header on every screen, icon buttons in the glossary list, dark mode follows the system
- [x] Mobile: new look on Sources, forms, Browse tags and Settings
- [x] Screen reader pass in both apps, axe checks in the tests, Android keyboard fix
- [x] Documentation: share links, mobile release guide, improvements, evaluation, user guide and technical design for mobile

## Phase 1: Project scaffold ✓

- [x] Create new repo / project directory (flat, not monorepo)
- [x] `package.json` — React 19, Vite, TypeScript, @types/chrome
- [x] `tsconfig.json`
- [x] `vite.config.ts` — dual entry (popup + background)
- [x] `public/manifest.json` — MV3, storage permission
- [x] `popup.html` — minimal shell
- [x] `src/background.ts` — minimal service worker

## Phase 2: Core logic ✓

- [x] `src/types.ts` — TermEntry, GlossarySource, SecureSourceMeta interfaces
- [x] `src/search.ts` — `rankTerms()` with exact / prefix / alias / substring ranking
- [x] `src/csv.ts` — RFC 4180 CSV parser, `parseCsv` + `csvToTermEntries`
- [x] `src/storage.ts` — CRUD helpers for sources and terms in chrome.storage.local
- [x] `src/crypto.ts` — AES-256-GCM encryption helpers (Web Crypto API)
- [x] `src/chrome-mock.ts` — localStorage + in-memory session mock for dev server

## Phase 3: Search UI ✓

- [x] Theme system (LIGHT/DARK constants, Theme type)
- [x] `useStoredPref` hook
- [x] `SearchView` component — query input, result list, source badge on multi-source results
- [x] Empty state when no glossary loaded ("Load a CSV to get started")
- [x] Resize handles (bottom, left, right edges + corner) with persisted size
- [x] Font size and dark mode controls in header
- [x] Pill segment toggle for Term / Definition search mode
- [x] Copy definition to clipboard on click, with yellow highlight feedback
- [x] Restore last search query and mode when reopening popup
- [x] Clear search button (✕) to reset results
- [x] Edit and delete individual terms via right-click context menu
- [x] Delete confirmation dialog (inline, no browser-native confirm)
- [x] Smart result ranking: exact → prefix → alias → substring
- [x] Hover highlight on result rows

## Phase 4: Source management UI ✓

- [x] `SourcesView` component — list loaded sources, active source selector
- [x] Add source: file upload (FileReader API)
- [x] Delete source with inline confirmation (no accidental removals)
- [x] Source selector: "All sources" merged search or single source
- [x] Navigation between SearchView and SourcesView (header icon)
- [x] Active source name shown as subtitle in popup header
- [x] Hover highlight on source rows
- [x] Entire source row clickable to select (not just the radio button)
- [x] Duplicate source names auto-disambiguated: "Name", "Name - 2", "Name - 3", …
- [x] Create a glossary from scratch (no CSV required)
- [x] Add terms manually — term, full form, definition via the Sources panel
- [x] Export any loaded glossary back to CSV (↓ button per source)
- [x] PIN protection with AES-256-GCM; recovery key; session-persistent unlock
- [x] Lock / remove PIN via the 🔓 icon on an unlocked source

## Phase 5: Browse view ✓

- [x] A–Z alphabetical term list accessible from the **Az** header button
- [x] Sticky letter section headers
- [x] Click any term to copy its definition and expand aliases / source reference
- [x] Hover highlight on term rows
- [x] ← back to Search view

## Phase 6: Polish ✓

- [x] First-run experience — Biotest Diagnostics and AI/ML glossaries bundled and auto-loaded
- [x] Source name auto-detected from filename (strip `.csv`, title-case)
- [x] Persist last active source
- [x] Show which source a result came from (source badge in multi-source search)
- [x] Icon redesigned: T inside a white box outline on BRAND blue (16 px, 48 px, 128 px)
- [x] Popup root given 12 px rounded corners
- [x] Header buttons grouped with separator between font/theme and navigation controls
- [x] About screen logo updated to T-in-a-box SVG

## Phase 7: Publish (Chrome) — in progress

- [x] `README.md` with install instructions, CSV format docs, screenshots, CWS listing copy
- [x] `USER-GUIDE.md` — full 13-section end-user guide
- [x] Chrome Web Store assets (icon 128 px, promo tile 440×280, screenshots)
- [x] `PRIVACY.md`, `TERMS.md`, `CHANGELOG.md`
- [x] Quality gates passing: lint, typecheck, 99 unit tests (≥ 90% coverage), 34 E2E tests
- [x] `termbox.zip` packaging script (`npm run package`)
- [x] CWS submission prep: single purpose statement, permission justifications, remote code answer
- [ ] CWS review approved and extension published
- [ ] GitHub release with ZIP for manual install

## Future Development

> No timeline committed. Ideas and planned work for post-v1 releases.

### Browser support

| Item | Notes |
|---|---|
| Firefox support | Add `browser_specific_settings` to manifest; test `browser.*` namespace; Firefox 109+ |
| Safari support | Run `safari-web-extension-converter` against `dist/`; wrap in Xcode project; submit to Mac App Store |

### Potential features

| Item | Notes |
|---|---|
| Load glossary from URL | Was deferred from v1 for security review. Needs CORS handling, fetch error UX, and `optional_host_permissions` already declared in manifest |
| Auto-refresh from URL | Re-fetch URL sources on popup open (toggle per source) |
| Import multiple CSV files at once | Batch file picker |
| Term count badge on toolbar icon | Show total loaded terms via `chrome.action.setBadgeText` |
| Keyboard navigation in results | Arrow keys to move focus, Enter to copy |
| Fuzzy / typo-tolerant search | Levenshtein distance fallback when no ranked results found |
| Drag-to-reorder sources | Change source priority in the Sources list |
| Sync across devices | Optional `chrome.storage.sync` for source metadata (not term data — too large) |

## Owner decisions of 2026-12-10 (extension evaluation 8.5), to do in this order
- [x] 1. Extension: remove Add from URL (dead code, `optional_host_permissions`). Mobile keeps it. Later idea: bring it back with auto sync (backlog)
- [ ] 2. Keep the 10 MB storage limit (no `unlimitedStorage`): nothing to build
- [x] 3a. "Copy when a result is opened" is a setting (default on) in the EXTENSION (header menu)
- [x] 3b. Same setting in the web (Settings, On/Off, default on; opening a result copies) and the iPhone app (Settings; Browse already copied on tap, Search now does too; iPhone typechecked only, look at it in the simulator)
- [ ] 4. Look up selected text (right-click): POSTPONED (owner, 2026-12-10: likes it, but does not want a new permission; revisit only if it can work without one)
- [x] 5. Extension: backup and restore as a JSON file (shared core format; the last-backup date and the reminder are done too, 2026-12-10: the reminder rules moved to core and are shared with the web, 5 changes then a banner with Back up now / Remind me later, 14 quiet days)
- [x] 6. Add term in a dialog with an optional "More fields" part (aliases, domain, source reference) in the extension, web and iPhone. DONE in all three (core draft + 12 languages, extension dialog, web More fields incl. editing, iPhone More fields; iPhone typechecked only, look at the Add term screen in the simulator). Editing a term in the extension's result list now uses the same dialog with More fields (done 2026-12-10)
- [x] 7a. Extension 1.2.0 prepared (version, changelog, privacy text, packages built, notes in `docs/RELEASE-EXTENSION-1.2.0.md`)
- [ ] 7b. OWNER: manual checks and store uploads (Chrome, Edge, Firefox, Safari, VoiceOver, NVDA); remove the old permission justification in the Chrome dashboard
- [x] 8a. Extension: protected glossaries lock after N minutes without use (1, 5, 15, 30, never; default 15; header menu): checked on open and every 15 s while open; the keys are removed from session storage, so the PIN is asked again. No new permission (a background alarm would need `alarms`)
- [x] (done, iPhone typechecked only) 8b. Same idle lock in the web (page timer, also when the tab was hidden) and the iPhone app (idle while open, besides the existing "after leaving the app"; keep 5 min default there) — backlog
- [x] 9. (DONE 2026-12-10: `Add many` table dialog on Search and Browse; paste from a spreadsheet, Enter/Tab, whole-table check, one save; decided: no undo (the app has none), duplicates are notes not errors, translated into all 12 languages; Kinyarwanda and Kiswahili need a native check like the other new strings) BACKLOG, web only (idea from the owner, 2026-12-10): a fast-entry mode to add many terms at once in a table, one row per term (Term, Full form, Definition, optionally Other names), instead of one dialog per term. Ideas to settle first: paste from a spreadsheet (tab-separated rows), Tab/Enter to move between cells and add a row, a check of the whole table before saving (empty required cells, duplicates), one save and one undo, reuse of the CSV parser. The extension and iPhone keep the single-term dialog (small screens); they already have file import for bulk
