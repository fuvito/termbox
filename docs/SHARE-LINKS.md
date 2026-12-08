# TermBox share links — for glossary creators and affiliates

Give people your glossary in one tap. A TermBox share link opens the mobile app, shows where the glossary comes from, and adds it once they confirm.

> **Availability: not public yet.** The TermBox mobile app is still in development. `termbox://` links will work only in installed builds of the app, so do not publish them to an audience before the app is in the App Store and Google Play. See [Before advertising](#before-advertising-maintainers).

---

## The link

```
termbox://import?url=<your file address, URL-encoded>
```

For a file at `https://example.com/lab-terms.csv`:

```
termbox://import?url=https%3A%2F%2Fexample.com%2Flab-terms.csv
```

**Always encode the address.** Without encoding, anything after the first `&` in your address is lost.

### Make your link

In any browser, open the developer console and run:

```js
'termbox://import?url=' + encodeURIComponent('https://example.com/lab-terms.csv')
```

Or paste your address into any "URL encoder" tool and put the result after `termbox://import?url=`.

---

## What your readers see

1. They tap your link and TermBox opens.
2. TermBox shows the website name and the full file address.
3. They tap **Download and add**, or **Cancel**. Nothing is downloaded before this.
4. The glossary is added next to their existing ones and selected.

Without a link, they can do the same from **Sources → + Add from URL** by pasting your file address.

A link only adds a glossary. It cannot replace, change or delete anything the reader already has. Opening the same link again does not add a second copy: TermBox says the reader already has that glossary and offers to open it or check for updates. This also covers the bundled glossaries at their addresses in this repository. Updates to your file reach people who added it when they open the glossary in **Sources** and tap **Check for updates**. The app shows how many terms are new, changed or removed, and replaces the glossary only after they confirm. Any terms they edited or added themselves in that glossary are replaced. Nothing updates automatically.

---

## Your file

| Requirement | Detail |
|---|---|
| Address | `https://` only, with no username or password in it |
| Access | Public: downloadable without signing in |
| Size | 5 MB at most |
| Time | Must download within 20 seconds |
| Format | CSV, or a JSON source pack |
| Content | At least one entry with both a term and a definition |

The address must return **the file itself**, not a web page showing it.

| Hosting | What to use |
|---|---|
| Your own website | The direct address of the `.csv` or `.json` file |
| GitHub | Either the file page or the **Raw** address; TermBox converts file pages |
| Google Drive, Dropbox and similar | Their normal "share" links usually open a web page and will not work. Use a direct-download address, and test it |

**Quick test:** open your address in a private browser window. You should see plain text or get a file download, with no sign-in screen or page design around it.

### CSV example

```csv
# author: Jane Doe
# url: https://example.com
term,full_form,definition,domain,source_reference,aliases
PCR,Polymerase Chain Reaction,A technique used to amplify DNA,Molecular Biology,,qPCR;rt-PCR
```

Only `term` and `definition` are required. Save the file as UTF-8. See the [CSV format](../README.md#csv-format) and the [JSON source pack format](../README.md#json-source-pack-format).

### Get credit

Add your name and website at the top of a CSV (`# author:` and `# url:`), or as `_author` and `_url` in a JSON pack. They appear under **Credits** on the app's About screen.

### Naming

A CSV glossary is named after its file: `lab-terms.csv` becomes **Lab Terms**. A JSON pack uses its `_name`.

---

## Put it on your website

`termbox://` links do nothing for people without the app, and many email, chat and social apps do not make them tappable. Link to a page of yours that offers both the button and the file:

```html
<a href="termbox://import?url=https%3A%2F%2Fexample.com%2Flab-terms.csv">
  Add to TermBox
</a>
<p>
  No TermBox on this device?
  <a href="https://example.com/lab-terms.csv" download>Download the CSV file</a>
  and load it into the TermBox browser extension, or get the app first.
</p>
```

For print or slides, make a QR code of the **page** address.

The browser extension does not open `termbox://` links. Desktop users should download the file and use **Add from file**.

---

## For affiliates

- TermBox has **no affiliate program features**: no referral codes, install attribution or click tracking. Extra parameters on the `termbox://` link are ignored.
- TermBox reports nothing back to you or to us. When someone confirms a download, the server hosting the file receives an ordinary web request, as with any download.
- If you collect or analyze those requests, you are responsible for telling your audience and following the privacy laws that apply to you.
- Do not present your glossary or page as official TermBox material. The TermBox name and icon are reserved; see the trademark notice in the [README](../README.md#license).

## Your responsibilities

Share only content you have the right to distribute. Do not put passwords, keys, personal data or other confidential information in a shared glossary.

---

## Ready-to-use text

For use **after the app is released**. Replace the parts in brackets.

**Short:**
> Add my [topic] glossary to TermBox in one tap: [your page]

**Longer:**
> I put [number] [topic] terms and acronyms into a glossary for TermBox. Open [your page], tap **Add to TermBox**, check the address, and confirm. After it downloads you can search it offline.

---

## Troubleshooting

| Message | Likely cause |
|---|---|
| Enter a valid https:// address | The address is not `https://`, or the link was not encoded |
| Could not download the file | Wrong address, file not public, server offline, or too slow |
| The file is larger than 5 MB | Split the glossary into smaller files |
| This link is not a CSV or JSON glossary | The address returns a web page, or no row has both `term` and `definition` |
| Tapping the link does nothing | The app is not installed, or the app showing the link does not allow `termbox://` |

---

## Testing during development

Expo Go does not handle `termbox://`. Start the dev server (`npm run mobile`), take the `exp://` address it prints, and open on the test device:

```
exp://<computer-ip>:8081/--/import?url=https%3A%2F%2Fraw.githubusercontent.com%2Ffuvito%2Ftermbox%2Fmain%2Fsamples%2Fcybersecurity.csv
```

The rules live in `packages/core/src/link.ts`, downloading in `apps/mobile/src/download.ts`, and link handling in `apps/mobile/src/app/+native-intent.ts`.

---

## Before advertising (maintainers)

- [ ] Release the app in the App Store and Google Play
- [ ] Test `termbox://` links on installed builds on a real iPhone and Android device, both with the app closed and already running
- [ ] Update the privacy policy: the mobile app makes a network request when a person adds a glossary from a URL
- [ ] Add store links to this guide and to the sample HTML
- [ ] Consider `https://fuatyazar.com/termbox/import?url=…` universal links (iOS) and app links (Android), so one link works with or without the app. This needs verification files on the website, app configuration, handling of that address in the app, and a paid Apple Developer account
