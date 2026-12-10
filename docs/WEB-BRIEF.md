# TermBox web version — product brief (draft)

Written 2026-12-09 from the ideas in `docs/WEB-VERSION.md`. **Draft:** every choice below is a proposal for the owner to confirm or change. Nothing here is built.

## One sentence

TermBox on the web: sign in, build and keep your own glossaries, use them from any browser, and collect suggestions to improve them.

## The problem

TermBox today works only on the device where you installed it. Glossaries live in one extension or one phone. You cannot open the same glossary on another computer, edit terms in a proper table, or let colleagues, students or readers suggest corrections. A team that keeps a shared list of acronyms still ends up passing a CSV file around.

## Who it is for

1. **Individuals** who keep personal glossaries (students, professionals, language learners) and want them on every device
2. **Glossary owners** who maintain a list for others: a team lead with company acronyms, a teacher with course vocabulary, an author with domain terms
3. **Readers** who use someone else's glossary and want to say "this is wrong" or "please add this term"

## Main use cases for the first version

1. **Create and maintain a glossary in the browser.** Make a glossary, add, edit and delete terms in a table, import a CSV or JSON file, and export it again. Exports use the same formats as the extension and the iPhone app, so a web glossary opens in both
2. **Use it anywhere.** Sign in on any computer and search your glossaries with the same fast search as the extension
3. **Collect suggestions.** Anyone can suggest a new term or a correction on a glossary that its owner has opened for suggestions. The owner accepts or rejects each one. A simple form also collects ideas for TermBox itself

## Scope of the first version

**In:**
- Sign up, sign in, sign out, delete my account and data
- My glossaries: create, edit, delete, import, export (CSV and JSON)
- Search in one glossary or across all of mine, with the same ranking as the extension
- Share a glossary by link, read-only
- Suggestions on a shared glossary, with accept or reject by the owner
- A page for sending ideas about TermBox
- Privacy policy and terms for the web version

**Not in the first version** (keep it small; revisit once people use it):
- Real-time editing by several people at the same time
- Syncing with the extension and the iPhone app (import and export only)
- A public gallery of glossaries
- Comments, votes and notifications
- Team workspaces and roles beyond owner and reader

## Principles

- **Free to use, open source.** The public web app lives in `apps/web` and is open like the rest of the repository (see "Where the code lives" in `docs/WEB-VERSION.md`)
- **Your data is yours.** Export everything at any time in open formats; delete everything at any time
- **Offline tools stay as they are.** The extension and the apps keep working with no account and no network
- **Collect little.** Store only what the features need: an email address for sign-in, the glossaries and the suggestions. No advertising trackers
- **Same formats everywhere.** Reuse `packages/core` so parsing and search behave the same on every platform
- **Accessible from the start.** Keyboard, screen reader, contrast and text size are checked like in the extension (axe tests)

## What success looks like (first three months)

Targets to set once the owner confirms the plan; suggested measures:
- A new user can create a glossary and export it in under five minutes
- The CSV exported from the web opens unchanged in the extension and the iPhone app
- Owners receive and handle suggestions without help
- No accessibility test failures and no data loss reports

## Risks and open questions

- **Principle change:** the extension and apps promise no accounts and no backend. The web version needs both. `PRIVACY.md` and `TERMS.md` need a web section, and the landing page must explain the difference clearly
- **Moderation:** public suggestions and shared glossaries can contain bad content. Decide the rules, a report button and who reviews
- **Running cost and security:** a server, a database, backups and account security need an owner and a budget
- **Account sign-in method:** email and password, a magic link, or sign in with a provider
- **Hosting and stack:** its own deployment or part of the landing site; which backend and database (see "Where the code lives")
- **App store rules:** if the iPhone or Android app ever offers sign-in, Apple and Google require in-app account deletion

## Proposed next steps

1. Owner confirms or edits this brief (audience, first-version scope)
2. Choose sign-in method, hosting and stack; sketch the data model (users, glossaries, terms, suggestions, shares)
3. Make a clickable design of the three main screens: my glossaries, glossary editor, suggestions inbox
4. Build the first version in `apps/web`: sign in, glossaries, import and export, search
5. Add sharing and suggestions, then the ideas page
6. Update `PRIVACY.md`, `TERMS.md`, the user guide and the landing page; test accessibility
