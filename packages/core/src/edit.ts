import { uniqueName } from './import'
import type { GlossarySource, TermEntry } from './types'

// What a form holds. The last three are the "more fields": left out (undefined), they change nothing,
// so a form that does not show them keeps whatever the term already has.
export interface TermDraft {
  term: string
  fullForm: string
  definition: string
  aliases?: string          // other names, separated by ";" like in a CSV file
  domain?: string
  sourceReference?: string
}

export const ALIAS_SEPARATOR = ';'

export const splitAliases = (text: string): string[] =>
  text.split(ALIAS_SEPARATOR).map(a => a.trim()).filter(Boolean)

// A form's starting values for an existing term.
export const draftOf = (t: TermEntry): TermDraft => ({
  term: t.term,
  fullForm: t.fullForm ?? '',
  definition: t.definition,
  aliases: t.aliases.join(`${ALIAS_SEPARATOR} `),
  domain: t.domain ?? '',
  sourceReference: t.sourceReference ?? '',
})

export const isCompleteDraft = (d: TermDraft) => !!(d.term.trim() && d.definition.trim())

const fields = (d: TermDraft) => ({
  term: d.term.trim(),
  fullForm: d.fullForm.trim() || null,
  definition: d.definition.trim(),
  ...(d.aliases !== undefined && { aliases: splitAliases(d.aliases) }),
  ...(d.domain !== undefined && { domain: d.domain.trim() || null }),
  ...(d.sourceReference !== undefined && { sourceReference: d.sourceReference.trim() || null }),
})

export function emptySource(
  name: string,
  options: { id: string; existing: GlossarySource[]; fallbackName: string },
): GlossarySource {
  return {
    id: options.id,
    name: uniqueName(name.trim() || options.fallbackName, options.existing),
    type: 'file', url: null,
    termCount: 0, lastLoaded: new Date().toISOString(),
    autoRefresh: false, secured: false, author: null, authorUrl: null,
  }
}

// One past the highest number in use, so an id is never shared after deletions.
function nextTermId(terms: TermEntry[], sourceId: string): string {
  const highest = terms.reduce((max, t) => Math.max(max, Number(t.id.slice(t.id.lastIndexOf('_') + 1)) || 0), -1)
  return `${sourceId}_${highest + 1}`
}

// Extension versions before 1.1.0 could give two terms of one glossary the same id (adding a term
// after deleting one), so editing or deleting one changed the other. The first term keeps its id;
// each later one with the same id gets a new, unused id. Returns the same array when nothing is wrong.
export function repairTermIds(terms: TermEntry[]): { terms: TermEntry[]; changed: boolean } {
  const seen = new Set<string>()
  const dupes: number[] = []
  terms.forEach((t, i) => {
    if (seen.has(t.id)) dupes.push(i)
    else seen.add(t.id)
  })
  if (dupes.length === 0) return { terms, changed: false }
  const out = [...terms]
  for (const i of dupes) {
    out[i] = { ...out[i], id: nextTermId(out, out[i].sourceId) }
  }
  return { terms: out, changed: true }
}

export function addTerm(terms: TermEntry[], draft: TermDraft, sourceId: string): TermEntry[] {
  return [...terms, {
    id: nextTermId(terms, sourceId),
    domain: null, sourceReference: null, aliases: [],
    ...fields(draft),
    sourceId,
  }]
}

// Several new terms at once (table entry), in order. The caller checks them with isCompleteDraft.
export function addTerms(terms: TermEntry[], drafts: TermDraft[], sourceId: string): TermEntry[] {
  return drafts.reduce((all, d) => addTerm(all, d, sourceId), terms)
}

export function updateTerm(terms: TermEntry[], id: string, draft: TermDraft): TermEntry[] {
  return terms.map(t => t.id === id ? { ...t, ...fields(draft) } : t)
}

export function removeTerm(terms: TermEntry[], id: string): TermEntry[] {
  return terms.filter(t => t.id !== id)
}

export function exportFileName(sourceName: string, extension: 'csv' | 'json'): string {
  const base = sourceName.toLowerCase().replace(/[\s/\\:*?"<>|.]+/g, '-').replace(/^-+|-+$/g, '')
  return `${base || 'glossary'}.${extension}`
}
