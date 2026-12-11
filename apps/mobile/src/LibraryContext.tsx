import { addTerm, emptySource, removeTerm, type TermDraft, updateTerm } from '@termbox/core/edit'
import { type BackupLibrary, mergeBackup, parseBackup } from '@termbox/core/backup'
import { importGlossary } from '@termbox/core/import'
import { changePin, createProtection, openTerms, sealTerms, unlockWithPin, unlockWithRecoveryKey } from '@termbox/core/secure'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { idleExpired } from '@termbox/core/idle'
import { AppState, View } from 'react-native'
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { addDefaults } from './defaults'
import { clearExports } from './exportGlossary'
import { type Library, newSourceId, readLibrary, writeLibrary } from './library'
import { useSettings } from './settings'

interface LibraryValue {
  library: Library | null    // null until loaded, so a failed load can never be overwritten
  loadError: string | null
  select: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  add: (content: string, filename: string, url?: string) => Promise<void>
  create: (name: string) => Promise<string>    // resolves to the new source's id
  saveTerm: (sourceId: string, draft: TermDraft, termId?: string) => Promise<void>
  deleteTerm: (sourceId: string, termId: string) => Promise<void>
  // replaces a glossary's terms with a newly downloaded copy of the same file
  refresh: (sourceId: string, content: string, filename: string) => Promise<void>

  // PIN protection. Decrypted terms are held in memory only.
  isLocked: (sourceId: string) => boolean
  termsOf: (sourceId: string) => TermEntry[]    // empty while locked
  protect: (sourceId: string, pin: string, recoveryKey: string) => Promise<void>
  unlock: (sourceId: string, pin: string) => Promise<boolean>    // false: wrong PIN
  recover: (sourceId: string, recoveryKey: string) => Promise<string | null>    // the data key
  resetPin: (sourceId: string, dekHex: string, pin: string) => Promise<void>
  lock: (sourceId: string) => void
  // adds the glossaries of a backup file that are not here yet
  restore: (backup: string) => Promise<{ added: number; skipped: number }>
  unprotect: (sourceId: string) => Promise<void>
}

// Loaded on first use: if the phone's Expo Go lacks the native crypto module, only
// PIN protection fails instead of the whole app.
const loadCrypto = async () => (await import('./crypto')).mobileCrypto

interface Unlocked { dekHex: string; terms: TermEntry[] }

const LibraryCtx = createContext<LibraryValue | null>(null)

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<Library | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const current = useRef<Library | null>(null)
  const queue = useRef(Promise.resolve())
  const [unlocked, setUnlocked] = useState<Record<string, Unlocked>>({})
  const open = useRef<Record<string, Unlocked>>({})
  const { t, autoLock, idleLock } = useSettings()
  const lastTouch = useRef(Date.now())
  const translate = useRef(t)
  translate.current = t

  // Protected glossaries lock again after the app has been in the background long enough.
  useEffect(() => {
    if (autoLock < 0) return
    let leftAt: number | null = null
    const lockAll = () => {
      open.current = {}
      setUnlocked({})
      clearExports()
    }
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background' && leftAt === null) {
        leftAt = Date.now()
        if (autoLock === 0) lockAll()
      } else if (state === 'active') {
        if (leftAt !== null && Date.now() - leftAt >= autoLock * 60_000) lockAll()
        leftAt = null
      }
    })
    return () => subscription.remove()
  }, [autoLock])

  // ...and after a time without a touch while the app stays open.
  const anyOpen = Object.keys(unlocked).length > 0
  useEffect(() => {
    if (idleLock < 0 || !anyOpen) return
    lastTouch.current = Date.now()
    const timer = setInterval(() => {
      if (!idleExpired(lastTouch.current, Date.now(), idleLock)) return
      open.current = {}
      setUnlocked({})
      clearExports()
    }, 15_000)
    return () => clearInterval(timer)
  }, [idleLock, anyOpen])

  useEffect(() => {
    async function load() {
      clearExports()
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
    function change(fn: (library: Library) => Library | Promise<Library>) {
      const run = queue.current.then(async () => {
        if (!current.current) return
        const next = await fn(current.current)
        await writeLibrary(next)
        current.current = next
        setLibrary(next)
      })
      queue.current = run.catch(() => {})
      return run
    }
    function setOpen(sourceId: string, value: Unlocked | null) {
      const { [sourceId]: _old, ...rest } = open.current
      open.current = value ? { ...rest, [sourceId]: value } : rest
      setUnlocked(open.current)
    }
    function secureEntry(lib: Library, sourceId: string) {
      const entry = lib.secure?.[sourceId]
      if (!entry) throw new Error(translate.current('pin.error.noSecurityData'))
      return entry
    }
    function openedSource(sourceId: string) {
      const value = open.current[sourceId]
      if (!value) throw new Error(translate.current('pin.error.unlockFailed'))
      return value
    }
    async function reveal(sourceId: string, dekHex: string) {
      const { blob } = secureEntry(current.current as Library, sourceId)
      setOpen(sourceId, { dekHex, terms: await openTerms(await loadCrypto(), blob, dekHex) })
    }
    function changeTerms(sourceId: string, fn: (terms: TermEntry[]) => TermEntry[], patch: Partial<GlossarySource> = {}) {
      return change(async lib => {
        const source = lib.sources.find(s => s.id === sourceId)
        if (!source) return lib
        const opened = source.secured ? openedSource(sourceId) : null
        const terms = fn(opened ? opened.terms : lib.terms[sourceId] ?? [])
        const sources = lib.sources.map(s => s.id === sourceId
          ? { ...s, ...patch, termCount: terms.length, lastLoaded: new Date().toISOString() } : s)
        if (!opened) return { ...lib, sources, terms: { ...lib.terms, [sourceId]: terms } }
        const blob = await sealTerms(await loadCrypto(), terms, opened.dekHex)
        const next = { ...lib, sources, secure: { ...lib.secure, [sourceId]: { ...secureEntry(lib, sourceId), blob } } }
        // unless it was locked while we were encrypting
        if (open.current[sourceId]) setOpen(sourceId, { ...opened, terms })
        return next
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
      refresh: (sourceId: string, content: string, filename: string) => {
        const { source, terms } = importGlossary(content, filename, { id: sourceId, existing: [], fallbackName: '' })
        return changeTerms(sourceId, () => terms, { author: source.author, authorUrl: source.authorUrl })
      },
      deleteTerm: (sourceId: string, termId: string) => changeTerms(sourceId, terms => removeTerm(terms, termId)),
      select: (id: string) => change(lib => ({ ...lib, activeId: id })),
      remove: (id: string) => change(lib => {
        const { [id]: _removed, ...terms } = lib.terms
        const { [id]: _secure, ...secure } = lib.secure ?? {}
        const sources = lib.sources.filter(s => s.id !== id)
        setOpen(id, null)
        return { ...lib, sources, terms, secure, activeId: lib.activeId === id ? 'all' : lib.activeId }
      }),
      protect: (id: string, pin: string, recoveryKey: string) => change(async lib => {
        const plain = lib.terms[id] ?? []
        const { meta, blob, dekHex } = await createProtection(await loadCrypto(), id, pin, recoveryKey, plain)
        const { [id]: _plain, ...terms } = lib.terms
        setOpen(id, { dekHex, terms: plain })
        return {
          ...lib, terms,
          secure: { ...lib.secure, [id]: { meta, blob } },
          sources: lib.sources.map(s => s.id === id ? { ...s, secured: true } : s),
        }
      }),
      unlock: async (id: string, pin: string) => {
        const dekHex = await unlockWithPin(await loadCrypto(), secureEntry(current.current as Library, id).meta, pin)
        if (!dekHex) return false
        await reveal(id, dekHex)
        return true
      },
      recover: async (id: string, recoveryKey: string) =>
        unlockWithRecoveryKey(await loadCrypto(), secureEntry(current.current as Library, id).meta, recoveryKey),
      resetPin: async (id: string, dekHex: string, pin: string) => {
        await change(async lib => {
          const entry = secureEntry(lib, id)
          const meta = await changePin(await loadCrypto(), entry.meta, dekHex, pin)
          return { ...lib, secure: { ...lib.secure, [id]: { ...entry, meta } } }
        })
        await reveal(id, dekHex)
      },
      restore: async (backup: string) => {
        const incoming = parseBackup(backup)
        let result = { added: 0, skipped: 0 }
        await change(lib => {
          const { library: merged, added, skipped } = mergeBackup(lib as BackupLibrary, incoming)
          result = { added, skipped }
          return { ...lib, ...merged }
        })
        return result
      },
      lock: (id: string) => {
        setOpen(id, null)
        clearExports()
      },
      unprotect: (id: string) => change(lib => {
        const { terms } = openedSource(id)
        const { [id]: _secure, ...secure } = lib.secure ?? {}
        setOpen(id, null)
        return {
          ...lib, secure,
          terms: { ...lib.terms, [id]: terms },
          sources: lib.sources.map(s => s.id === id ? { ...s, secured: false } : s),
        }
      }),
      add: (content: string, filename: string, url?: string) => change(lib => {
        const id = newSourceId()
        const { source, terms } = importGlossary(content, filename, {
          id, existing: lib.sources, fallbackName: translate.current('autoName.default'),
        })
        if (terms.length === 0) throw new Error(translate.current('sources.error.failedToLoad'))
        const added = url ? { ...source, type: 'url' as const, url } : source
        return { ...lib, sources: [...lib.sources, added], terms: { ...lib.terms, [id]: terms }, activeId: id }
      }),
    }
  }, [])

  const access = useMemo(() => ({
    isLocked: (id: string) => !!library?.sources.find(s => s.id === id)?.secured && !unlocked[id],
    termsOf: (id: string) => unlocked[id]?.terms ?? library?.terms[id] ?? [],
  }), [library, unlocked])

  return (
    <LibraryCtx.Provider value={{ library, loadError, ...actions, ...access }}>
      <View style={{ flex: 1 }} onTouchStart={() => { lastTouch.current = Date.now() }}>{children}</View>
    </LibraryCtx.Provider>
  )
}

// The selected glossary, or every glossary when none is selected.
export function useGlossary() {
  const { library, isLocked, termsOf } = useLibrary()
  return useMemo(() => {
    const sources = library?.sources ?? []
    const active = sources.find(s => s.id === library?.activeId)
    const glossary = (active ? [active] : sources).flatMap(s => termsOf(s.id))
    return { sources, active, glossary, locked: !!active && isLocked(active.id) }
  }, [library, isLocked, termsOf])
}

export function useLibrary(): LibraryValue {
  const value = useContext(LibraryCtx)
  if (!value) throw new Error('useLibrary needs a LibraryProvider')
  return value
}
