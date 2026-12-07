# TermBox mobile — App Store and Google Play requirements

Written 2026-12-06, updated the same day for an **iPhone-first** release (Android later). Companion to [MOBILE-STORE-STEPS.md](MOBILE-STORE-STEPS.md) (the step-by-step list). The older [MOBILE-RELEASE.md](MOBILE-RELEASE.md) still holds the draft store text and the questionnaire answers.

Store rules change often. Facts below were checked on 2026-12-06 against Apple's, Google's and Expo's current pages (sources at the end). Re-check anything marked **(re-check)** before you submit.

**Status column:** **OK** = already met by this project · **Gap** = something to do · **You** = needs your account or decision.

---

## 1. What is being published

| | Value | Source in repo |
|---|---|---|
| App | TermBox (offline glossary and acronym lookup) | `apps/mobile` |
| Framework | Expo SDK 58, React Native 0.88, expo-router | `apps/mobile/package.json` |
| Bundle ID (iOS) / package (Android) | `com.fuatyazar.termbox.mobile` — cannot change after the first upload | `apps/mobile/app.json` |
| Version | `0.1.0` (iOS build number and Android version code are managed by EAS, `autoIncrement` on) | `app.json`, `eas.json` |
| Data collected | None. No accounts, ads, analytics or tracking | `PRIVACY.md` |
| Network use | Only to download a glossary from a web address the person enters or opens, and to check it for updates | `PRIVACY.md` |
| Encryption | AES-256-GCM and PBKDF2 protect PIN-locked glossaries on the device | `apps/mobile/src/crypto.ts` |
| Permissions | None requested | — |

The Safari extension is a **separate** Mac App Store app with its own bundle ID (`com.fuatyazar.termbox`). Its steps are in [SAFARI-CHECKLIST.md](SAFARI-CHECKLIST.md). It can share the same Apple Developer account.

---

## 2. Accounts

| | Apple App Store | Google Play |
|---|---|---|
| Account | Apple Developer Program | Google Play Console |
| Cost | Yearly fee (USD 99 at time of writing) **(re-check)** | One-time fee (USD 25 at time of writing) **(re-check)** |
| Who can register | Individual, or organisation (needs a legal entity and a D-U-N-S number) | Personal, or organisation (organisation needs a D-U-N-S number) |
| Identity checks | Apple ID with two-factor authentication; identity verification | Identity verification (and for some accounts a physical device check) |
| Enrolment time | Can take days | Verification can take days |
| Developer name shown to users | Your legal name (individual) or company name | Same |
| Extra | Agreements and tax forms in App Store Connect (needed even for a free app, to accept the free-app agreement) | Public contact email and (for organisations) address are shown on the listing |
| Also needed | Expo account (free) — you already have one | Same |

**Google testing rule for new personal accounts.** If your personal Play account was created **after 13 November 2023**, you must run a **closed test with at least 12 testers who stay opted in for at least 14 days in a row** before you can apply for production access. Organisation accounts are not subject to it. Build this time into your plan: it is the longest single step. Testers who leave and rejoin restart their 14 days.

**Decision (You):** individual or organisation, for each store. The name on the account becomes the public developer name, and it is hard to change later.

---

## 3. Technical requirements

### 3.1 Apple

| Requirement | Detail | Status |
|---|---|---|
| Build toolchain | Since 28 April 2026, uploads must be built with **Xcode 26 or later** using the **iOS 26 SDK or later**. Expo SDK 58 needs Xcode 26.4+ and is built for the iOS 27 SDK. EAS Build images handle this; you do not need a Mac to build with EAS | OK (SDK 58) |
| Next SDK deadline | Apple has announced the **27 SDKs** as the minimum from **April 2027** (day not given) **(re-check)** | Watch |
| Minimum iOS | Expo SDK 58 supports iOS 16.4 and newer | OK |
| Bundle identifier | Set in `app.json` | OK |
| Export compliance | You must answer how the app uses encryption. See 3.3 | **Gap** |
| Privacy manifest | Apps and the libraries inside them that use certain system APIs must declare a reason in a privacy manifest or the upload is refused. Expo and React Native ship these; confirm after the first build that the upload is accepted | Check at first upload |
| iPad | `"supportsTablet": true` makes the app run on iPad. That means **iPad screenshots are mandatory** and the layout must be acceptable on iPad. The evaluation notes a tablet layout is not done. **Recommendation: set it to `false` for the first release** (iPhone-first); the app still installs on an iPad in a phone-sized window | **Gap / decision** |
| Orientation | `"orientation": "portrait"` only. If iPad is supported, check Apple's current rule on portrait-only iPad apps and test iPad multitasking **(re-check)** | Check |
| Splash screen | Only the app icon is set; a default splash is used. Not seen on a device yet | Check |
| Encryption of data at rest, sign in, account deletion | The app has no accounts, so the account-deletion rule does not apply | OK |

### 3.2 Google

| Requirement | Detail | Status |
|---|---|---|
| Target API level | Since **31 August 2026**, new apps and updates must target **Android 16 (API 36) or higher**. Expo SDK 58 targets API 36 (compile SDK 37) | OK (SDK 58) |
| Minimum Android | Expo SDK 58 supports Android 7 and newer | OK |
| Upload format | Android App Bundle (`.aab`), built with the EAS `production` profile. The `preview` profile builds an installable file for your own testing | OK |
| App signing | Use **Play App Signing** (Google holds the app signing key; EAS holds your upload key). Choosing the Google-generated key lets you recover if the upload key is lost | **You** |
| Package name | Set in `app.json`. Cannot change after the first upload | OK |
| Adaptive icon | Present (`adaptive-icon.png`, brand background colour). A themed (monochrome) icon is optional | OK |
| Edge-to-edge | Apps targeting API 35+ draw edge to edge. Check screens on a real Android 15 or newer phone, especially the header and the keyboard | Check |
| 16 KB memory pages | Required for apps targeting Android 15+. Expo SDK 58 and React Native 0.88 support it; if you add native libraries, check they do too **(re-check)** | Check |
| Service account for automated upload | `eas submit` needs a Google service account key (see steps). Or upload the first `.aab` by hand in Play Console | **You** |

### 3.3 Encryption declarations (both stores) — needs your decision

TermBox encrypts protected glossaries with standard algorithms (AES-256-GCM, PBKDF2) on the device. It does not send encrypted data anywhere.

- **Apple.** The key `ITSAppUsesNonExemptEncryption` in the app's `Info.plist` answers the export-compliance question once instead of on every upload. `app.json` does **not** set it. Expo's project template sets it to `false` by default (meaning "only exempt encryption"), so a build today may declare that without anyone having decided whether it is true. If you leave it out entirely, App Store Connect asks you the questionnaire for every build.
- **What to answer.** Whether an app that encrypts its own users' data with standard algorithms counts as exempt depends on US export rules and on where you and your users are. This document cannot decide that for you. Read Apple's page "Complying with Encryption Export Regulations", and ask an adviser if unsure.
- **Set it deliberately.** Once decided, set `expo.ios.config.usesNonExemptEncryption` (or `ios.infoPlist.ITSAppUsesNonExemptEncryption`) in `app.json` to the answer, and keep a note of what you decided and why.
- **Google.** Google Play has no export-compliance form, but your Data safety form should say the app encrypts data on the device (see 4.2).

---

## 4. Store listing and policy requirements

### 4.1 Both stores

| Item | Requirement | Status |
|---|---|---|
| Privacy policy | A public web address. The repository's `PRIVACY.md` already covers the mobile apps. Use `https://github.com/fuvito/termbox/blob/main/PRIVACY.md` or a page on `fuatyazar.com/termbox`. It must stay reachable | OK, once pushed to the public repo |
| Support contact | A support URL (Apple) and a public contact email (Google). Homepage `https://fuatyazar.com/termbox` and the GitHub issues page already exist; an email address is **You** | **You** |
| App name | TermBox. Check it is free on both stores; Apple allows 30 characters, Google 30 | You |
| Short text | Apple subtitle (30 characters), Google short description (80 characters) | Draft in `MOBILE-RELEASE.md` |
| Full description | Draft in `MOBILE-RELEASE.md` | OK |
| Category | Reference (Apple); Books & Reference or Education (Google) | You |
| Age and content rating | Apple age-rating questionnaire; Google IARC content-rating questionnaire. Answer for the app as shipped; user-loaded glossaries are the person's own content | You |
| Content you ship | The five bundled glossaries are technical terms. Review them for anything that could be a problem under either store's content policy | Check |
| Language | Default listing language English. The app has 12 languages; listing translations are optional | Optional |
| Reviewer notes | Explain: no login, five bundled glossaries load automatically, PIN protection is optional, a sample CSV and a web address can be used to test "add from address" | Write |

### 4.2 Apple

| Item | Requirement |
|---|---|
| App Privacy ("nutrition label") | Answer **Data Not Collected**. The app does contact a web address the person chooses, but TermBox itself receives nothing |
| Screenshots | At least one screenshot for **iPhone with Dynamic Island** (medium display) and, because the app supports iPad, at least one for **iPad 13-inch**. Up to 10 per size. PNG or JPEG, **no alpha channel**. If the interface is the same across sizes you only need the largest size; App Store Connect scales it down. Exact pixel sizes are on Apple's "Screenshot specifications" page **(re-check)** |
| App icon | 1024 × 1024, no alpha, no rounded corners. `apps/mobile/assets/icon.png` is 1024 × 1024 RGB with no alpha (checked 2026-12-06). **OK** |
| Keywords | Up to 100 characters, comma separated |
| Version "What's new" | Short text for each release |
| Review | Human review, usually 1–3 days for a first submission; a rejection needs a new build or a reply |
| Guidelines most relevant | 2.1 (completeness, working links), 4.2 (minimum functionality), 5.1.1 (privacy policy and data), 5.1.2 (data use). The app has no accounts, ads or purchases |
| TestFlight | Builds appear in TestFlight after upload and processing (usually 10–15 minutes). Internal testing needs no review; external testers need a short beta review |

### 4.3 Google Play

| Item | Requirement |
|---|---|
| App icon | 512 × 512 PNG, 32-bit with alpha, up to 1024 KB |
| Feature graphic | 1024 × 500 PNG or JPEG (needed for the listing) |
| Screenshots | At least two phone screenshots. Tablet screenshots (7 and 10 inch) are recommended and improve visibility **(re-check the exact minimums in the Play Console help)** |
| Short and full description | Draft in `MOBILE-RELEASE.md` |
| Data safety form | Declare **no data collected or shared**. Mention that data is encrypted at rest on the device. Describe network use only if the form asks (downloads from a web address chosen by the person) |
| App content declarations | Complete every item in Play Console's "App content": privacy policy, ads (**No**), app access (**all functionality available without login**), content rating, target audience (choose adults/general audience, not children), news app, government app, financial features, health apps, and any others it lists |
| Closed test | For personal accounts created after 13 November 2023: 12 testers for 14 continuous days (see section 2) |
| Production access | Apply from the Play Console dashboard after the closed test; Google asks about testing and readiness. Review for a new app can take several days |
| Policies | Developer Program Policies, including the User Data policy. The app requests no permissions |

---

## 5. Gaps found in this project

Concrete items to change or decide before the first submission. None has been changed in the repository.

| # | Item | Why | Where |
|---|---|---|---|
| G1 | ~~Decide the encryption declaration and set it explicitly~~ Done 2026-12-06 as `true`; changed to `false` (exempt) 2026-12-07 after ITMS-90592, see `MOBILE-STORE-STEPS.md` | `ITSAppUsesNonExemptEncryption` is not set, so the answer is either an unexamined default or a prompt on every upload | `apps/mobile/app.json` (section 3.3) |
| G2 | Decide iPad: support it (iPad screenshots, a layout that works, multitasking) or turn `supportsTablet` off. **Recommended for the first release: turn it off** | iPad support makes iPad screenshots mandatory. A tablet layout is listed as not done in the evaluation | `apps/mobile/app.json`; `docs/EVALUATION-2026-12-06.md` |
| G3 | Choose the first public version number (for example `1.0.0`) | `app.json` says `0.1.0`; the store shows this | `apps/mobile/app.json` |
| G4 | Add submit settings to `eas.json` | `submit.production` is empty; it needs the Apple app ID and the path to the Google service account key for non-interactive submits | `apps/mobile/eas.json` |
| G5 | Check the splash screen, `termbox://` links and PIN speed on a real iPhone (through TestFlight); edge-to-edge layout and Android keyboard come with Android (the Android phone and tablet were tried in Expo Go) | Listed in `MOBILE-RELEASE.md` as never run on hardware | Device testing |
| G6 | Native-speaker review of Kinyarwanda and Swahili strings | Listed in `MOBILE-RELEASE.md` | `packages/core/src/locales/rw.ts`, `sw.ts` |
| G7 | Public support email | Google requires a public contact email | Play Console |
| G8 | Confirm `PRIVACY.md` is public and current for mobile | Both stores check the link | Repository |
| G9 | Release plan for the extension fix mentioned in `MOBILE-RELEASE.md` | The duplicate-ID fix should ship first or together. It is in extension 1.1.0 (built, not yet uploaded) | `CHANGELOG.md` |
| G10 | ~~Splash screen~~ Added 2026-12-06 (icon on white, dark grey in dark mode). Still to check on a device | `apps/mobile/app.json` |

**For the iPhone release only G1, G2, G3, G4, G5 (iPhone part), G6, G8, G9 and G10 matter. G7 (Google contact email) can wait for Android.**

---

## 6. Sources (checked 2026-12-06)

- Apple: SDK minimum requirements — developer.apple.com/support/upcoming-requirements/requirement-20260428a
- Apple: Screenshot specifications — developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Apple: `ITSAppUsesNonExemptEncryption` — developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption
- Google: Target API level requirements — support.google.com/googleplay/android-developer/answer/11926878
- Google: Testing requirements for new personal accounts — support.google.com/googleplay/android-developer/answer/14151465
- Google: Preview assets — support.google.com/googleplay/android-developer/answer/9866151
- Expo: SDK 58 versions and OS support — docs.expo.dev/versions/v58.0.0
- Expo: Submit to app stores, iOS and Android guides — docs.expo.dev/deploy/submit-to-app-stores/
- Expo: `app.json` reference (`ios.config.usesNonExemptEncryption`) — docs.expo.dev/versions/latest/config/app/
