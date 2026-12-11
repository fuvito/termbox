import type { TermDraft } from '@termbox/core/edit'
import { DEFAULT_IDLE_LOCK, idleExpired } from '@termbox/core/idle'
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
  readTerms,
  removeSource,
  restoreFromBackup,
  saveTerm,
  saveTerms,
} from './library'
import {
  addProtection,
  checkRecoveryKey,
  lockNow,
  removeProtection,
  resetPin,
  unlock,
  unlockedIds,
} from './protection'
import { store } from './storage/browser'

export class AlreadyHaveError extends Error {
  constructor(readonly source: GlossarySource) {
    super('already have this glossary')
  }
}

export interface PinActions {
  add: (id: string, pin: string, recoveryKey: string) => Promise<void>
  unlock: (id: string, pin: string) => Promise<boolean>
  checkRecovery: (id: string, recoveryKey: string) => Promise<boolean>
  resetPin: (id: string, recoveryKey: string, newPin: string) => Promise<void>
  lock: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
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
  saveTerms: (sourceId: string, drafts: TermDraft[]) => Promise<void>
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
export function useLibrary(onChange?: () => void, autoLock = DEFAULT_IDLE_LOCK) {
  const [library, setLibrary] = useState<Library | null>(null)
  const [terms, setTerms] = useState<TermEntry[]>([])
  const [unlocked, setUnlocked] = useState<string[]>([])
  const [failed, setFailed] = useState(false)
  const latest: RefObject<Library | null> = useRef(null)
  latest.current = library
  const changed = useRef(onChange)
  changed.current = onChange
  const touch = () => changed.current?.() // counts toward the backup reminder

  useEffect(() => {
    boot().then(async lib => {
      setUnlocked(await unlockedIds(store, lib))
      setLibrary(lib)
    }, () => setFailed(true))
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
      touch()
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
      touch()
      return source
    },
    async create(name, fallbackName) {
      const { library: next, source } = await createEmpty(store, current(), name, fallbackName)
      setLibrary(next)
      touch()
      return source
    },
    async remove(id) {
      setLibrary(await removeSource(store, current(), id))
      touch()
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
          touch()
        },
      }
    },
    async saveTerm(sourceId, draft, termId) {
      const { library: next, term } = await saveTerm(store, current(), sourceId, draft, termId)
      setLibrary(next)
      touch()
      return term
    },
    async saveTerms(sourceId, drafts) {
      setLibrary(await saveTerms(store, current(), sourceId, drafts))
      touch()
    },
    async deleteTerm(sourceId, termId) {
      setLibrary(await deleteTerm(store, current(), sourceId, termId))
      touch()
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
      const f = exportFile(source, await readTerms(store, source), format)
      saveFile(f.filename, f.mime, f.text)
    },
  }

  // Protected glossaries lock again after a time without use. A tab that was hidden counts as
  // unused, so the check also runs when the person comes back.
  // refresh and current only read refs and setters, so they are not dependencies.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    if (autoLock < 0 || unlocked.length === 0) return
    let last = Date.now()
    const seen = () => {
      last = Date.now()
    }
    const check = () => {
      if (!idleExpired(last, Date.now(), autoLock)) return
      void Promise.all(unlocked.map(id => lockNow(store, id))).then(() => refresh(current()))
    }
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    for (const e of events) window.addEventListener(e, seen, { passive: true })
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 15_000)
    return () => {
      for (const e of events) window.removeEventListener(e, seen)
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }, [autoLock, unlocked])

  // Changing the lock state reloads the terms, because they are only readable while unlocked.
  const refresh = async (next: Library) => {
    setUnlocked(await unlockedIds(store, next))
    setLibrary({ ...next })
  }
  const pin: PinActions = {
    async add(id, pinValue, recoveryKey) {
      await refresh(await addProtection(store, current(), id, pinValue, recoveryKey))
    },
    async unlock(id, pinValue) {
      const ok = await unlock(store, id, pinValue)
      if (ok) await refresh(current())
      return ok
    },
    checkRecovery: (id, recoveryKey) => checkRecoveryKey(store, id, recoveryKey),
    async resetPin(id, recoveryKey, newPin) {
      await resetPin(store, id, recoveryKey, newPin)
      await refresh(current())
    },
    async lock(id) {
      await lockNow(store, id)
      await refresh(current())
    },
    async remove(id) {
      await refresh(await removeProtection(store, current(), id))
    },
  }

  return { library, terms, unlocked, failed, actions, pin }
}
