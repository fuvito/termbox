# TermBox mobile — publishing step by step

Written 2026-12-06, reordered the same day: **iPhone first (Part A), Android later (Part B).** Tick each box as you finish it. What each requirement means, and why, is in [MOBILE-STORE-REQUIREMENTS.md](MOBILE-STORE-REQUIREMENTS.md). Draft store text and questionnaire answers are in [MOBILE-RELEASE.md](MOBILE-RELEASE.md).

**Plan for the iPhone release**

1. Decide (A0) and enrol in the Apple Developer Program (A1). Enrolment can take days, so start it first.
2. While you wait: prepare the project (A2) and take the iPhone screenshots.
3. Build once with the `production` profile and install it through **TestFlight** (A3). This skips the ad hoc `preview` route, which would need your iPhone registered with Apple first and gains nothing here.
4. Fill in the App Store listing and submit (A4).

**Recommendation for the first release: iPhone only.** Set `"supportsTablet": false` so Apple does not ask for iPad screenshots and you do not have to make a tablet layout first. The app still installs on an iPad, shown in a phone-sized window. Turn iPad support on in a later version, together with the tablet layout.

Commands run from `apps/mobile` unless stated. Replace `eas` with `npx eas-cli` if it is not installed globally.

---

# Part A — iPhone (App Store)

## A0 — Decisions (about half an hour)

- [x] **Individual** account for Apple (decided 2026-12-06)
- [x] **Developer name:** Fuat Yazar (decided 2026-12-06)
- [x] **iPad:** off for now (decided 2026-12-06; `supportsTablet` is `false`)
- [x] **First public version number:** `1.0.0` (decided 2026-12-06)
- [x] **Encryption declaration:** declared exempt (`ITSAppUsesNonExemptEncryption = false`), decided 2026-12-07. First decided `true` on 2026-12-06, but build 5 was rejected with ITMS-90592 because a non-exempt declaration needs an export-compliance code and documentation in App Store Connect. Reason for exempt: the app uses only standard algorithms (AES-256-GCM, PBKDF2) to protect the user's own data on the device; it does not send anything or provide encryption as a service. Answer Apple's questions the same way if asked
- [x] **Bundle ID** confirmed: `com.fuatyazar.termbox.mobile` (2026-12-06; cannot change after the first upload)
- [x] App name `TermBox` is available on the App Store (you find out when you create the app record)

---

## A1 — Accounts (start now; enrolment can take days)

- [x] Apple ID with two-factor authentication turned on
- [x] Enrol in the **Apple Developer Program** at developer.apple.com/programs (pay the yearly fee)
- [x] Wait for enrolment approval; complete any identity checks (done 2026-12-07)
- [x] Sign in to **App Store Connect** and accept all agreements (Business section)
- [x] Note your **Team ID** (Membership details); kept out of the repository, enter it when `eas build` asks
- [x] Expo: `eas login` succeeds (account `fuatyazar`)
- [x] The project is linked with `eas init` (2026-12-07): project ID and owner are in `apps/mobile/app.json`. Run `eas` commands from `apps/mobile`, not the repository root

---

## A2 — Prepare the project

- [x] `npm install` at the repository root, then `npm run check` passes (lint, typecheck, tests) (passed 2026-12-09)
- [x] In `apps/mobile/app.json`: **version** set to `1.0.0` (G3)
- [x] In `apps/mobile/app.json`: `expo.ios.config.usesNonExemptEncryption` set to `false` (G1; was `true` until 2026-12-07)
- [x] In `apps/mobile/app.json`: `ios.supportsTablet` set to `false` (G2)
- [x] `apps/mobile/assets/icon.png` is 1024 × 1024 with **no transparency** (checked 2026-12-06: RGB, no alpha)
- [x] `CHANGELOG.md` has a section for this release (Unreleased, 2026-12-09)
- [x] `PRIVACY.md` covers the mobile apps (re-read 2026-12-06 against the app; clipboard line added). Still to do: push it so the public link works
- [x] The duplicate-ID fix for the extension is released first or together (G9). Extension 1.1.0 contains it; upload it to the extension stores first (1.1.0 submitted to Chrome, Firefox and Safari 2026-12-09; approvals pending)
- [x] Commit and push, so the store links work (pushed 2026-12-09)
- [x] **iPhone screenshots** taken (2026-12-06) in `docs/store/iphone-6.9/`: search with an opened term, Browse A–Z, Sources, dark mode, Settings. 1320 × 2868 JPEG (iPhone 18 Pro Max simulator, status bar 9:41), no alpha. Check Apple's current size list when you start the listing; retake after any visible change and add a PIN screen if you like
- [x] Splash screen added (2026-12-06): the app icon on white, dark grey in dark mode (`expo-splash-screen` in `app.json`). Not yet seen on a device; check it in the TestFlight build

---

## A3 — Build, install through TestFlight, and test on your iPhone

- [x] `eas build --profile production --platform ios` completes (the build number increases automatically; EAS signs the app with certificates it creates for you, asking for your Apple sign-in)
- [x] Create the **app record** first (see "App record" in A4), then `eas submit --platform ios` uploads the build (select it; sign in to Apple when asked)
- [x] (done 2026-12-07, build 6) The build appears in **TestFlight** (usually within 10–15 minutes) and its status is not "Missing Compliance"; if it is, answer the export-compliance questions (the app uses standard encryption to protect data on the device; it is not sent anywhere). Note your answers in this file for next time (G1)
- [x] Install the **TestFlight** app on your iPhone, accept the invitation (add yourself as an internal tester), install TermBox (done; works, 2026-12-09)

Walk through on the iPhone:

- [x] First launch loads the five bundled glossaries; AI / ML is active
- [x] Search (Term and Definition), browse A–Z, open a result, copy, edit and delete a term
- [x] Add from a CSV file, from a JSON pack, and from a web address; check for updates on a URL glossary
- [x] `termbox://import?url=…` opens the import screen with the app **closed** and with it **already running**
- [x] PIN: set, lock, unlock; check how long unlocking takes on a real iPhone (the native build should be much faster than Expo Go)
- [x] Auto-lock after the chosen time in the background
- [x] Backup and restore round trip
- [x] Change language (including Kinyarwanda and Swahili), dark mode, text size
- [x] **Splash screen** looks acceptable (never seen outside Expo Go)
- [x] Screen reader pass with **VoiceOver**
- [x] No crashes or red error screens

(Walk-through reported as working on the TestFlight build by the owner, 2026-12-09; individual results were not itemised.)

If something needs fixing: change the code, bump nothing (build numbers increase on their own), and run the build and submit again.

---

## A4 — App Store listing and submission

### App record

- [x] In App Store Connect → **Apps → New App**: platform **iOS**, name `TermBox`, primary language, bundle ID `com.fuatyazar.termbox.mobile`, SKU (any unique string, for example `termbox-mobile`) (done)
  - Or let `eas submit` create it the first time you sign in with your Apple ID
- [x] Note the **Apple ID** of the app (App Information → General); this is `ascAppId` for `eas.json` (G4) (6844037538, already in `eas.json`)

### Build and upload (already done in A3)

- [x] The TestFlight build you tested in A3 is the one to submit

### Listing

- [x] **Screenshots:** at least one for iPhone with Dynamic Island, and one for **iPad 13-inch** only if iPad is supported; PNG or JPEG, **no alpha**
- [x] **Subtitle** (up to 30 characters; the draft is `Offline glossary & acronyms`), **description**, **keywords** (up to 100 characters), **promotional text** (optional)
- [x] **Support URL** `https://fuatyazar.com/termbox`; **Marketing URL** (optional); **Privacy Policy URL**
- [x] **Category** (Reference), **copyright** (`© Fuat Yazar`)
- [x] **App Privacy:** **Data Not Collected**
- [x] **Age rating:** complete the questionnaire
- [x] **Export compliance:** matches the declaration you set in `app.json`
- [x] **Pricing and availability:** Free; choose countries
- [x] **Select the build** for the version
- [x] **Notes for review:** no login; five glossaries are bundled; PIN protection optional; how to test "add from address" (give a link to a sample CSV in the repository such as `https://github.com/fuvito/termbox/blob/main/samples/cybersecurity.csv`)
- [x] **Version release:** manual, automatic, or phased
- [x] **Add for review** → **Submit to App Review**

(Listing filled in and submitted to App Review by the owner on 2026-12-09. Screenshots went into the 6.1\"/6.3\" slot as 1206 x 2622 PNG copies; the 6.9\" files are 1320 x 2868.)

- [ ] Respond to any reviewer message in App Store Connect; resubmit if rejected

---

---

# Part B — Android (Google Play), later

Start this when the iPhone release is submitted. Google's closed test (14 days) is the longest step of the whole project, so begin it early if you want Android soon.

## B0 — Decisions

- [x] (decided 2026-12-12: **personal** account, developer name Fuat Yazar; the Play Console login is the owner's older personal Google account (created before 13 Nov 2023, so the 12-tester closed test is expected NOT to apply; confirm in the Play Console dashboard); the public support email stays termbox365@gmail.com) **Individual or organisation** for the Google account (Google's 12-tester rule applies to personal accounts created after 13 November 2023)
- [x] (2026-12-12: Fuat Yazar) **Developer name** to show publicly on Google Play
- [x] (2026-12-12: termbox365@gmail.com) **Public support email** for the Play listing

---

## B1 — Accounts

- [ ] Create a **Google Play Console** developer account at play.google.com/console (pay the one-time fee)
- [ ] Complete identity verification (and organisation details if applicable)
- [ ] Note the date the account was created (decides whether the 12-tester rule applies)
- [ ] Add a public contact email in the account details

---

## B2 — Prepare and test the Android build

- [ ] `apps/mobile/assets/adaptive-icon.png` looks right inside Android's circle, squircle and square masks (keep the artwork inside the centre two thirds). Note: it is stored as RGBA, which is fine for Android
- [ ] `eas build --profile preview --platform android` completes, and you install it on a **real Android phone**
- [ ] Test on the **oldest Android version** you can find (the minimum is Android 7) and on a **recent Android (15 or newer)**: header and content are not hidden under the status or navigation bars (edge-to-edge)
- [ ] Check the keyboard never covers a field (Term, Settings, PIN screens) and run the walkthrough from A3 on Android, with **TalkBack** instead of VoiceOver

---

## B3 — Google Play: app setup and listing

Do this while testing; it does not need a finished build except for the closed test.

- [ ] In Play Console choose **Create app**: name `TermBox`, default language, **App**, **Free**, accept the declarations
- [ ] Work through the dashboard's **Set up your app** tasks:
  - [ ] **Privacy policy:** enter the public URL
  - [ ] **App access:** all functionality is available without logging in
  - [ ] **Ads:** No
  - [ ] **Content rating:** complete the questionnaire
  - [ ] **Target audience and content:** adults / general audience, not directed to children
  - [ ] **News app / Government / Financial features / Health:** answer each (none apply, unless Play lists others)
  - [ ] **Data safety:** no data collected or shared; data encrypted on the device
- [ ] **Store listing:**
  - [ ] Short description (up to 80 characters) and full description (from `MOBILE-RELEASE.md`)
  - [ ] App icon, 512 × 512 PNG
  - [ ] Feature graphic, 1024 × 500
  - [ ] Phone screenshots (at least two); tablet screenshots if you want them
  - [ ] Category and contact details (email, website `https://fuatyazar.com/termbox`)
- [ ] **Play App Signing:** accept it at the first upload (a Google-generated app signing key is the safest)


### Listing text (plain ASCII; App Store Connect rejects check marks, arrows and long dashes)

**Promotional text** (up to 170 characters, can be changed any time):
```
Look up any term or acronym in seconds, offline. Five glossaries included, or bring your own CSV.
```

**Description** (up to 4000 characters):
```
TermBox is a fast, private glossary and acronym lookup for your iPhone. Type a few letters and see the meaning right away, with no internet connection and no account.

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
- Browse all terms A-Z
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
- Works with VoiceOver

PRIVACY
Your glossaries stay on your device. TermBox has no account, no analytics, no tracking and no ads. It only connects to the internet when you ask it to load a glossary from a web address.

TermBox is free and open source (MIT licence). Source code and sample glossaries: github.com/fuvito/termbox
```

**Review notes:**
```
No login is needed. Five glossaries are bundled and the app works offline.
PIN protection is optional (Glossaries, then the ... menu on a glossary, then Add PIN protection).
To test "add from a web address", use: https://raw.githubusercontent.com/fuvito/termbox/main/samples/cybersecurity.csv
The termbox:// link scheme opens the import screen, for example termbox://import?url=https://raw.githubusercontent.com/fuvito/termbox/main/samples/cybersecurity.csv
Encryption: standard algorithms only (AES-256-GCM, PBKDF2) to protect the user's own data on the device; nothing is sent anywhere.
```

### Google service account (for `eas submit`; or skip and upload by hand)

- [ ] In Google Cloud, create a project (or use one), then create a **service account** and download its **JSON key**
- [ ] Enable the **Google Play Android Developer API** for that project
- [ ] In Play Console → **Users and permissions**, invite the service account's email and give it access to the app (release permissions)
- [ ] Upload the key to Expo: `eas credentials --platform android` → production → Google Service Account → set up a key for Play Store submissions
- [ ] Keep the JSON key **out of git** (never commit it) and store it safely

---

## B4 — Google Play: closed test and production

- [ ] `eas build --profile production --platform android` produces an `.aab`
- [ ] Submit it: `eas submit --platform android` (creates the first release on the **internal testing** track), or upload the `.aab` by hand in Play Console
- [ ] **Internal test:** add yourself to a testers list; install from the Play link; check the app works
- [ ] **Closed test** (needed if your personal account is newer than 13 November 2023):
  - [ ] Create a closed-testing track and a testers list
  - [ ] Recruit **at least 12 testers** and have each one **opt in** with the test link
  - [ ] Keep all 12 opted in **for 14 days in a row** (testers who leave and rejoin restart their 14 days; keep a few extra in case someone drops out)
  - [ ] Ask testers to use all features, so you can describe real testing when you apply
  - [ ] Fix problems they report, and upload a new build if needed (the 14 days are about opt-in time, not the build)
- [ ] Apply for **production access** on the Play Console dashboard and answer its questions
- [ ] Create the **Production** release, add release notes, **roll out** (consider a staged rollout, for example 20%)
- [ ] Wait for Google's review; fix and resubmit if rejected

If your account is exempt from the closed test (organisation, or created before 13 November 2023), you can go from internal testing straight to a production release once the setup tasks are complete.

---

# Part C — After release

## C1 — After release

- [ ] Open the store page(s) in a browser and from a phone; check text, screenshots and links
- [ ] Install from the store on a clean device and run the first-launch test
- [ ] Tag the release in git (`mobile-v1.0.0`) and update `CHANGELOG.md`
- [ ] Add the store links to `README.md` and to the homepage
- [ ] Watch store reviews and crash reports (App Store Connect → Crashes; Play Console → Android vitals)
- [ ] Answer reviews and support email
- [ ] Update `PRIVACY.md` first if the app ever starts collecting anything or adds analytics

---

## C2 — Updating

- [ ] Bump `version` in `app.json` (build numbers and version codes increase automatically)
- [ ] Update `CHANGELOG.md`
- [ ] `eas build --profile production --platform all`
- [ ] `eas submit --platform ios` and `eas submit --platform android`
- [ ] Apple: add "What's New", select the build, submit for review
- [ ] Google: promote the release on the production track (staged rollout)
- [ ] **Yearly:** renew the Apple Developer Program membership (the app disappears from sale if it lapses)
- [ ] **Watch the deadlines:** Apple's April 2027 SDK 27 minimum, and Google's yearly target-API increase (each August). Upgrade the Expo SDK in time so you can still publish updates

---

## Quick reference — commands

```bash
cd apps/mobile
eas login
eas build:configure                                       # first time only
eas build --profile production --platform ios             # iPhone: store build, then TestFlight
eas submit --platform ios

# Later, for Android
eas build --profile preview --platform android            # installable test build
eas build --profile production --platform android         # .aab for Google Play
eas submit --platform android

# Only if you want an ad hoc iPhone build without TestFlight
eas device:create                                         # register an iPhone with Apple first
eas build --profile preview --platform ios
eas credentials --platform android                        # service account key for submits
```

`eas.json` has a `preview` profile (internal distribution) and a `production` profile (automatic build numbers). Its `submit.production.ios.ascAppId` is set (6844037538).
