import { uniqueName } from './import'
import type { GlossarySource, TermEntry } from './types'

export interface TermDraft {
  term: string
  fullForm: string
  definition: string
}

export const isCompleteDraft = (d: TermDraft) => !!(d.term.trim() && d.definition.trim())

const fields = (d: TermDraft) => ({
  term: d.term.trim(),
  fullForm: d.fullForm.trim() || null,
  definition: d.definition.trim(),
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

export function addTerm(terms: TermEntry[], draft: TermDraft, sourceId: string): TermEntry[] {
  return [...terms, {
    id: nextTermId(terms, sourceId),
    ...fields(draft),
    domain: null, sourceReference: null, aliases: [],
    sourceId,
  }]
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
