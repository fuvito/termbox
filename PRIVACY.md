# TermBox — Privacy Policy

_Last updated: 2026-12-10_

## Summary

TermBox does not collect, transmit, or share any personal data. Everything stays on your device. This policy covers the TermBox browser extensions (Chrome, Edge, Firefox and Safari), TermBox on the web (a web page you open in any browser) and the TermBox mobile apps (iOS and Android).

---

## What applies everywhere

- Your glossaries, settings and PIN security data stay on your device. There is no TermBox server and no account.
- Protected glossaries are stored encrypted (AES-256-GCM). The PIN and recovery key are never stored.
- No analytics, telemetry, ads or tracking, and no third-party SDK for any of these.

## Browser extensions (Chrome, Edge, Firefox, Safari)

### Data stored on your device

| Data | Where | How stored |
|---|---|---|
| Glossary terms (unprotected) | The browser's extension storage | Plain JSON |
| Glossary terms (PIN-protected) | The browser's extension storage | AES-256-GCM encrypted |
| Glossary names, term counts, load dates, the selected glossary | The browser's extension storage | Plain JSON |
| PIN security data (salt, encrypted data key, recovery key hash) | The browser's extension storage | No plain PIN or key is stored |
| Unlock key | The browser's session storage | Cleared when the browser closes |
| Preferences (theme, text size, window size, language packs) and your last search | The extension's local storage | Plain text |

### Network requests

The extension makes **no network requests** during normal use. Glossaries are loaded from files you choose. Links you click, such as an author's page in About, open in your browser as ordinary web pages.

### Clipboard

Choosing a result copies its definition to your clipboard. The extension never reads the clipboard.

### Permissions

| Permission | Reason |
|---|---|
| `storage` | Save glossaries and preferences on your device |
| Optional access to websites (`<all_urls>`, Chrome and Edge) | Reserved for a future feature that adds a glossary from a web address. Not requested when you install, and not used by the current version |

## TermBox on the web

TermBox on the web is a page at <https://fuatyazar.com/termbox/web>. It runs entirely in your browser.

### Data stored on your device

| Data | Where | How stored |
|---|---|---|
| Glossary terms (unprotected) | The browser's site storage (IndexedDB) for the TermBox page | Plain JSON |
| Glossary terms (PIN-protected) | The same | AES-256-GCM encrypted |
| Glossary names, term counts, load dates, the selected glossary | The same | Plain JSON |
| PIN security data (salt, encrypted data key, recovery key hash) | The same | No plain PIN or key is stored |
| Unlock key | The browser's session storage | Cleared when the tab closes |
| Preferences (theme, text size, language, language packs), the date of your last backup and a count of changes since | The same site storage | Plain text |
| Copy of the app itself, for offline use | The browser's cache, kept by a service worker | The page's own files |

There is no TermBox server and no account. Clearing the site's data in your browser removes all of it, and glossaries you did not back up are lost. TermBox asks the browser to keep the data and shows, in Settings, whether it agreed.

### Network requests

- **Loading the page.** Opening TermBox on the web loads the page's files from fuatyazar.com, like any website. The site operator's web server may keep ordinary access logs. TermBox adds no analytics, cookies, tracking or third-party scripts, and the page tells the browser not to send a referrer. After the first visit the app works offline.
- **Adding a glossary from a web address.** Only when you add a glossary from a web address, or open a TermBox link with one, the page asks you to confirm and then downloads from that address over `https`. That site receives the usual technical details of any web request, such as your IP address. TermBox itself receives nothing.
- **Nothing else.** The page's content security policy allows no other outside scripts, styles, fonts, frames or forms.

### Files, clipboard and suggestions

Exports and backups are files your browser saves where you choose. Unprotected glossaries in a backup are readable text; protected ones stay encrypted. Choosing a result copies its definition to your clipboard; the page never reads the clipboard. The page asks for no device permissions such as location, camera or microphone. If you send a suggestion, it is an email from your own mail app to the address shown; TermBox does not send it for you.

### Embedded glossary search

Other websites can show a TermBox glossary search in a frame (`https://fuatyazar.com/termbox/web/embed.html`), directly or with the `<termbox-glossary>` tag (a small script from `https://fuatyazar.com/termbox/web/termbox-glossary.js` that adds that frame). In that page your browser loads the page's files from fuatyazar.com and downloads the glossary file named by the embedding website, from wherever that website hosts it; that site receives the usual technical details of a web request, such as your IP address. The embedded page sets no cookies and saves nothing on your device (the glossary is kept in memory only), cannot see glossaries you added in TermBox on the web, and has no analytics or tracking. The website that embeds it is responsible for its own use of your data.

## Mobile apps (iOS and Android)

- **Storage.** Glossaries, settings and PIN security data are stored in the app's private storage on your device. Protected glossaries are stored encrypted (AES-256-GCM); the PIN and recovery key are never stored. A protected glossary stays readable in the app's memory until you lock it, the app has been in the background for the time you chose in Settings, or the app is closed.
- **Network requests.** The app makes a network request only when you add a glossary from a web address or tap **Check for updates** on one you added that way. The request goes to the address you chose or opened, over `https`, and that site receives the usual technical details of any web request, such as your IP address. TermBox itself receives nothing.
- **Files you share.** Exports and backups are written to a temporary file and handed to the system share sheet. Where they go from there is your choice. Unprotected glossaries in a backup are readable text; protected ones stay encrypted. Temporary files are removed when you lock a glossary and when the app starts.
- **Clipboard.** The **Copy** button puts a term's definition on your clipboard when you tap it. The apps never read the clipboard.
- **Permissions.** The apps ask for no device permissions such as location, contacts, camera or microphone.

## Changes

If this policy changes, the updated version will be committed to this repository with a new date above.

## Contact

Visit the project homepage at <https://fuatyazar.com/termbox> or open an issue at <https://github.com/fuvito/termbox/issues>.
