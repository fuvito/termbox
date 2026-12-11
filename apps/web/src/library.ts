import { type BackupLibrary, backupFileName, createBackup, mergeBackup, parseBackup } from '@termbox/core/backup'
import { termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { addTerm, addTerms, emptySource, exportFileName, isCompleteDraft, removeTerm, type TermDraft, updateTerm } from '@termbox/core/edit'
import { importGlossary } from '@termbox/core/import'
import { LinkError, MAX_DOWNLOAD_BYTES } from '@termbox/core/link'
import { diffTerms, type TermChanges } from '@termbox/core/refresh'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { newSourceId, type Store } from './storage/store'

// What the Glossaries screen changes: the list of glossaries and which one is active.
// Each function saves to the store and returns the new state, so the screens stay simple.

export interface Library {
  sources: GlossarySource[]
  activeId: string | 'all' | null
}

// The terms of a glossary, whether or not it is protected. A protected one has to be unlocked.
export async function readTerms(store: Store, source: GlossarySource): Promise<TermEntry[]> {
  if (!source.secured) return store.getTerms(source.id)
  const dek = await store.getSessionDek(source.id)
  if (!dek) throw new Error('This glossary is locked')
  return store.getSecureTerms(source.id, dek)
}

async function writeTerms(store: Store, source: GlossarySource, terms: TermEntry[]): Promise<void> {
  if (!source.secured) return store.setTerms(source.id, terms)
  const dek = await store.getSessionDek(source.id)
  if (!dek) throw new Error('This glossary is locked')
  await store.setSecureTerms(source.id, terms, dek)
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

// Adds a term to a glossary, or changes an existing one (termId). The glossary's term count is kept
// in step. A glossary protected with a PIN can be edited once it is unlocked.
export async function saveTerm(
  store: Store,
  library: Library,
  sourceId: string,
  draft: TermDraft,
  termId: string | null,
): Promise<{ library: Library; term: TermEntry }> {
  const source = library.sources.find(s => s.id === sourceId)
  if (!source) throw new Error('This glossary cannot be edited')
  if (!isCompleteDraft(draft)) throw new Error('A term and a definition are needed')
  const terms = await readTerms(store, source)
  if (termId !== null && !terms.some(t => t.id === termId)) throw new Error('This term no longer exists')
  const next = termId === null ? addTerm(terms, draft, sourceId) : updateTerm(terms, termId, draft)
  const term = termId === null ? next[next.length - 1] : next.find(t => t.id === termId)
  if (!term) throw new Error('This term no longer exists')
  await writeTerms(store, source, next)
  const sources = library.sources.map(s => (s.id === sourceId ? { ...s, termCount: next.length } : s))
  await store.setSources(sources)
  return { library: { ...library, sources }, term }
}

// Many new terms in one write: either all of them are saved or none.
export async function saveTerms(
  store: Store,
  library: Library,
  sourceId: string,
  drafts: TermDraft[],
): Promise<Library> {
  const source = library.sources.find(s => s.id === sourceId)
  if (!source) throw new Error('This glossary cannot be edited')
  if (drafts.length === 0 || !drafts.every(isCompleteDraft)) throw new Error('A term and a definition are needed')
  const next = addTerms(await readTerms(store, source), drafts, sourceId)
  await writeTerms(store, source, next)
  const sources = library.sources.map(s => (s.id === sourceId ? { ...s, termCount: next.length } : s))
  await store.setSources(sources)
  return { ...library, sources }
}

export async function deleteTerm(store: Store, library: Library, sourceId: string, termId: string): Promise<Library> {
  const source = library.sources.find(s => s.id === sourceId)
  if (!source) throw new Error('This glossary cannot be edited')
  const next = removeTerm(await readTerms(store, source), termId)
  await writeTerms(store, source, next)
  const sources = library.sources.map(s => (s.id === sourceId ? { ...s, termCount: next.length } : s))
  await store.setSources(sources)
  return { ...library, sources }
}

// Everything in the library as a backup holds it. Protected glossaries stay encrypted, as stored.
async function gather(store: Store, library: Library): Promise<BackupLibrary> {
  const terms: BackupLibrary['terms'] = {}
  const secure: NonNullable<BackupLibrary['secure']> = {}
  for (const s of library.sources) {
    if (s.secured) {
      const [meta, blob] = await Promise.all([store.getSecureMeta(s.id), store.getSecureBlob(s.id)])
      if (meta && blob) secure[s.id] = { meta, blob }
    } else {
      terms[s.id] = await store.getTerms(s.id)
    }
  }
  return { sources: library.sources, terms, secure }
}

export async function makeBackup(store: Store, library: Library, now = new Date()): Promise<{ filename: string; text: string }> {
  return { filename: backupFileName(now), text: createBackup(await gather(store, library), now) }
}

// Adds the glossaries of a backup file that the library does not have. Nothing existing changes.
// Throws BackupError when the file is not a backup.
export async function restoreFromBackup(
  store: Store,
  library: Library,
  content: string,
): Promise<{ library: Library; added: number; skipped: number }> {
  const incoming = parseBackup(content)
  const merged = mergeBackup(await gather(store, library), incoming)
  const known = new Set(library.sources.map(s => s.id))
  for (const s of merged.library.sources) {
    if (known.has(s.id)) continue
    const sealed = merged.library.secure?.[s.id]
    if (s.secured && sealed) {
      await store.setSecureMeta(sealed.meta)
      await store.setSecureBlob(s.id, sealed.blob)
    } else {
      await store.setTerms(s.id, merged.library.terms[s.id] ?? [])
    }
  }
  await store.setSources(merged.library.sources)
  return { library: { ...library, sources: merged.library.sources }, added: merged.added, skipped: merged.skipped }
}
