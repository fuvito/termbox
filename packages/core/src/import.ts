import { csvToTermEntries, parseCsv, parseSourcePackJson } from './csv'
import type { GlossarySource, TermEntry } from './types'

export function autoName(filename: string, fallback: string): string {
  return filename
    .replace(/\.csv$/i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    || fallback
}

export function uniqueName(base: string, existing: GlossarySource[]): string {
  const names = new Set(existing.map(s => s.name))
  if (!names.has(base)) return base
  let n = 2
  while (names.has(`${base} - ${n}`)) n++
  return `${base} - ${n}`
}

// Turns the text of a CSV file or JSON source pack into a source and its terms.
export function importGlossary(
  content: string,
  filename: string,
  options: { id: string; existing: GlossarySource[]; fallbackName: string },
): { source: GlossarySource; terms: TermEntry[] } {
  const { id, existing, fallbackName } = options
  let terms: TermEntry[]
  let name: string | null = null
  let author: string | null
  let authorUrl: string | null

  if (filename.toLowerCase().endsWith('.json')) {
    const pack = parseSourcePackJson(content)
    terms = pack.terms.map((t, i) => ({ ...t, id: `${id}_${i}`, sourceId: id }))
    name = pack.name
    author = pack.meta.author
    authorUrl = pack.meta.url
  } else {
    const { rows, meta } = parseCsv(content, true)
    terms = csvToTermEntries(rows, id)
    author = meta.author
    authorUrl = meta.url
  }

  const source: GlossarySource = {
    id,
    name: uniqueName(name ?? autoName(filename, fallbackName), existing),
    type: 'file', url: null,
    termCount: terms.length, lastLoaded: new Date().toISOString(),
    autoRefresh: false, secured: false, author, authorUrl,
  }
  return { source, terms }
}
