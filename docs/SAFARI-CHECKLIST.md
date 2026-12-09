# Safari (Mac App Store) — Pre-Submission Checklist

The extension code is Safari-compatible — `chrome.*` is supported as an alias for `browser.*`. Safari extensions must be wrapped in a macOS app, built with Xcode, and distributed through the Mac App Store.

---

## 1. Prerequisites

- [ ] macOS with the latest Xcode (and command-line tools: `xcode-select --install`)
- [ ] Apple Developer Program membership ($99/year) — developer.apple.com/programs
- [ ] Signed in to Xcode: **Settings → Accounts**
- [ ] Version in `apps/extension/package.json` and `apps/extension/public/manifest.json` bumped and matching (see `CHANGELOG.md`)

---

## 2. Build the Xcode Project

```bash
npm run package:safari
```

This runs `npm run build` then `apps/extension/scripts/package-safari.mjs`, which:
- Copies `apps/extension/dist/` to `apps/extension/dist-safari/` with a patched `manifest.json` (does **not** modify `apps/extension/dist/`):
  - Replaces `background.service_worker` with `background.scripts`
  - Removes `optional_host_permissions` and `minimum_chrome_version`
- Runs `xcrun safari-web-extension-converter` to create `apps/extension/safari/TermBox/TermBox.xcodeproj`

Expected converter warning: `type` (module background) is flagged as unsupported by some Safari versions. Verify in the smoke test that default glossaries load on first install.

For a release, run the quality gates first: `npm run lint && npm run typecheck && npm run test:coverage && npm run test:e2e`.

---

## 3. Configure Signing in Xcode

Open `apps/extension/safari/TermBox/TermBox.xcodeproj`:

- [ ] Select your **Team** on both the app target and the extension target (*Signing & Capabilities*)
- [ ] Bundle IDs are consistent (default `com.fuatyazar.termbox`; extension is `<app id>.Extension`)
- [ ] Set **Version** and **Build** on both targets (Build must increase with every upload)
- [ ] App category: **Productivity** (*General → App Category*)
- [ ] Confirm the app icon in `Assets.xcassets/AppIcon` looks sharp at 1024×1024 (`package:safari` re-renders it natively from `apps/extension/scripts/generate-icons.mjs` with the macOS 824/1024 icon grid; the converter's own output is a blurry upscale of the 128px icon)
- [ ] Confirm **App Sandbox** is enabled on both targets

---

## 4. Smoke Test in Safari

1. In Safari: **Settings → Advanced → Show features for web developers**
2. **Develop → Allow Unsigned Extensions** (resets on Safari quit)
3. Run the app in Xcode (⌘R), then **Safari → Settings → Extensions → TermBox** and enable it
4. Pin it to the toolbar and open the popup

Walk through these flows:

- [ ] Popup opens on first run with all 5 bundled glossaries loaded; AI / ML is the active source
- [ ] Search returns correct results (Term and Definition modes)
- [ ] Browse A–Z opens and shows all terms
- [ ] Add a term manually — appears in search immediately
- [ ] Add from a local CSV and JSON source pack
- [ ] PIN setup, lock, unlock (exercises `chrome.storage.session`)
- [ ] Download CSV and JSON
- [ ] Language switcher — switch to a non-English locale
- [ ] Dark mode and font size persist after closing and reopening the popup
- [ ] Popup resizes and is not clipped
- [ ] No errors in **Develop → Web Extension Background Content / popup inspector**
- [ ] Repeat on at least one other Safari version if available (Safari 16.4+ recommended)

---

## 5. Create the App Record

In **App Store Connect → Apps → New App**:

- Platform: **macOS**
- Name: `TermBox for Safari` (max 32 characters; `TermBox` is the iPhone app's name)
- Primary language: English
- Bundle ID: the one from Xcode
- SKU: any unique string, used: `termbox-safari`

---

## 6. Archive and Upload

- [ ] Select scheme **TermBox** with destination **Any Mac**
- [ ] **Product → Archive**
- [ ] In Organizer: **Distribute App → App Store Connect → Upload**
- [ ] Wait for processing, then attach the build to the version in App Store Connect

---

## 7. Store Listing Fields

### Name (up to 30 chars)
```
TermBox
```

### Subtitle (up to 30 chars)
```
Glossary & Acronym Lookup
```

### Promotional text / Description
Paste this into the **Description** field. It is plain ASCII on purpose: App Store Connect rejects check marks, arrows and similar symbols ("one or more invalid characters"), so do not paste the Chrome text from `docs/CWS-CHECKLIST.md`.
```
After installing, open Safari > Settings > Extensions and enable TermBox.

TermBox turns any CSV file into a fast, searchable glossary, available instantly from your Safari toolbar.

Perfect for:
- Acronym lookup and abbreviation expansion
- Technical glossaries (medical, legal, engineering, AI/ML, finance)
- Team or company-specific terminology
- Any domain jargon you need close at hand

HOW IT WORKS
1. Prepare a CSV with a "term" and "definition" column (plus optional full_form, aliases, domain)
2. Load it into TermBox from a local file
3. Search instantly, no internet connection needed

KEY FEATURES
- Build your own custom glossary: bring any CSV or JSON source pack
- Create a glossary from scratch: no CSV needed, add terms directly in the app
- Edit and delete individual terms: open any result to change or remove it
- Browse all terms A-Z: a full alphabetical list with one click
- PIN protection: encrypt any source with AES-256-GCM; unlock once per session
- Acronym expander: add a full_form column to expand abbreviations
- Aliases: one entry can match multiple names (e.g. "PCR", "qPCR", "rt-PCR")
- Multiple glossaries: load several sources and search across all of them
- Search as you type, by term name or inside definitions; accents and capital letters do not matter
- Smart ranking: exact match, then prefix, alias and substring
- Export any glossary back to CSV or JSON
- 12 built-in languages: English, German, Spanish, French, Japanese, Korean, Portuguese, Kinyarwanda, Kiswahili, Turkish, Vietnamese, Chinese (Simplified)
- Install custom language packs from a JSON file
- Author credits: CSV and JSON glossaries can embed author name and URL
- Fully offline after first load: no server, no account, no subscription
- Dark mode, adjustable font size, resizable popup
- Open source: MIT licence, code on GitHub

PRIVACY
Stores data only on your device. No analytics, no tracking, no external connections.
```

### Keywords (up to 100 chars)
```
glossary,acronym,terminology,csv,dictionary,lookup,abbreviation,jargon,offline
```

### Category
`Productivity`

### URLs
- Support URL: `https://fuatyazar.com/termbox`
- Marketing URL: `https://fuatyazar.com/termbox`
- Privacy policy URL: `https://github.com/fuvito/termbox/blob/main/PRIVACY.md`

### Copyright / License
```
© Fuat Yazar
```
(Source is MIT; see `LICENSE`.)

### Age rating
Complete the questionnaire — all answers **None**.

### App Privacy
Select **Data Not Collected** (no analytics, no tracking, no external requests).

### Export compliance
The extension uses AES-256-GCM (Web Crypto) for user-data PIN protection. In Xcode set `ITSAppUsesNonExemptEncryption` appropriately; answer the export compliance question in App Store Connect (encryption is used for local data protection only — typically exempt, confirm with the current Apple questions).

---

## 8. Store Assets

| Asset | Requirement | Status |
|---|---|---|
| macOS screenshots | 1280×800, 1440×900, 2560×1600 or 2880×1800; 1–10 images, no alpha | `docs/screenshots/{sample_search,dark_search,glossary_sources,full_screen_image,about_credits,language_*}.png` are 1280×800 without alpha — usable as-is. Ideally add a Safari-captured shot |
| App icon | 1024×1024 in the asset catalog | Generated by `npm run package:safari` (all 10 macOS sizes, native resolution) |
| Extension toolbar icons | `icons` / `action.default_icon` in manifest | `apps/extension/public/icon16/48/128.png` — already present |
| Promo tiles (440×280, 920×680, 1400×560) | Not used by the App Store | Skip |

---

## 9. Notes for App Review

```
TermBox is a Safari Web Extension for looking up glossary and acronym terms.
After installing, enable it in Safari → Settings → Extensions → TermBox, then click the
toolbar icon. Five glossaries are bundled and load automatically on first use.

All logic runs locally. No account, no login, no network requests, no remote code.
No data is collected. Optional PIN protection encrypts user-loaded glossaries locally.
```

---

## 10. Submit and Review

- [ ] Submit for review in App Store Connect
- [ ] Typical review: 1–3 days for new apps; rejections require a new build number
- [ ] After approval the extension is available from the Mac App Store; users enable it in Safari → Settings → Extensions

---

## 11. Updates

- [ ] Bump version in `apps/extension/package.json` and `apps/extension/public/manifest.json`, update `CHANGELOG.md`
- [ ] `npm run package:safari`, increase the Build number in Xcode, archive and upload
