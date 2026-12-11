# TermBox for Android: Google Play listing and form answers

Prepared 2026-12-12 so the Play Console forms can be filled in quickly once the account is verified. Nothing here has been entered in Play Console yet. Texts are plain ASCII on purpose. The iPhone listing is in `MOBILE-STORE-STEPS.md`; this file is the Android version.

## Account and contact

| Item | Value |
|---|---|
| Account | the owner's older personal Google account (created before 13 Nov 2023; confirm in the dashboard that the closed test is not required) |
| Developer name shown on Google Play | Fuat Yazar |
| Public support email | termbox365@gmail.com |
| Website | https://fuatyazar.com/termbox |
| Privacy policy URL | https://github.com/fuvito/termbox/blob/main/PRIVACY.md (the address the TermBox pages already link to) |
| App name | TermBox |
| Package name | com.fuatyazar.termbox.mobile |
| Category | Productivity (Education is the other fit) |
| Price | Free, no ads, no in-app purchases |

## Short description (80 characters at most)

```
Search acronyms and terms offline, in your pocket
```
(49 characters)

## Full description (4000 characters at most)

```
TermBox is a fast, private glossary and acronym lookup for your Android phone or tablet. Type a few letters and see the meaning right away, with no internet connection and no account.

Five glossaries are built in so you can start at once: AI / ML, cybersecurity, and more. Add your own from a CSV or JSON file, or from a web address, and keep them all in one place.

PERFECT FOR
- Acronym lookup and abbreviation expansion
- Technical glossaries (medical, legal, engineering, AI/ML, finance)
- Team or company terminology
- Study notes and exam preparation
- Any jargon you need close at hand

HOW IT WORKS
1. Pick a glossary or add your own (CSV, JSON, or a link to a file)
2. Type in the search box
3. Tap a result to read it, copy it, or edit it

KEY FEATURES
- Search as you type, by term name or inside definitions; accents and capital letters do not matter
- Browse all terms A-Z, with a row of letters to jump to any letter
- Five built-in glossaries, ready on first launch
- Add glossaries from a file or from a web address, and check a web glossary for updates
- Open a termbox:// link from a web page to add a glossary in one tap
- Create your own glossary from scratch: add, edit and delete terms
- Aliases: one entry can match several names (for example "PCR", "qPCR")
- Acronym expander: show the full form next to each abbreviation
- Optional PIN protection: encrypt a glossary with AES-256-GCM; auto-lock after the time you choose
- Back up and restore your glossaries, or export any of them to CSV or JSON
- 12 languages: English, German, Spanish, French, Japanese, Korean, Portuguese, Kinyarwanda, Kiswahili, Turkish, Vietnamese, Chinese (Simplified)
- Dark mode and adjustable text size
- Works with TalkBack

PRIVACY
Your glossaries stay on your device. TermBox has no account, no analytics, no tracking and no ads. It only connects to the internet when you ask it to load a glossary from a web address.

TermBox is free and open source (MIT licence). Source code and sample glossaries: github.com/fuvito/termbox
```

Check before pasting: "Works with TalkBack" only after the TalkBack pass on the Windows-tested phone; remove the line if the pass is not done. The tablet layout (centred column) should also be seen on the tablet.

## What's new (first release, 500 characters at most)

```
First release of TermBox for Android: five built-in glossaries, search as you type, Browse A-Z, add your own glossaries from a file or web address, optional PIN protection, backup and restore, 12 languages, dark mode.
```

## App content declarations (Play Console > Policy > App content)

| Declaration | Answer |
|---|---|
| Privacy policy | the URL above |
| Ads | No ads |
| App access | All functionality is available without login or special access |
| Content rating (IARC questionnaire) | Category: utility / reference. No violence, sexual content, profanity, drugs, gambling or user-to-user communication. Users can load their own glossaries from files or web addresses but nothing is shared with other users. Expected rating: Everyone / PEGI 3. Answer the questionnaire for the app as shipped |
| Target audience | 18 and over / general audience; not directed to children (do not tick under 13) |
| News app | No |
| Government app | No |
| Financial features | None |
| Health features | None (health glossaries are reference text only; no medical advice, no health data) |
| Data safety | see below |
| Advertising ID | The app does not use it (answer No) |

## Data safety form

- Does the app collect or share any of the required user data types? **No**
- Is all of the user data collected by your app encrypted in transit? Not applicable (nothing collected). If the form insists: the only network use is downloading a glossary from an address the person enters, over the address they chose.
- Can users request that data be deleted? Not applicable: all data stays on the device and is removed when the app is uninstalled or a glossary is deleted.
- Security notes to mention if asked: optional PIN protection encrypts a glossary on the device (AES-256-GCM, key from the PIN with PBKDF2).
- Clipboard: the app copies a definition to the clipboard when the person opens a result (Settings can turn it off); it never reads the clipboard.

## Permissions

The app asks for no dangerous permissions (no location, contacts, camera, microphone, storage). Android adds `INTERNET` automatically for downloads from web addresses. After the first upload, open Play Console > Release > App bundle explorer (or the "Permissions" list on the listing) and confirm that nothing else appears; if something does, tell Claude so it can be removed from `apps/mobile/app.json`.

## Graphics (already made)

| Asset | File | Size | Note |
|---|---|---|---|
| App icon | `docs/play-store/app-icon-512.png` | 512 x 512 PNG | made from `apps/mobile/assets/icon.png`; saved without a transparent channel (the icon is solid blue), which Play accepts |
| Feature graphic | `docs/play-store/feature-graphic-1024x500.png` | 1024 x 500 PNG | icon, name and "Any term or acronym, in seconds. Offline." on the brand blue; change the wording if you prefer |

## Screenshots (owner, from the phone and tablet)

Play wants at least 2 phone screenshots (PNG or JPEG, 320 to 3840 px per side, longer side at most twice the shorter), up to 8. Tablet screenshots (7-inch and 10-inch) are recommended. Suggested set, light mode, with the AI / ML glossary:
1. Search with a few results (type "api")
2. An opened term with its buttons
3. Browse A-Z with the letter row
4. The glossary list (Glossaries screen)
5. Dark mode search
6. Settings (language, text size, copy when opening)
Take the same screens on the tablet (landscape and portrait if the layout differs).

## Release steps once verified

1. Create the app (name TermBox, App, Free) and fill the declarations above.
2. `eas build --profile production --platform android` produces the `.aab`.
3. Upload the first release by hand in Play Console (internal testing), accept Play App Signing. Using `eas submit` needs a Google service account JSON key; by hand is simpler for the first release.
4. Install from the internal test link on the phone and tablet and check the app works.
5. Move to production (closed test only if the dashboard still asks for it).
