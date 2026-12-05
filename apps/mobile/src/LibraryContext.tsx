import { addTerm, emptySource, removeTerm, type TermDraft, updateTerm } from '@termbox/core/edit'
import { importGlossary } from '@termbox/core/import'
import type { TermEntry } from '@termbox/core/types'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { addDefaults } from './defaults'
import { type Library, newSourceId, readLibrary, writeLibrary } from './library'
import { useSettings } from './settings'

interface LibraryValue {
  library: Library | null    // null until loaded, so a failed load can never be overwritten
  loadError: string | null
  select: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  add: (content: string, filename: string) => Promise<void>
  create: (name: string) => Promise<string>    // resolves to the new source's id
  saveTerm: (sourceId: string, draft: TermDraft, termId?: string) => Promise<void>
  deleteTerm: (sourceId: string, termId: string) => Promise<void>
}

const LibraryCtx = createContext<LibraryValue | null>(null)

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<Library | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const current = useRef<Library | null>(null)
  const queue = useRef(Promise.resolve())
  const { t } = useSettings()
  const translate = useRef(t)
  translate.current = t

  useEffect(() => {
    async function load() {
      let loaded = await readLibrary()
      if (!loaded.hasDefaults) {
        loaded = await addDefaults(loaded)
        await writeLibrary(loaded)
      }
      current.current = loaded
      setLibrary(loaded)
    }
    load().catch((e: Error) => setLoadError(e.message))
  }, [])

  const actions = useMemo(() => {
    // changes run one at a time, each starting from the result of the one before
    function change(fn: (library: Library) => Library) {
      const run = queue.current.then(async () => {
        if (!current.current) return
        const next = fn(current.current)
        await writeLibrary(next)
        current.current = next
        setLibrary(next)
      })
      queue.current = run.catch(() => {})
      return run
    }
    function changeTerms(sourceId: string, fn: (terms: TermEntry[]) => TermEntry[]) {
      return change(lib => {
        if (!lib.sources.some(s => s.id === sourceId)) return lib
        const terms = fn(lib.terms[sourceId] ?? [])
        const sources = lib.sources.map(s => s.id === sourceId
          ? { ...s, termCount: terms.length, lastLoaded: new Date().toISOString() } : s)
        return { ...lib, sources, terms: { ...lib.terms, [sourceId]: terms } }
      })
    }
    return {
      create: async (name: string) => {
        const id = newSourceId()
        await change(lib => {
          const source = emptySource(name, { id, existing: lib.sources, fallbackName: translate.current('sources.newGlossary.defaultName') })
          return { ...lib, sources: [...lib.sources, source], terms: { ...lib.terms, [id]: [] }, activeId: id }
        })
        return id
      },
      saveTerm: (sourceId: string, draft: TermDraft, termId?: string) => changeTerms(sourceId, terms =>
        termId ? updateTerm(terms, termId, draft) : addTerm(terms, draft, sourceId)),
      deleteTerm: (sourceId: string, termId: string) => changeTerms(sourceId, terms => removeTerm(terms, termId)),
      select: (id: string) => change(lib => ({ ...lib, activeId: id })),
      remove: (id: string) => change(lib => {
        const { [id]: _removed, ...terms } = lib.terms
        const sources = lib.sources.filter(s => s.id !== id)
        return { ...lib, sources, terms, activeId: lib.activeId === id ? 'all' : lib.activeId }
      }),
      add: (content: string, filename: string) => change(lib => {
        const id = newSourceId()
        const { source, terms } = importGlossary(content, filename, {
          id, existing: lib.sources, fallbackName: translate.current('autoName.default'),
        })
        if (terms.length === 0) throw new Error(translate.current('sources.error.failedToLoad'))
        return { ...lib, sources: [...lib.sources, source], terms: { ...lib.terms, [id]: terms }, activeId: id }
      }),
    }
  }, [])

  return <LibraryCtx.Provider value={{ library, loadError, ...actions }}>{children}</LibraryCtx.Provider>
}

// The selected glossary, or every glossary when none is selected.
export function useGlossary() {
  const { library } = useLibrary()
  return useMemo(() => {
    const sources = library?.sources ?? []
    const active = sources.find(s => s.id === library?.activeId)
    const glossary = (active ? [active] : sources).flatMap(s => library?.terms[s.id] ?? [])
    return { sources, active, glossary }
  }, [library])
}

export function useLibrary(): LibraryValue {
  const value = useContext(LibraryCtx)
  if (!value) throw new Error('useLibrary needs a LibraryProvider')
  return value
}
