# TermBox web version — ideas and plan

Recorded 2026-12-09. This is the **next phase** of the project, after the browser extensions (Chrome, Edge, Firefox, Safari) and the iPhone app (Android later). It is at the **idea stage**: nothing is designed or decided yet. Items here are proposals, not commitments.

> **Update 2026-12-09:** the first version is **local-first**: data stays in the browser and there is no server or accounts. The accounts, sharing and inbox ideas below are a later stage. See `docs/WEB-BRIEF.md`.

## What it is

A web version of TermBox that runs in any browser, with no install. It keeps what people like about TermBox (fast search, glossaries, acronym lookup) and adds things the extension and the app cannot do on their own.

## Ideas so far

### User accounts
- Sign up and sign in, so a person's glossaries follow them across devices
- Keep the offline, no-account use of the extension and the app working as it does today; accounts are for the web version only

### Glossaries that users create, maintain and export
- Create a glossary from scratch in the browser, edit terms in a table, import from CSV or JSON
- Export to CSV or JSON, the same formats the extension and app use, so a web glossary opens in them and the other way round
- Keep the full history of a glossary so changes can be reviewed or undone (to decide)
- Share a glossary with a link, or with chosen people (to decide)

### Collecting ideas and suggestions
- A way for people to suggest new glossaries, new terms and corrections to existing terms
- Votes or comments on suggestions, and a way for the glossary's owner to accept or reject them
- A place to collect product ideas for TermBox itself

### Other ideas to keep in mind
- **Embeddable glossary search** (idea 2026-12-09): let other sites put a TermBox search box on their own pages, showing a glossary they provide (a CSV or JSON address, or terms written into the page). Read-only, no accounts. First step an iframe at `/termbox/web/#/embed?src=...`; later a web component (`<termbox-glossary src="...">`) built from the same screens. Needs: the landing site to allow framing for that one path, an in-memory store (the visitor's own library is on another origin and is not shared), theme options, and no PIN or editing. See section 11 of `docs/WEB-TASKLIST.md`
- Public gallery of glossaries people choose to publish (the extension and app already have a "Browse glossaries" page on the landing site)
- Import a web glossary into the extension or the iPhone app with one tap (the `termbox://import?url=` link already exists)

## Where the code lives

Proposal, recorded 2026-12-09. Not final until the product brief is written.

- **Free web version: `apps/web` in this repository.** It fits the existing npm workspaces layout (`apps/extension`, `apps/mobile`, `packages/core`) and reuses `packages/core` for CSV and JSON parsing, search and source packs. A fix in `packages/core` then reaches the extension, the iPhone app and the web version together. Everything here is public and open source (MIT)
- **Things that are not public: a separate private repository.** This repository is public on GitHub and anything committed to it stays in its history, so anything that should stay private must never be committed here. The public app has to work on its own, without the private repository
- **Server side:** accounts and stored glossaries need a server and a database. Decide whether that code is public (in `apps/web`) or private (in the private repository, with `apps/web` calling it through an API)
- **Hosting:** decided 2026-12-09 for the first version: static files served by the landing site (`fuat-landing`, Next.js on AWS Amplify) at `fuatyazar.com/termbox/web`. Details in `docs/WEB-BRIEF.md`. A separate deployment stays possible later
- **Keep `packages/core` free of browser and server code**, so it can run in the extension, the app and the web version

## Questions to answer before building

- **Principles:** the extensions and the app have no backend and no accounts, and `PRIVACY.md` says so. The web version changes this for the web only. Decide how to explain it, and what is stored on a server.
- **Privacy and terms:** `PRIVACY.md` and `TERMS.md` need a web section (account data, what is stored, deletion). Apple and Google also ask for account deletion if the apps ever offer sign-in.
- **Backend and database:** which ones, and whether the server code is public (see "Where the code lives")
- **Shared code:** `packages/core` (CSV and JSON parsing, search, source packs) is meant to be reused here; keep it free of browser and server code
- **Content rules:** what can be published or suggested, and how it is moderated (see the glossary content checks in `docs/IMPROVEMENTS.md`)
- **Sync with the apps:** whether the extension and the iPhone app can later sign in and sync, or only import and export
- **Cost and hosting:** expected running cost

## First steps (proposal)

1. Write a short product brief: who it is for, three main use cases, what stays out of the first version
2. Choose the stack and hosting; sketch the data model (users, glossaries, terms, suggestions)
3. Build a small first version: sign in, create and edit a glossary, import and export
4. Add suggestions and idea collection
5. Update `PRIVACY.md`, `TERMS.md`, the user guide and the landing page for the web version
