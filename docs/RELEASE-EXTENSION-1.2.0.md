# Browser extension 1.2.0 — release notes and checks (2026-12-10)

Version 1.1.0 → **1.2.0** (new features, so a minor version). Packages rebuilt 2026-12-12 (the Browse letter strip and the windowed Browse of large glossaries are in; nothing was uploaded to a store before, so these stay version 1.2.0); `npm run check` passes. Each zip holds 25 files, manifest version 1.2.0, permission `storage` only, the open shortcut; the Firefox zip has the `termbox@fuvito` id.

## What's new (for the store listings)

Short (Chrome Web Store "what's new", Edge, Firefox release notes):

> **1.2.0**
> • Press Ctrl+Shift+K (Command+Shift+K on Mac) to open TermBox
> • Back up all your glossaries to one file and restore them (same file as the web and iPhone apps)
> • Protected glossaries lock again after 1, 5, 15 or 30 minutes without use (your choice; default 15)
> • Add a term in a dialog, with optional other names, domain and source reference
> • Pick a glossary right above the search box, or search all of them
> • One **Actions** menu per glossary instead of four small icons
> • A setting to stop copying a definition when you open a result
> • Easier to see and use with a keyboard or screen reader: visible focus everywhere, dialogs that keep focus, clearer text-field outlines
> • A full browser storage is now reported instead of silently losing a change
> • A reminder to back up after several changes, and the date of your last backup
> • Edit a term with the same dialog (other names, domain, source reference)
> • CSV files separated by semicolons or tabs (Excel in many countries) are read
> • Terms saved with a repeated id by old versions are repaired; "1 term" instead of "1 terms"
> • Browse has a row of letters (A–Z) to jump to a letter, and a very large glossary (over 1,500 terms) opens and scrolls quickly
> • Smaller permission list: the unused website-access permission is gone, only "storage" remains

## Store paperwork that changed

- **Permissions:** `optional_host_permissions` is removed from the manifest and the Chrome Web Store checklist. The publishing guide, the Firefox and Safari checklists and the two packaging scripts still mention it, only to say that the build strips that key from the manifest (nothing is left to strip; harmless). The "permission justification" box for it must be empty or removed in the Chrome Web Store dashboard (Privacy practices tab). The extension now asks for `storage` only.
- **Privacy policy (`PRIVACY.md`):** the row about optional website access is removed. If the policy is published at a separate address, update it there too.
- **New in the manifest:** `commands._execute_action` (suggested key). No permission is needed for it. Chrome ignores a suggested key that another extension already uses; the person can set it at `chrome://extensions/shortcuts`.
- **Safari:** the converter keeps the commands block; check the key in Safari (it may need another default).

## Files to upload (built, not committed)

From `apps/extension/` (run `npm run package`, `npm run package:firefox`, `npm run package:safari`; each runs the full check first):

| Store | File |
|---|---|
| Chrome Web Store, Edge Add-ons | `termbox.zip` |
| Firefox (AMO) | `termbox-firefox.zip` |
| Safari | `safari/` Xcode project (bundle id `com.fuatyazar.termbox`), archive in Xcode. The packaging script **creates the Xcode project from scratch each time**, so its version is 1.0, build 1, with no team, no export-compliance answer and no category: set version **1.2.0**, a new build number, your team, "Uses non-exempt encryption" = No and the Productivity category again, as in `docs/SAFARI-CHECKLIST.md`, before archiving |

## Manual checks still needed (cannot be done by the build)

- [ ] Chrome: load `dist/` unpacked; open with Ctrl+Shift+K; unlock a protected glossary, wait for the chosen time and open again (must ask for the PIN); make a backup, delete a glossary, restore it
- [ ] Edge: the same, and the store upload accepts the zip
- [ ] Firefox: the zip installs; **Add from file** with a backup file restores it (the importer window path); the shortcut works
- [ ] Safari: the shortcut key, the dialogs, backup download (Safari may handle downloads differently)
- [ ] VoiceOver (Safari/Mac) and NVDA (Firefox/Windows): open the add-term dialog, the Actions menu and the glossary list; focus must move in and return, and the menu items must be read
- [ ] A real full-storage case in a browser profile with a big glossary (the automatic test fills the real quota in Chromium)
- [ ] Translation check of the new settings and "More fields" strings in Kinyarwanda and Kiswahili (written by Claude, not by a native speaker)

## Not in this release (backlog, see `docs/TASKLIST.md`)

Idle lock and the copy setting on the web and iPhone; table entry for many terms (web); look up selected text; a "last backup" date and reminder in the extension; editing aliases from the result list.
