# App store review log

A record of every review outcome (rejections and requests for information) from the app stores, with the reply and the lesson. Add a new section at the top for each event, newest first, so the next submission can reuse what we learned.

Status values: **Open** (needs a reply or a new build), **Replied** (answer sent, waiting), **Resolved** (approved), **Closed** (no longer applies).

---

## 2026-12-09 — Safari (Mac App Store), TermBox for Safari 1.1.0 — Guideline 2.1, Information Needed

- **Store:** Mac App Store (App Store Connect app record `TermBox for Safari`, bundle ID `com.fuatyazar.termbox`, SKU `termbox-safari`)
- **Submitted:** 2026-12-09. **Rejected the same day** as "New App Submission"
- **Status:** Open
- **Type:** Not a code defect. Apple asked for more information about the app before it can complete the review

### What Apple asked for

Reply in App Store Connect with all of the following, **and** add the same information to the **Notes** field of **App Review Information** (so future submissions carry it):

1. A **screen recording on a physical device**, running the latest operating system, that starts with launching the app and shows the typical user flow. It must also show, if present: account registration, login and account deletion; user-generated content with reporting and blocking; paid content or features
2. A description of the app's **purpose and target audience**, the problem it solves and the value it provides
3. **Instructions to set up and reach the main features**, including any login credentials or sample files
4. A list of the **external services, tools or platforms** the app uses for its core functionality (data providers, authentication, payments, AI services)
5. **Regional differences** in features or content, or confirmation that it works the same in all regions
6. **Documentation or credentials** if the app is in a regulated industry or includes protected third-party material
7. What the user can buy with **In-App Purchase**, if implemented

Apple's reminders for next time:
- Test the submitted build on supported physical devices before submitting
- 2.1: if there are account features, provide demo credentials
- 2.3.3: screenshots must show the actual app in use, not only title art, a login page or a splash screen
- 3.1.1: In-App Purchase products are submitted together with the app
- 3.2: apps for specific businesses or employees use another distribution option

### Facts for the reply (all true for TermBox; check against the build before sending)

| Apple's question | Answer to give |
|---|---|
| 1. Recording | Needed. Record on a real Mac running the latest macOS: launch the container app, open **Safari > Settings > Extensions**, enable TermBox, click the toolbar button, search, browse, add a sample CSV, set a PIN. No account, login, user-generated content shared with others, or paid features exist, so say so in the reply |
| 2. Purpose and audience | Fast offline glossary and acronym lookup in the Safari toolbar. For students, professionals and teams who meet jargon (medical, legal, engineering, AI/ML, finance, company terms). Value: the meaning is one click away without leaving the page, and users can load their own CSV or JSON glossaries |
| 3. Setup | Install the app, open Safari > Settings > Extensions, tick TermBox, click the TermBox toolbar button. Five glossaries are built in. To test importing, add a CSV: `https://raw.githubusercontent.com/fuvito/termbox/main/samples/cybersecurity.csv` (download it, then **Add from file**). No login |
| 4. External services | None. No backend, no analytics, no authentication, no payments, no AI services. The extension makes no network requests; data stays on the device in extension storage. (Source code: github.com/fuvito/termbox) |
| 5. Regional differences | None. Same features and content in every region. The interface has 12 languages the user chooses |
| 6. Regulated / third-party material | None. The five built-in glossaries are written for TermBox. Glossaries users add are their own |
| 7. In-App Purchase | None. Free, no purchases |

### Plan to resolve

- [ ] Record the screen video on a real Mac (macOS latest): app launch, enabling the extension in Safari, search, browse A-Z, add a CSV, PIN set and unlock. Keep it under a few minutes
- [ ] Reply in App Store Connect (Resolution Center) with answers 1-7 above and attach or link the video
- [ ] Paste the same answers (2-7 in short form, plus the setup steps) into **App Review Information > Notes**
- [ ] Check the screenshots show the real extension popup in use (guideline 2.3.3) and retake if any shows only the container app window
- [ ] Resubmit (if Apple asks for it) and note the date here
- [ ] When approved: set status to Resolved, add the Mac App Store link to the user guide, README and landing page, and update the tasklist

### Lessons for the next Safari submission

- Add the Notes text (items 2-7) and a short screen recording **before** the first submission
- Include in the Notes how to enable the extension in Safari (Apple's reviewers need that step to see anything)
- A Safari extension ships inside a container app, so the container app window alone shows very little; the recording must show the extension working in Safari
