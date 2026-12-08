# TermBox — Privacy Policy

_Last updated: 2026-12-08_

## Summary

TermBox does not collect, transmit, or share any personal data. Everything stays on your device. This policy covers the TermBox browser extensions (Chrome, Edge, Firefox and Safari) and the TermBox mobile apps (iOS and Android).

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
