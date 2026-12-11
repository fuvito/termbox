# TermBox — User Guide

TermBox turns any CSV or JSON file into a fast, searchable glossary that works offline. It comes as a browser extension for computers, and an iPhone app is on the way.

Most of this guide applies everywhere. Where the extension and the iPhone app differ, you will see **On a computer** and **On iPhone**.

---

## Table of Contents

1. [Get TermBox](#1-get-termbox)
2. [Searching for a term](#2-searching-for-a-term)
3. [Browsing all terms A–Z](#3-browsing-all-terms-az)
4. [Adding a glossary from a file](#4-adding-a-glossary-from-a-file)
5. [Adding a glossary from a web address](#5-adding-a-glossary-from-a-web-address)
6. [Creating a glossary and adding terms](#6-creating-a-glossary-and-adding-terms)
7. [Managing glossaries](#7-managing-glossaries)
8. [PIN protection](#8-pin-protection)
9. [Exporting and backing up](#9-exporting-and-backing-up)
10. [CSV file format](#10-csv-file-format)
11. [JSON source pack format](#11-json-source-pack-format)
12. [Sample glossaries](#12-sample-glossaries)
13. [Language settings](#13-language-settings)
14. [Display settings and buttons](#14-display-settings-and-buttons)
15. [Tips](#15-tips)
16. [Embedding a glossary search on your website](#16-embedding-a-glossary-search-on-your-website)
17. [Using the search in your own code](#17-using-the-search-in-your-own-code)

---

## 1. Get TermBox

| Where | Status | How to get it |
|---|---|---|
| Chrome | Available | Search for **TermBox** in the [Chrome Web Store](https://chromewebstore.google.com/detail/termbox/bndfkegghmcioegllklbmcnbiaogiknb) and choose **Add to Chrome** |
| Microsoft Edge | Available | Install from the same Chrome Web Store link; Edge may first ask you to allow extensions from other stores |
| Firefox | Available | Open the [TermBox page on Firefox Add-ons](https://addons.mozilla.org/firefox/addon/termbox/) and choose **Add to Firefox** |
| Safari (Mac) | Coming soon | |
| Web | Available | Open <https://fuatyazar.com/termbox/web> in any current browser. Nothing to install; you can add it to your home screen or desktop from the page's **Install** button in Settings |
| iPhone | Coming soon | |
| Android | Later | |

Stores update at different times. If your buttons look different from this guide, you may have an older version.

### Opening TermBox

**On a computer:** click the **TermBox icon** in the browser toolbar. If you don't see it, open the **Extensions** button (a puzzle piece) in the toolbar and pin TermBox. In Safari, the extension is turned on under **Safari → Settings → Extensions**.

**Keyboard shortcut (browser extension):** press **Ctrl+Shift+K** (**Command+Shift+K** on a Mac) to open TermBox without the mouse. If another extension already uses the keys, change them in your browser's extension shortcut settings (`chrome://extensions/shortcuts` in Chrome and Edge); **About** shows the key now in use.

**On iPhone:** tap the TermBox app.

**On the web:** open the TermBox page. Your glossaries stay in that browser on that device, so use the same browser each time (see [On the web: keeping your glossaries safe](#on-the-web-keeping-your-glossaries-safe)).

Five glossaries are already loaded: **AI / ML** (selected at first), **Biotest Diagnostics**, **Cybersecurity**, **Software Engineering & DevOps** and **Finance & Business Intelligence**. You can search straight away.

---

## 2. Searching for a term

1. Type in the search box. Results appear as you type
2. Choose **Term** (matches the name and its aliases) or **Definition** (searches inside the definition text)
3. Use **Show more** at the bottom of the list for more results (10 at a time)

**Matching:** capital letters, accents, spaces and a few special letters do not matter (`cafe` finds `Café`, `istanbul` finds `İstanbul`, `strasse` finds `Straße`). A single letter finds only a term or alias that is exactly that letter, such as `R` or `C`. Definition mode needs at least 2 characters.

**Ranking** (best first): exact match, term starts with your search, alias starts with it, term contains it, alias contains it.

**Highlighting:** the matching part of a result is marked. If a term was found through an alias, a line under the definition says which.

**Opening a result** shows more detail with **Copy**, **Edit** and **Delete** (Delete asks first).

- **On a computer:** clicking a result also copies its definition (you can turn this off in Settings, or in the ⋯ menu of the extension). Right-click a result for Edit and Delete.
- **On iPhone:** tap **Copy** to copy the definition.

---

## 3. Browsing all terms A–Z

Open the **list** button in the header for an alphabetical list of every term in the selected glossary.

- Terms are grouped by first letter
- **On the web** a bar stays at the top while you scroll: the glossary, the number of terms, an **Add terms** menu and the letters A–Z in one row. The letter you are reading is marked; choose a letter to jump to it, or the glossary name to switch glossary. After a long scroll, **Back to top** takes you to the start. On a wide screen this bar runs across the whole width, with the list below it on the left and the term you opened on the right, starting under the bar and staying in view as you scroll
- **In the extension and on the iPhone** a row of letters sits above the list: choose a letter to jump to it. On the iPhone the list is then drawn from that letter on, and a button at the top (for example **‹ A–K**) brings the earlier letters back; the glossary name at the top opens the glossary list
- Choose a term to **copy its definition** and see its aliases and source reference
- Choose it again to close it
- Go **back** to return to search
- In a very large glossary (1,500 terms or more) the web version draws only the terms near the screen, so the page stays fast; the browser's own *Find in page* then finds only those terms. Use TermBox's search box to find any term

> **Tip:** Browse helps when you can't remember what a term is called.

---

## 4. Adding a glossary from a file

TermBox reads `.csv` files and `.json` source packs ([formats below](#10-csv-file-format)).

1. Open **Glossaries** with the **book** button, or the glossary name near the search box
2. Choose **+ Add from file**
3. Pick the file

The glossary is saved on your device and works offline. If a glossary with the same name exists, a number is added (for example "Medical Terms - 2").

- **On a computer:** in Firefox, a small separate window opens to pick the file.
- **On iPhone:** you can pick files from the Files app, including iCloud Drive.
- **On the web:** choose **Add from file** or drop a file onto the page.

---

## 5. Adding a glossary from a web address

This works in the iPhone app and on the web. In the browser extensions, download the file and use **+ Add from file**. On the web, some sites do not allow other pages to read their files; if the download fails, save the file and add it from file instead.

1. Open **Glossaries → + Add from URL**, or tap a `termbox://import?url=…` link
2. Check the address the app shows, then confirm. Only `https` addresses, up to 5 MB

For a glossary added this way, open its **⋯** button and choose **Check for updates**. The app shows how many terms are new, changed or removed and updates only after you confirm. Terms you edited or added yourself in that glossary are replaced.

If you publish glossaries for others, see [Share links](docs/SHARE-LINKS.md).

---

## 6. Creating a glossary and adding terms

1. Open **Glossaries → + New glossary**
2. Type a name and choose **Create**

To add a term:

- **On a computer:** open the glossary's **Actions** menu (**⋯**), then **Add term**. The form stays open so you can add several; choose **Close** or press **Escape** when finished.
- **On iPhone:** use the glossary's **⋯** button, then **+ Add term**.

**Term** and **Definition** are required. **Full form** is optional (for example "Application Programming Interface" for "API"). Choose **More fields** for **other names** (separate them with `;`, and a search for any of them finds the term), a **domain** and a **source reference**.

**Many terms at once (web):** on the Search or Browse screen, with one glossary chosen, open the **Add terms** menu beside the glossary picker and choose **Add many** (the same menu has **Add term**). Each row of the table is one term (term, full form, definition, other names). You can paste rows copied from a spreadsheet, or type: **Enter** moves to the next row, and **Tab** from the last cell adds a row. A row needs both a term and a definition; rows that are empty are ignored. Terms that repeat an earlier row or are already in the glossary are pointed out but still added. **Add terms** saves them all at once.

---

## 7. Managing glossaries

- **Select:** open **Glossaries** and choose a glossary
- **Search everything:** with more than one glossary, choose **All glossaries**. Each result then shows which glossary it came from
- **Delete a glossary:** on the web, open the **⋯ Actions** menu on its row and choose **Delete glossary**; on a computer, use **✕** on its row; on iPhone, its **⋯** button, then **Delete glossary**. You are asked to confirm

---

## 8. PIN protection

A glossary can be protected with a PIN. While locked, its terms are encrypted (AES-256-GCM) and cannot be read, searched or exported.

### Setting a PIN

1. In **Glossaries**, use the **lock** button on the row (computer), or **⋯ → Add PIN protection** (web and iPhone)
2. Enter a PIN of at least 4 characters, twice
3. A **recovery key** is shown **once**. Save it somewhere safe
4. Confirm that you saved it and finish

### Unlocking and locking

Select the locked glossary and enter the PIN.

- **On a computer and on the web:** it stays unlocked until you close the browser tab (web) or the browser (extension), choose **Lock now**, or stop using TermBox for the time chosen in **Settings** (web) or the **⋯** menu (extension): 1, 5, 15 or 30 minutes, or never; 15 by default.
- **On iPhone:** unlocking can take several seconds. It locks again when the app is closed, or after it has been in the background for the time chosen in **Settings** (immediately, 1, 5 or 15 minutes, or never; 5 by default). It also locks after 1, 5, 15 or 30 minutes without a touch while the app is open (15 by default, or never). **Lock now** is also available.

**Remove PIN protection** decrypts the glossary permanently.

### Forgotten PIN

Choose **Forgot PIN?**, enter your recovery key and set a new PIN.

> **Warning:** If you lose both the PIN and the recovery key, nobody can recover the data, including the author.

---

## 9. Exporting and backing up

**Export one glossary** as CSV or JSON (unlock it first):

- **On a computer and on the web:** on the web use **⋯ Actions → Download CSV** or **Download JSON** on its row; on a computer use the **download** button on its row. A file is downloaded.
- **On iPhone:** use its **⋯** button, then **CSV** or **JSON**, and choose where to send it from the share sheet.

**Back up everything (iPhone and web):** **Settings → Back up library** saves one file. **Restore from backup** adds glossaries that are not already there and never overwrites. Glossaries without a PIN are readable text in the backup, so keep it somewhere safe; protected ones stay encrypted.

Your data is not synced between devices. To move a glossary, export it on one and add it on the other.

### On the web: keeping your glossaries safe

On the web your glossaries live only in your browser, on your device. TermBox helps you keep them:

- **Backups.** After several changes without a recent backup, TermBox shows a reminder with **Back up now**. The date of your last backup is shown in Settings (web) or on the Glossaries screen (browser extension). The reminder has **Remind me later**, which keeps it quiet for 14 days.
- **Storage.** Settings shows whether the browser promised to keep your data and how much space it uses. If it did not, use **Ask the browser to keep it**.
- **Safari** may delete the data of sites you have not opened for about a week. Add TermBox to your Home Screen (**Share → Add to Home Screen**) or keep a recent backup.
- **Clearing site data** in the browser removes your glossaries. Restore from a backup to get them back.

---

## 10. CSV file format

TermBox reads CSV files with the following columns:

| Column | Required | Description |
|---|---|---|
| `term` | Yes | The word or acronym |
| `full_form` | No | Expanded form (e.g. "Polymerase Chain Reaction") |
| `definition` | Yes | The definition or explanation |
| `domain` | No | Subject area tag (e.g. "Molecular Biology") |
| `source_reference` | No | Citation or reference |
| `aliases` | No | Semicolon-separated alternative names (e.g. `qPCR;rt-PCR`) |

**Notes:**
- Column header names are case-insensitive and order-independent
- Quoted fields with commas inside are supported (RFC 4180)
- Encoding must be UTF-8
- Rows where `term` or `definition` is empty are skipped

**Minimal example:**
```csv
term,definition
API,A set of rules that allows software applications to communicate
PCR,A technique used to amplify segments of DNA
```

**Full example:**
```csv
term,full_form,definition,domain,source_reference,aliases
PCR,Polymerase Chain Reaction,A technique used to amplify DNA,Molecular Biology,,qPCR;rt-PCR
API,Application Programming Interface,A set of rules for software communication,Software,,
```

**Other separators:** a file that uses **semicolons** (how Excel saves CSV in many countries) or **tabs** instead of commas is read too; TermBox looks at the header line to see which. In a semicolon file, put a cell that holds several aliases in quotes, for example `"qPCR;rt-PCR"`. Files that TermBox makes are always comma separated.

### Author credits

You can embed author credit information at the top of a CSV file using `#`-prefixed comment lines before the header row:

```csv
# author: Jane Doe
# url: https://example.com/glossary
term,definition
API,Application Programming Interface
```

Supported keys (case-insensitive):

| Key | Description |
|---|---|
| `author` | Name of the glossary author or maintainer |
| `url` | Link to the original source or author page |

When a CSV with these credits is loaded, the author information is stored with the source and displayed in **⋯ → About → Credits**.

---

## 11. JSON source pack format

TermBox accepts glossary source packs as `.json` files with the following structure:

```json
{
  "_name": "My Glossary",
  "_author": "Jane Doe",
  "_url": "https://example.com/glossary",
  "terms": [
    {
      "term": "PCR",
      "full_form": "Polymerase Chain Reaction",
      "definition": "A technique used to amplify DNA.",
      "domain": "Molecular Biology",
      "source_reference": "NCBI",
      "aliases": ["qPCR", "rt-PCR"]
    }
  ]
}
```

| Field | Required | Description |
|---|---|---|
| `_name` | No | Source name (used as the glossary display name) |
| `_author` | No | Author credit (shown in About → Credits) |
| `_url` | No | Link to original source or author page |
| `terms` | Yes | Array of term objects |
| `terms[].term` | Yes | The word or acronym |
| `terms[].definition` | Yes | The definition |
| `terms[].full_form` | No | Expanded form of the term |
| `terms[].domain` | No | Subject area tag |
| `terms[].source_reference` | No | Citation or reference |
| `terms[].aliases` | No | Array or semicolon-separated string of alternative names |

---

## 12. Sample glossaries

| File | Description |
|---|---|
| [biotest-diagnostics.csv](https://github.com/fuvito/termbox/blob/main/samples/biotest-diagnostics.csv) | IVD / medical device acronyms with expanded forms |
| [artificial-intelligence-and-machine-learning.csv](https://github.com/fuvito/termbox/blob/main/samples/artificial-intelligence-and-machine-learning.csv) | AI / ML terms |
| [cybersecurity.csv](https://github.com/fuvito/termbox/blob/main/samples/cybersecurity.csv) | Cybersecurity acronyms |
| [software-engineering-cloud-devops.csv](https://github.com/fuvito/termbox/blob/main/samples/software-engineering-cloud-devops.csv) | Software engineering, cloud and DevOps |
| [finance-business-intelligence.csv](https://github.com/fuvito/termbox/blob/main/samples/finance-business-intelligence.csv) | Finance and business intelligence |

These five come with TermBox. You only need the files if you deleted one. More are at [fuatyazar.com/termbox/glossaries](https://fuatyazar.com/termbox/glossaries).

---

## 13. Language settings

TermBox has 12 built-in languages. Open the language list:

- **On a computer:** **⋯ → Language**
- **On iPhone:** **Settings**, under Language

### Custom language packs

Choose **Install from file…**, pick a `.json` pack, and give it a code of 1–3 characters (for example `pl`).

```json
{
  "_name": "PL",
  "_author": "Pack Author Name",
  "search.placeholder": "Szukaj terminów…",
  "about.title": "O programie"
}
```

`_name` pre-fills the code and `_author` is shown in About → Credits. Missing keys fall back to English. Remove a pack with **✕** next to it.

---

## 14. Display settings and buttons

**On a computer**, the header has:

| Button | Action |
|---|---|
| **List** | Browse A–Z |
| **Book** | Glossaries |
| **⋯** | Text size (A− / A+), dark / light mode, Language, About |

You can resize the window by dragging its edges.

**On iPhone**, **About** and **Settings** are at the top left, **Browse A–Z** and **Glossaries** at the top right. Theme, text size, language, auto-lock and backup are in **Settings**.

**Copy when opening a result** (on by default): opening a result copies its definition. Turn it off in **Settings** (web and iPhone) or the **⋯** menu (extension) if you only want to copy with the **Copy** button.

Both follow your system's dark mode until you choose otherwise.

---

## 15. Tips

- **Offline:** once a glossary is added, searching needs no internet connection
- **On the web:** **Help → Send a suggestion** opens your email app with a message to termbox365@gmail.com, or copies the address if you use webmail. Nothing is sent by TermBox itself
- **On a computer:** your last search is restored when you reopen TermBox (✕ clears it), and **Escape** cancels a form

---

## 16. Embedding a glossary search on your website

You can put a TermBox search for one of your glossaries on any web page. Visitors can search it and copy a definition; they cannot change anything.

**With the `<termbox-glossary>` tag** (easiest). Add the script once and then use the tag wherever you want the search:

```html
<script src="https://www.fuatyazar.com/termbox/web/termbox-glossary.js" defer></script>

<termbox-glossary src="https://example.com/my-glossary.csv"></termbox-glossary>
```

**The script from a CDN or npm.** The same file is published as [`@termbox/glossary`](https://www.npmjs.com/package/@termbox/glossary), so you can load it from a CDN with a version you choose, or import it in your own build with `import '@termbox/glossary'`:

```html
<script src="https://cdn.jsdelivr.net/npm/@termbox/glossary@1/termbox-glossary.js" defer></script>
```

Only the small script comes from the CDN. The search itself is always shown from `www.fuatyazar.com`, so fixes reach your site without you changing anything. The difference is who your visitors' browsers contact: with the CDN, the CDN as well as `fuatyazar.com`; with the first snippet above, only `fuatyazar.com`. To pin the file, use an exact version and the `integrity` value shown on the CDN. If you host TermBox yourself, add `data-embed="https://your-site.example/termbox/web/embed.html"` to the script tag.

**Or with an iframe**, which works anywhere a tag cannot be used:

```html
<iframe
  src="https://fuatyazar.com/termbox/web/embed.html?src=https%3A%2F%2Fexample.com%2Fmy-glossary.csv"
  title="Glossary search"
  allow="clipboard-write"
  width="100%" height="520" loading="lazy" style="border:0"></iframe>
```

`allow="clipboard-write"` lets the **Copy** button work for your visitors. The tag adds it for you.

Change `src` to the address of your glossary. It must be a CSV or [JSON source pack](#11-json-source-pack-format) on `https`, written in the [web address form](https://developer.mozilla.org/docs/Glossary/Percent-encoding) (replace `:` with `%3A` and `/` with `%2F`, or let your tool do it). Options, all optional:

| Option | Values | Default |
|---|---|---|
| `theme` | `light`, `dark`, `auto` (follows the visitor's setting) | `auto` |
| `lang` | a built-in language code such as `en`, `de`, `fr`, `es`, `pt`, `tr`, `ja`, `ko`, `zh`, `vi`, `sw`, `rw` | `en` |
| `view` | `search` or `browse` (the A–Z list), what visitors see first. They can switch either way | `search` |

With the tag, the options are attributes: `<termbox-glossary src="…" theme="dark" lang="de" view="browse" height="400px" label="Our glossary"></termbox-glossary>`. `height` (default `520px`) and `label` (the name screen readers announce for the frame) are only for the tag; with an iframe, set them on the iframe. In an iframe the options go in the address: `embed.html?src=…&theme=dark&lang=de`.

**Your glossary file must allow other websites to read it** (CORS: the file's server must send `Access-Control-Allow-Origin: *`). Files on GitHub's `raw.githubusercontent.com` do. If the file cannot be read, the embed says so. Files are limited to 5 MB.

**What visitors' browsers do:** they load the search page from fuatyazar.com and download your glossary file from where you host it. Nothing else is sent anywhere. The embed sets no cookies, keeps no data on the visitor's device, and cannot see the visitor's own TermBox glossaries. A small "Powered by TermBox" link is shown.

---

## 17. Using the search in your own code

If you build websites or apps, the search and import code behind TermBox is on npm as **@termbox/search**. It is a small library with no dependencies, for the browser and Node. It does not include the app, encryption, backups or storage.

```sh
npm install @termbox/search
```

```js
import { importGlossary, rankTerms } from '@termbox/search'

const csv = 'term,definition\nAPI,A set of rules that lets software talk to other software\n'
const { terms } = importGlossary(csv, 'my-glossary.csv', { id: 'my', existing: [], fallbackName: 'Glossary' })

const { results, hasMore } = rankTerms(terms, 'ap')           // by term and aliases
const inside = rankTerms(terms, 'rules', 'definition')         // inside definitions
```

Matching is the same as in TermBox: capitals, accents and extra spaces do not matter, exact matches come first, then terms that start with the search, then aliases. The package also reads and writes CSV and TermBox JSON packs, and finds where a search matched so you can highlight it. The full list is in the package's README. For a ready-made search box without writing code, use the embed in section 16.

---

## Disclaimer

TermBox is not a password manager or security tool. Do not use it to store passwords, credentials, API keys or authentication tokens. PIN protection is meant to protect terminology from casual access. See [Terms & Conditions](TERMS.md) and the [Privacy Policy](PRIVACY.md).
