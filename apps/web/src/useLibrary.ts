import type { TermDraft } from '@termbox/core/edit'
import { findExistingSource, LinkError } from '@termbox/core/link'
import type { TermChanges } from '@termbox/core/refresh'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { boot } from './boot'
import { downloadGlossary } from './download'
import {
  addFromText,
  applyUpdate,
  compareWithDownload,
  createEmpty,
  deleteTerm,
  exportFile,
  type Library,
  makeBackup,
  removeSource,
  restoreFromBackup,
  saveTerm,
} from './library'
import { store } from './storage/browser'

export class AlreadyHaveError extends Error {
  constructor(readonly source: GlossarySource) {
    super('already have this glossary')
  }
}

export interface PendingUpdate {
  changes: TermChanges
  apply: () => Promise<void>
}

export interface GlossaryActions {
  select: (id: string | 'all') => void
  addFile: (file: File, fallbackName: string) => Promise<GlossarySource>
  addAddress: (address: string, fallbackName: string) => Promise<GlossarySource>
  create: (name: string, fallbackName: string) => Promise<GlossarySource>
  remove: (id: string) => Promise<void>
  checkUpdate: (id: string) => Promise<PendingUpdate>
  download: (id: string, format: 'csv' | 'json') => Promise<void>
  saveTerm: (sourceId: string, draft: TermDraft, termId: string | null) => Promise<TermEntry>
  deleteTerm: (sourceId: string, termId: string) => Promise<void>
  backup: () => Promise<void>
  restore: (file: File) => Promise<{ added: number; skipped: number }>
}

// Hands the user a file to save. The link is removed right away; the browser keeps the data.
function saveFile(filename: string, mime: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// The glossaries on this device, the terms of the active one, and what can be done to them.
export function useLibrary() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [terms, setTerms] = useState<TermEntry[]>([])
  const [failed, setFailed] = useState(false)
  const latest: RefObject<Library | null> = useRef(null)
  latest.current = library

  useEffect(() => {
    boot().then(setLibrary, () => setFailed(true))
  }, [])

  // The terms of the active glossary (or all of them), reloaded when the library changes.
  useEffect(() => {
    if (!library) return
    let stale = false
    store.loadGlossary(library.sources, library.activeId).then(loaded => {
      if (!stale) setTerms(loaded)
    })
    return () => {
      stale = true
    }
  }, [library])

  const current = (): Library => latest.current ?? { sources: [], activeId: null }

  const actions: GlossaryActions = {
    select(id) {
      void store.setActiveSourceId(id)
      setLibrary(l => (l ? { ...l, activeId: id } : l))
    },
    async addFile(file, fallbackName) {
      const text = await file.text()
      const { library: next, source } = await addFromText(store, current(), text, file.name, { fallbackName })
      setLibrary(next)
      return source
    },
    async addAddress(address, fallbackName) {
      const existing = findExistingSource(current().sources, address)
      if (existing) throw new AlreadyHaveError(existing)
      const file = await downloadGlossary(address)
      const { library: next, source } = await addFromText(store, current(), file.content, file.filename, {
        url: file.url,
        fallbackName,
      })
      setLibrary(next)
      return source
    },
    async create(name, fallbackName) {
      const { library: next, source } = await createEmpty(store, current(), name, fallbackName)
      setLibrary(next)
      return source
    },
    async remove(id) {
      setLibrary(await removeSource(store, current(), id))
    },
    async checkUpdate(id) {
      const source = current().sources.find(s => s.id === id)
      if (!source?.url) throw new LinkError('import.error.invalidUrl')
      const file = await downloadGlossary(source.url)
      const { fresh, changes } = compareWithDownload(await store.getTerms(id), source, file.content, file.filename)
      return {
        changes,
        apply: async () => {
          setLibrary(await applyUpdate(store, current(), id, fresh))
        },
      }
    },
    async saveTerm(sourceId, draft, termId) {
      const { library: next, term } = await saveTerm(store, current(), sourceId, draft, termId)
      setLibrary(next)
      return term
    },
    async deleteTerm(sourceId, termId) {
      setLibrary(await deleteTerm(store, current(), sourceId, termId))
    },
    async backup() {
      const b = await makeBackup(store, current())
      saveFile(b.filename, 'application/json', b.text)
    },
    async restore(file) {
      const r = await restoreFromBackup(store, current(), await file.text())
      setLibrary(r.library)
      return { added: r.added, skipped: r.skipped }
    },
    async download(id, format) {
      const source = current().sources.find(s => s.id === id)
      if (!source) return
      const f = exportFile(source, await store.getTerms(id), format)
      saveFile(f.filename, f.mime, f.text)
    },
  }

  return { library, terms, failed, actions }
}
