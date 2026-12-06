# TermBox — Privacy Policy

_Last updated: 2026-12-06_

## Summary

TermBox does not collect, transmit, or share any personal data. Everything stays on your device. This policy covers the browser extension and the TermBox mobile apps for iOS and Android; where they differ, the mobile section below says so.

---

## Data storage

TermBox stores the following data **locally on your device only**, using `chrome.storage.local`:

| Data | Where | How stored |
|---|---|---|
| Glossary terms (plain sources) | Your device — `chrome.storage.local` | Plain JSON |
| Glossary terms (PIN-protected sources) | Your device — `chrome.storage.local` | AES-256-GCM encrypted blob; readable only with the correct PIN |
| Source metadata (name, term count, last loaded) | Your device — `chrome.storage.local` | Plain JSON |
| PIN security metadata (salt, encrypted DEK, recovery key hash) | Your device — `chrome.storage.local` | No plaintext PIN or key is ever stored |
| Session unlock key (cleared on browser close) | Your device — `chrome.storage.session` | Held in memory for the browser session only |
| Active source selection | Your device — `chrome.storage.local` | Plain JSON |
| UI preferences (dark mode, font size, popup size) | Your device — `localStorage` | Plain JSON |

None of this data ever leaves your device.

## Network requests

TermBox makes **no network requests** during normal use. All glossary data is loaded from local files on your device.

TermBox does **not**:
- Send analytics or telemetry
- Contact any TermBox or third-party server
- Track usage or behavior
- Embed any ad or tracking SDK

## Permissions

| Permission | Reason |
|---|---|
| `storage` | Save glossary data and preferences locally on your device |
| `optional_host_permissions: <all_urls>` | Reserved for a future URL-loading feature. Not used at runtime in the current version — no permission is ever requested or granted at install time. |

## Mobile apps (iOS and Android)

- **Storage.** Glossaries, settings and PIN security data are stored in the app's private storage on your device. Protected glossaries are stored encrypted (AES-256-GCM); the PIN and recovery key are never stored. A protected glossary stays readable in the app's memory until you lock it, the app has been in the background for the time you chose in Settings, or the app is closed.
- **Network requests.** The app makes a network request only when you add a glossary from a web address or tap **Check for updates** on one you added that way. The request goes to the address you chose or opened, over `https`, and that site receives the usual technical details of any web request, such as your IP address. TermBox itself receives nothing.
- **Files you share.** Exports and backups are written to a temporary file and handed to the system share sheet. Where they go from there is your choice. Unprotected glossaries in a backup are readable text; protected ones stay encrypted. Temporary files are removed when you lock a glossary and when the app starts.
- **Clipboard.** The **Copy** button puts a term's definition on your clipboard when you tap it. The apps never read the clipboard.
- **Permissions.** The apps ask for no device permissions such as location, contacts, camera or microphone.
- **No analytics, ads, accounts or tracking.** The same as the extension.

## Changes

If this policy changes, the updated version will be committed to this repository with a new date above.

## Contact

Visit the project homepage at <https://fuatyazar.com/termbox> or open an issue at <https://github.com/fuvito/termbox/issues>.
