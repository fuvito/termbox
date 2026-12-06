# Releasing the TermBox mobile apps

> **Start with [MOBILE-STORE-STEPS.md](MOBILE-STORE-STEPS.md)** (step by step, iPhone first, Android later) and [MOBILE-STORE-REQUIREMENTS.md](MOBILE-STORE-REQUIREMENTS.md). This page keeps the draft store text and the questionnaire answers.

A checklist and draft store text. Items marked **you** need your accounts or decisions. Verify each store requirement against the store's current pages, since they change.

## 1. Accounts (you)

| Store | Needs | Notes |
|---|---|---|
| Apple App Store | Apple Developer Program membership (yearly fee) | Required for TestFlight and store releases. Enrollment can take days |
| Google Play | Google Play Console account (one-time fee) | New personal accounts may have to run a closed test with a set number of testers for some weeks before production access. Check the current rule when you register |
| Expo | A free account (you already have one) | Used for builds with EAS |

## 2. Build

The app identifiers are already `com.fuatyazar.termbox.mobile` on both platforms; change them in `apps/mobile/app.json` before the first upload if you want a different one, because they cannot change afterwards.

```bash
cd apps/mobile
npx eas-cli login
npx eas-cli build:configure          # first time only; links the project to your Expo account
npx eas-cli build --profile production --platform ios     # iPhone: goes to TestFlight after submit
npx eas-cli build --profile preview --platform android    # installable Android test build (later)
npx eas-cli build --profile production --platform android # .aab for Google Play (later)
npx eas-cli submit --platform ios
npx eas-cli submit --platform android
```

`eas.json` has a `preview` profile for internal testing and a `production` profile whose build numbers increase automatically. A first real build is also when to check, on devices:

- the splash screen. Only the icon is set up. Expo Go shows its own splash, so this has not been seen
- `termbox://import?url=…` links with the app closed and already running
- unlocking speed of PIN-protected glossaries on a real, older phone
- that the app opens on the oldest Android version you intend to support. The framework minimum is Android 7.0

## 3. Store information

### Draft text

**Name:** TermBox

**Apple subtitle (30 characters at most):**
> Offline glossary & acronyms

**Google Play short description (80 characters at most):**
> Search acronyms and terms offline, in your pocket

**Description:**
> TermBox turns glossaries into a fast, searchable reference that works offline.
>
> • Search terms, acronyms and definitions instantly
> • Browse A–Z
> • Start with ready glossaries for AI, cybersecurity, finance, software engineering and more
> • Add your own from a CSV or JSON file, or from a web address
> • Create, edit, copy and delete terms yourself
> • Protect a glossary with a PIN. It is encrypted on your device
> • Check a glossary you added from a link for updates
> • Back up and restore your library
> • Dark mode, adjustable text size, and 12 languages
>
> No account. No ads. No tracking. Your glossaries stay on your device.

**Keywords (Apple):** glossary, acronyms, terms, dictionary, jargon, onboarding, study, reference, offline

**Category:** Reference (or Education)

**Support / privacy URL:** `https://fuatyazar.com/termbox` and the policy in `PRIVACY.md`, which must be published at a public address

### Answers to the store questionnaires

| Question | Answer, as the app works today |
|---|---|
| Data collected | None. No analytics, ads, accounts or tracking |
| Network use | Only to download a glossary from an address the person enters or opens, and to check it for updates |
| User-generated content | People create and import glossaries for their own use; nothing is published or shared by the app |
| Encryption | The app uses AES-256-GCM and PBKDF2 to protect glossaries on the device. Apple asks an export-compliance question about this; read its current guidance and answer it yourself, using an adviser if unsure |
| Permissions | None |
| Age rating | Answer the questionnaire; the content is whatever glossaries people load, and the bundled ones are technical |

### Screenshots

Take them on current devices in each size the stores list when you start a listing. Useful screens: search results, an expanded term, Browse A–Z, the Sources list, dark mode, and the PIN unlock screen.

## 4. Before the first public release

(The detailed, ordered list is in `MOBILE-STORE-STEPS.md`. This is the short version.)

- [ ] Developer accounts created and verified
- [ ] `PRIVACY.md` published at a public address and linked in both listings
- [ ] Test builds installed on at least one iPhone and one Android phone
- [ ] Android tested on the oldest version you will support
- [ ] Native speakers have reviewed the Kinyarwanda and Swahili text
- [ ] The extension's duplicate-ID fix released first or together (see `CHANGELOG.md`)
- [ ] A version number chosen, and `CHANGELOG.md` updated
- [ ] Support contact ready for questions and bug reports
