# @termbox/search

The glossary matching behind [TermBox](https://fuatyazar.com/termbox), as a small library for the browser and Node. No dependencies, no network, no storage.

```sh
npm install @termbox/search
```

```js
import { importGlossary, rankTerms } from '@termbox/search'

const csv = 'term,definition\nAPI,A set of rules that lets software talk to other software\n'
const { terms } = importGlossary(csv, 'my-glossary.csv', { id: 'my', existing: [], fallbackName: 'Glossary' })

const { results, hasMore } = rankTerms(terms, 'ap')          // search by term (and aliases)
const inDefinitions = rankTerms(terms, 'rules', 'definition') // search inside definitions
```

## What is in it

| Function | Does |
| --- | --- |
| `rankTerms(terms, query, mode = 'term', limit = 10)` | Ranks exact, then prefix, then alias matches. Capitals, accents and extra spaces do not matter. A single letter matches only a term that is exactly that letter. |
| `importGlossary(text, filename, { id, existing, fallbackName })` | Turns a CSV file or TermBox JSON pack into a source and its terms. |
| `parseCsv`, `csvToTermEntries`, `parseSourcePackJson` | The parts of the import, if you need them. |
| `termEntriesToCsv`, `termEntriesToSourcePackJson` | Export. |
| `matchRange`, `splitMatch`, `matchedAlias` | Find where a query matched, to highlight it. |
| `foldText` | The text folding used for comparing. |

CSV columns: `term` and `definition` are needed; `full_form`, `domain`, `source_reference` and `aliases` (separated by `;`) are optional.

Encryption, backups, storage and the app itself are not part of this package.

MIT licensed.
