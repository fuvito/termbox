import { useT } from '../i18n'
import { Button, Card } from '../ui'
import { SuggestionCard } from './SuggestionCard'

// The help text is in English for now; the rest of the screens use the shared translations.
const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: 'search',
    title: 'Searching',
    body: (
      <>
        <p>Type in the search box and the results appear as you type. Choose <strong>Term</strong> to match the name and its aliases, or <strong>Definition</strong> to search inside the definitions. Use <strong>Show more</strong> for more results.</p>
        <p>Capital letters, accents and spaces do not matter: <code>cafe</code> finds <code>Café</code>. A single letter finds only a term that is exactly that letter, such as <code>R</code> or <code>C</code>. Definition search needs at least 2 characters.</p>
        <p>Pick one glossary or <strong>All glossaries</strong> with the picker above the search box. <strong>Copy</strong> on an opened term copies its definition.</p>
      </>
    ),
  },
  {
    id: 'browse',
    title: 'Browsing A–Z',
    body: <p>The list button in the header shows every term of the chosen glossary, grouped by first letter. Use the letters at the top to jump. Terms that start with a number or symbol are under <strong>#</strong>.</p>,
  },
  {
    id: 'add',
    title: 'Adding glossaries and terms',
    body: (
      <>
        <p>Open <strong>Glossaries</strong> (the book button in the header). Add a glossary from a <strong>file</strong> (a CSV or a TermBox JSON pack, by the button or by dropping it on the page), from a <strong>web address</strong>, or create an <strong>empty glossary</strong> and add terms yourself.</p>
        <p>A web address must start with <code>https://</code> and the site has to allow other websites to read the file. If it does not, download the file and use <strong>Add from file</strong>. Raw files on GitHub work. Only add glossaries from sources you trust.</p>
        <p>For a glossary you added from a web address, <strong>Check for updates</strong> shows what is new, changed or removed and asks before replacing anything. Terms you edited or added yourself in that glossary are replaced.</p>
        <p>Add a term with the plus button on a glossary, with <strong>Add term</strong> on the search screen, or from a search with no results. On an opened term, <strong>Edit</strong> and <strong>Delete</strong> change it.</p>
      </>
    ),
  },
  {
    id: 'csv',
    title: 'CSV file format',
    body: (
      <>
        <table className="tb-table">
          <thead>
            <tr><th>Column</th><th>Needed</th><th>What it holds</th></tr>
          </thead>
          <tbody>
            <tr><td><code>term</code></td><td>Yes</td><td>The word or acronym</td></tr>
            <tr><td><code>definition</code></td><td>Yes</td><td>The explanation</td></tr>
            <tr><td><code>full_form</code></td><td>No</td><td>Expanded form, such as “Polymerase Chain Reaction”</td></tr>
            <tr><td><code>domain</code></td><td>No</td><td>Subject area tag</td></tr>
            <tr><td><code>source_reference</code></td><td>No</td><td>A citation</td></tr>
            <tr><td><code>aliases</code></td><td>No</td><td>Other names, separated by <code>;</code></td></tr>
          </tbody>
        </table>
        <p>Column names can be in any order and any case. Use UTF-8. Rows without a term or a definition are skipped.</p>
        <pre className="tb-code">{`term,definition
API,A set of rules that lets software talk to other software
PCR,A technique used to amplify segments of DNA`}</pre>
      </>
    ),
  },
  {
    id: 'pin',
    title: 'PIN protection',
    body: (
      <>
        <p>The lock button on a glossary protects it with a PIN of at least 4 characters. While locked, its terms are encrypted and cannot be read, searched or exported. You get a <strong>recovery key</strong> once: write it down and keep it somewhere safe.</p>
        <p>It stays unlocked in this browser tab and locks again when you close the tab or the browser, or choose <strong>Lock now</strong>. <strong>Forgot PIN?</strong> asks for the recovery key and lets you set a new PIN. <strong>Remove PIN protection</strong> decrypts the glossary for good.</p>
        <p><strong>Warning:</strong> if you lose both the PIN and the recovery key, nobody can recover the data, including the author. TermBox is not a password manager: do not store passwords or keys in it.</p>
      </>
    ),
  },
  {
    id: 'backup',
    title: 'Your data and backups',
    body: (
      <>
        <p>Everything stays in this browser on this device. Nothing is sent anywhere. That also means clearing the site data, or switching browser or device, loses your glossaries unless you made a backup. TermBox asks the browser to keep the data, and Settings shows whether it agreed. Safari may delete the data of sites you have not opened for about a week; installing TermBox to the Home Screen or keeping a backup protects you. After several changes without a recent backup, TermBox reminds you.</p>
        <p><strong>Settings → Back up library</strong> saves one file with all your glossaries. <strong>Restore from backup</strong> adds the glossaries in a file that you do not have yet and never changes what you have. The same file works in the iPhone app. Glossaries without a PIN are readable text in the backup, so keep it safe; protected ones stay encrypted. You can also download a single glossary as CSV or JSON from its download button.</p>
      </>
    ),
  },
  {
    id: 'display',
    title: 'Languages and display',
    body: <p><strong>Settings</strong> (in the <strong>More</strong> menu) lets you choose light, dark or the system look, the text size, and the language of the buttons and messages. You can install a language pack from a JSON file there.</p>,
  },
  {
    id: 'keys',
    title: 'Keyboard',
    body: (
      <ul className="tb-list">
        <li><kbd>/</kbd> jumps to the search box.</li>
        <li><kbd>↓</kbd> from the search box goes to the first result; <kbd>↑</kbd> and <kbd>↓</kbd> move through results; <kbd>Home</kbd> and <kbd>End</kbd> go to the first and last.</li>
        <li><kbd>Enter</kbd> opens the focused term and moves focus to it, so <kbd>Tab</kbd> reaches Copy, Edit and Delete next. <kbd>Esc</kbd> returns to the term in the list.</li>
        <li><kbd>Esc</kbd> also closes a dialog or menu and gives focus back to the button you came from.</li>
        <li>The first <kbd>Tab</kbd> on any page offers <strong>Skip to content</strong>, which jumps past the header.</li>
      </ul>
    ),
  },
]

export function HelpScreen({ onShowWelcome }: { onShowWelcome: () => void }) {
  const t = useT()
  return (
    <div className="tb-stack tb-help">
      <h1 className="tb-h1">{t('help.title')}</h1>
      <nav className="tb-linkrow" aria-label={t('help.title')}>
        {SECTIONS.map(s => (
          <a key={s.id} href={`#/help#${s.id}`} onClick={e => {
              e.preventDefault()
              const heading = document.getElementById(`help-${s.id}`)
              heading?.scrollIntoView()
              // the next Tab continues in the section, as with a real page link
              heading?.focus({ preventScroll: true })
            }}>
            {s.title}
          </a>
        ))}
      </nav>
      {SECTIONS.map(s => (
        <Card key={s.id}>
          <section className="tb-stack tb-prose" aria-labelledby={`help-${s.id}`}>
            <h2 id={`help-${s.id}`} className="tb-h2" tabIndex={-1}>
              {s.title}
            </h2>
            {s.body}
          </section>
        </Card>
      ))}
      <SuggestionCard />
      <div>
        <Button onClick={onShowWelcome}>{t('help.showWelcome')}</Button>
      </div>
    </div>
  )
}
