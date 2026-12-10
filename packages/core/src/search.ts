import type { TermEntry } from './types'

export type SearchResult = TermEntry & { matchType: 'exact' | 'prefix' | 'alias' }

// Letters that do not split into a base letter and a mark.
const FOLD: Record<string, string> = {
  'ı': 'i', 'ß': 'ss', 'ł': 'l', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'đ': 'd', 'ð': 'd', 'þ': 'th',
}

// Makes text comparable: case, accents (café = cafe, İstanbul = istanbul), a few
// special letters and runs of spaces no longer matter. Only Latin-style accent marks
// are removed, so scripts such as Hindi, Korean and Japanese keep their meaning.
export function foldText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC')
    .replace(/[ıßłøæœđðþ]/g, c => FOLD[c]).replace(/\s+/g, ' ').trim()
}

interface Indexed { entry: TermEntry; term: string; aliases: string[]; definition?: string }

// Folding every term on every keystroke would be slow, so each glossary is folded
// once. Glossary arrays are treated as unchanged: a changed glossary is a new array.
const indexes = new WeakMap<TermEntry[], Indexed[]>()

function indexOf(terms: TermEntry[]): Indexed[] {
  const cached = indexes.get(terms)
  if (cached && cached.length === terms.length) return cached
  const built = terms.map(entry => ({ entry, term: foldText(entry.term), aliases: entry.aliases.map(foldText) }))
  indexes.set(terms, built)
  return built
}

const hit = (entry: TermEntry, matchType: SearchResult['matchType']): SearchResult => ({ ...entry, matchType })

export function rankTerms(
  terms: TermEntry[],
  query: string,
  mode: 'term' | 'definition' = 'term',
  limit = 10,
): { results: SearchResult[]; hasMore: boolean; total: number } {
  const q = foldText(query)
  // a single character can only be an exact match, so `R` or `C` can be found
  // without every term containing the letter coming back
  if (q.length === 0 || (q.length < 2 && mode === 'definition')) return { results: [], hasMore: false, total: 0 }
  const items = indexOf(terms)

  let all: SearchResult[]

  if (mode === 'definition') {
    const starts: SearchResult[] = []
    const contains: SearchResult[] = []
    for (const item of items) {
      if (item.definition === undefined) item.definition = foldText(item.entry.definition)
      const def = item.definition
      if (def.startsWith(q)) starts.push(hit(item.entry, 'prefix'))
      else if (def.includes(q)) contains.push(hit(item.entry, 'prefix'))
    }
    all = [...starts, ...contains]
  } else if (q.length < 2) {
    all = []
    for (const item of items) {
      if (item.term === q) all.push(hit(item.entry, 'exact'))
      else if (item.aliases.includes(q)) all.push(hit(item.entry, 'alias'))
    }
  } else {
    const exact: SearchResult[] = []
    const prefix: SearchResult[] = []
    const aliasPrefix: SearchResult[] = []
    const substring: SearchResult[] = []
    const aliasSubstring: SearchResult[] = []

    for (const { entry, term, aliases } of items) {
      if (term === q) {
        exact.push(hit(entry, 'exact'))
      } else if (term.startsWith(q)) {
        prefix.push(hit(entry, 'prefix'))
      } else if (aliases.some(a => a.startsWith(q))) {
        aliasPrefix.push(hit(entry, 'alias'))
      } else if (term.includes(q)) {
        substring.push(hit(entry, 'prefix'))
      } else if (aliases.some(a => a.includes(q))) {
        aliasSubstring.push(hit(entry, 'alias'))
      }
    }

    all = [...exact, ...prefix, ...aliasPrefix, ...substring, ...aliasSubstring]
  }

  return { results: all.slice(0, limit), hasMore: all.length > limit, total: all.length }
}
