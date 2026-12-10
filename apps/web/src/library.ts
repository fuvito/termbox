import { termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { emptySource, exportFileName } from '@termbox/core/edit'
import { importGlossary } from '@termbox/core/import'
import { LinkError, MAX_DOWNLOAD_BYTES } from '@termbox/core/link'
import { diffTerms, type TermChanges } from '@termbox/core/refresh'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { type Store, newSourceId } from './storage/store'

// What the Glossaries screen changes: the list of glossaries and which one is active.
// Each function saves to the store and returns the new state, so the screens stay simple.

export interface Library {
  sources: GlossarySource[]
  activeId: string | 'all' | null
}

// Adds a glossary from the text of a CSV file or JSON pack. It becomes the active glossary.
export async function addFromText(
  store: Store,
  library: Library,
  content: string,
  filename: string,
  options: { url?: string; fallbackName: string },
): Promise<{ library: Library; source: GlossarySource }> {
  if (content.length > MAX_DOWNLOAD_BYTES) throw new LinkError('import.error.tooLarge')
  const id = newSourceId()
  const { source, terms } = importGlossary(content, filename, {
    id,
    existing: library.sources,
    fallbackName: options.fallbackName,
  })
  if (terms.length === 0) throw new LinkError('import.error.notGlossary')
  const saved: GlossarySource = options.url ? { ...source, type: 'url', url: options.url } : source
  const sources = [...library.sources, saved]
  await store.setTerms(id, terms)
  await store.setSources(sources)
  await store.setActiveSourceId(id)
  return { library: { sources, activeId: id }, source: saved }
}

export async function createEmpty(
  store: Store,
  library: Library,
  name: string,
  fallbackName: string,
): Promise<{ library: Library; source: GlossarySource }> {
  const source = emptySource(name, { id: newSourceId(), existing: library.sources, fallbackName })
  const sources = [...library.sources, source]
  await store.setTerms(source.id, [])
  await store.setSources(sources)
  await store.setActiveSourceId(source.id)
  return { library: { sources, activeId: source.id }, source }
}

export async function removeSource(store: Store, library: Library, id: string): Promise<Library> {
  await store.deleteTerms(id)
  await store.deleteSecureMeta(id)
  await store.deleteEncryptedBlob(id)
  await store.clearSessionDek(id)
  const sources = library.sources.filter(s => s.id !== id)
  let activeId = library.activeId
  if (activeId === id || (activeId === 'all' && sources.length === 0)) activeId = sources[0]?.id ?? null
  await store.setSources(sources)
  await store.setActiveSourceId(activeId)
  return { sources, activeId }
}

// Compares a glossary with a freshly downloaded copy without changing anything.
export function compareWithDownload(
  current: TermEntry[],
  source: GlossarySource,
  content: string,
  filename: string,
): { fresh: TermEntry[]; changes: TermChanges } {
  const fresh = importGlossary(content, filename, { id: source.id, existing: [], fallbackName: source.name }).terms
  if (fresh.length === 0) throw new LinkError('import.error.notGlossary')
  return { fresh, changes: diffTerms(current, fresh) }
}

export async function applyUpdate(
  store: Store,
  library: Library,
  id: string,
  fresh: TermEntry[],
): Promise<Library> {
  await store.setTerms(id, fresh)
  const sources = library.sources.map(s =>
    s.id === id ? { ...s, termCount: fresh.length, lastLoaded: new Date().toISOString() } : s,
  )
  await store.setSources(sources)
  return { ...library, sources }
}

export function exportFile(
  source: GlossarySource,
  terms: TermEntry[],
  format: 'csv' | 'json',
): { filename: string; mime: string; text: string } {
  return format === 'csv'
    ? { filename: exportFileName(source.name, 'csv'), mime: 'text/csv;charset=utf-8', text: termEntriesToCsv(terms) }
    : {
        filename: exportFileName(source.name, 'json'),
        mime: 'application/json',
        text: termEntriesToSourcePackJson(terms, source),
      }
}
