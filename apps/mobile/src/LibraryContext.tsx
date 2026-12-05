import { importGlossary } from '@termbox/core/import'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { addDefaults } from './defaults'
import { t } from './i18n'
import { type Library, newSourceId, readLibrary, writeLibrary } from './library'

interface LibraryValue {
  library: Library | null    // null until loaded, so a failed load can never be overwritten
  loadError: string | null
  select: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  add: (content: string, filename: string) => Promise<void>
}

const LibraryCtx = createContext<LibraryValue | null>(null)

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<Library | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const current = useRef<Library | null>(null)
  const queue = useRef(Promise.resolve())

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
    return {
      select: (id: string) => change(lib => ({ ...lib, activeId: id })),
      remove: (id: string) => change(lib => {
        const { [id]: _removed, ...terms } = lib.terms
        const sources = lib.sources.filter(s => s.id !== id)
        return { ...lib, sources, terms, activeId: lib.activeId === id ? 'all' : lib.activeId }
      }),
      add: (content: string, filename: string) => change(lib => {
        const id = newSourceId()
        const { source, terms } = importGlossary(content, filename, {
          id, existing: lib.sources, fallbackName: t('autoName.default'),
        })
        if (terms.length === 0) throw new Error(t('sources.error.failedToLoad'))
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
