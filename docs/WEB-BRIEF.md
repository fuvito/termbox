# TermBox web version — product brief (draft)

Written 2026-12-09 from the ideas in `docs/WEB-VERSION.md`, and **rewritten the same day as local-first**. **Draft:** every choice below is a proposal for the owner to confirm or change. Nothing here is built.

## One sentence

TermBox in any browser, with nothing to install: build and keep your own glossaries on your device, search them instantly, export them, and send suggestions to improve them.

## The decision: local-first, no server in the first version

The first version keeps all glossary data **in the user's browser** (IndexedDB), the same way the extension keeps it in extension storage. There are no accounts and no server-side processing. Only static files are hosted.

**Why:**
- Nothing to build or run on the server side: no database, sign-in, backups or account security
- Matches what TermBox already promises: no account, nothing leaves your device. `PRIVACY.md` changes very little
- No stored user content, so no moderation or data-breach risk
- Reuses `packages/core` and most of the extension's screens and tests
- Costs close to nothing to host, and can be installed as a web app (PWA) that works offline

**What it gives up, and how the first version copes:**

| Limit | How it is handled in the first version |
|---|---|
| No sync between devices | Export and import (CSV, JSON), and import from a web address, which already exists in the extension and the app |
| Data lost if the browser's data is cleared | Backup and restore, a visible reminder to back up, and a request to the browser to keep the data (persistent storage) |
| Browsers may delete unused site data (Safari does this for sites not used for a while; an installed web app is exempt) | Say so in the app; offer "install to your Home Screen or Dock"; remind people to back up |
| No share-by-link | Share a file; or point to a CSV or JSON that someone already hosts and import it by address |
| No suggestions inbox | A suggestions form that goes to an outside form service, to email, or to GitHub issues (to choose). See "Open questions" for the privacy wording |
| No accounts | Not needed. Accounts, sync and sharing are a later stage (below) |

## Address and hosting (decided 2026-12-09)

- **Address:** `https://www.fuatyazar.com/termbox/web`. The name matches `apps/web` and reads as a platform next to the extension and the iPhone app. Not used: `/termbox/app` (confusing next to the iPhone app), `/termbox/glossaries` (already the browse page), `/prod` (suggests a dev copy)
- **Hosting:** static files served by the landing site (`fuat-landing`, Next.js on AWS Amplify), in `public/termbox/web/`. Nothing runs on a server
- **How it gets there (first version):** a script in this repository builds `apps/web` (Vite, base path `/termbox/web/`) and copies the output into the landing repository; commit and push the landing repository to deploy. Later the landing build can fetch and build `apps/web` itself so no built files are committed
- **Landing site change:** one rewrite in `next.config.mjs`, `/termbox/web` to `/termbox/web/index.html`, because Next does not serve a folder's `index.html` by itself
- **Routing:** hash-based (`#/glossaries`) so a refresh needs no further rewrites
- **Web app install (PWA):** scope and service worker under `/termbox/web/`
- **Browser storage:** IndexedDB and localStorage belong to the whole origin (`www.fuatyazar.com`), so the web app prefixes its own keys; moving to another address later means users export and import their glossaries
- **Search engines:** add `noindex` to the web app's `index.html` while it is being tested

## The problem

TermBox works in a browser toolbar and on an iPhone, but a person who only has a computer without the extension, or who is on a locked-down work machine, cannot use it. There is also no comfortable place to edit a glossary: a proper table, bulk edits, import and export in one screen. And there is no easy way to tell a glossary's author "this term is wrong".

## Who it is for

1. **Individuals** who keep personal glossaries (students, professionals, language learners) and want to use them without installing anything
2. **Glossary authors** who prepare a list for others: a team lead with company acronyms, a teacher with course vocabulary. They build it on the web, export a CSV or JSON, and hand it out
3. **Readers** who use someone else's glossary and want to send a correction or a missing term

## Main use cases for the first version

1. **Create and maintain a glossary in the browser.** Make a glossary, add, edit and delete terms in a table, import a CSV or JSON file, and export it again. Exports use the same formats as the extension and the iPhone app, so a web glossary opens in both, and the other way round
2. **Search anywhere there is a browser.** Open the site (or the installed web app), and search with the same fast ranking as the extension, offline after the first load
3. **Send a suggestion.** A form for a new term, a correction, or an idea for TermBox itself

## Scope of the first version

**In:**
- Glossaries stored in the browser: create, edit, delete, import, export (CSV and JSON), the five built-in glossaries
- Search by term or definition, in one glossary or in all, with the same ranking as the extension
- Browse A-Z, copy a definition, optional PIN protection of a glossary (same encryption as the other apps), 12 interface languages, dark mode, text size
- Backup and restore of the whole library, and a reminder to back up
- Install as a web app (PWA)
- Suggestions and ideas form
- Privacy policy and terms updated for the web version
- Accessibility checks (axe) like the extension

**Not in the first version** (stage 2, only if people ask for it):
- Accounts, sign-in, account deletion
- Sync between devices
- Share a glossary by link, and an inbox where an owner accepts or rejects suggestions
- A public gallery of glossaries, comments and votes
- Real-time editing, team workspaces and roles

## Stage 2 (later, optional): accounts and sync

Only if real use shows the need. Local use keeps working without signing in. Sign-in would add:
- Sync of a person's glossaries between devices
- Share by link, read-only
- A suggestions inbox for glossary owners
- Account deletion and a server-side privacy section

Stage 2 needs a server and a database, and the decisions in "Where the code lives" in `docs/WEB-VERSION.md` (public or private server code, hosting). Do not start it before the first version has users.

## Principles

- **Free to use, open source.** The web app lives in `apps/web` in this repository (see `docs/WEB-VERSION.md`)
- **Your data is yours.** It stays on the device; export everything at any time in open formats; delete everything at any time
- **Same behaviour everywhere.** Reuse `packages/core` so parsing, search and encryption behave the same on every platform; keep `packages/core` free of browser and server code
- **Offline tools stay as they are.** The extension and the apps keep working with no account and no network
- **Collect nothing.** The first version has no analytics or trackers, and sends nothing anywhere unless the user loads a web address or sends a suggestion
- **Accessible from the start.** Keyboard, screen reader, contrast and text size

## What success looks like

Suggested measures, to confirm with the owner:
- A new visitor can search a built-in glossary within seconds and create and export their own in under five minutes
- A CSV exported from the web opens unchanged in the extension and the iPhone app, and the other way round
- Works on current Chrome, Edge, Firefox and Safari, on a computer and on a phone, and offline after the first load
- No accessibility test failures; no data loss reports after browser restarts

## Risks and open questions

- **Browser storage can disappear.** Users who never back up can lose glossaries. The backup reminder and persistent-storage request reduce the risk; they do not remove it
- **Storage size limits** differ per browser; test a large glossary (tens of thousands of terms) in each browser
- **Suggestions form and privacy.** Using an outside form service or GitHub means the suggestion text (and an email address, if the person gives one) goes to that service. Choose one, say so next to the form, and add it to `PRIVACY.md`
- **Reuse versus rewrite:** how much of the extension's popup code can be shared with the web app (the extension uses `chrome.*` storage, the web uses IndexedDB; put storage behind an interface)
- **Does the extension make the web version less needed?** The web version helps people who cannot install it; check that it does not confuse the story on the landing page

## Proposed next steps

1. Owner confirms or edits this brief (audience, scope, the local-first decision)
2. Choose how suggestions are collected (hosting and address are decided: see "Address and hosting")
3. Sketch the three main screens: search, my glossaries, glossary editor
4. Put storage behind an interface so the extension and the web app can share the screens, then build `apps/web`: search, glossaries, import and export, backup, PWA
5. Add the suggestions form; update `PRIVACY.md`, `TERMS.md`, the user guide and the landing page; run accessibility tests
6. Release; watch whether people ask for sync or sharing before deciding on stage 2
