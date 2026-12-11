import { decryptStr, encryptStr, importDekHex } from '@termbox/core/crypto'
import type { SealedBlob } from '@termbox/core/secure'
import type { GlossarySource, SecureSourceMeta, TermEntry } from '@termbox/core/types'
import type { KeyValueStore } from './kv'

// The same functions and the same key names as apps/extension/src/storage.ts, on top of a
// KeyValueStore instead of chrome.storage, so the two behave the same.

const SOURCES_KEY = 'termbox_sources'
const termsKey = (sourceId: string) => `termbox_terms_${sourceId}`
const encTermsKey = (sourceId: string) => `termbox_enc_terms_${sourceId}`
const secMetaKey = (sourceId: string) => `termbox_sec_meta_${sourceId}`
const dekKey = (sourceId: string) => `termbox_dek_${sourceId}`
const PREFS_KEY = 'termbox_prefs'
const LANGPACKS_KEY = 'termbox_langpacks'

export interface Prefs {
  activeSourceId?: string | 'all' | null
  // Set once the bundled glossaries have been added, so ones the user deletes stay deleted.
  hasDefaults?: boolean
  // Display and language choices, kept between visits (the Settings screen).
  theme?: 'system' | 'light' | 'dark'
  textSize?: 'small' | 'normal' | 'large' | 'xlarge'
  locale?: string
  welcomeSeen?: boolean // the first-visit welcome was dismissed
  changesSinceBackup?: number // edits to glossaries or terms since the last backup
  reminderDismissedAt?: string // "Remind me later" on the backup reminder
  autoLock?: number // minutes without use before protected glossaries lock; -1 never (default 15)
  copyOnOpen?: boolean // opening a result also copies its definition (default on)
  lastBackup?: string // when the last backup file was made (ISO time)
}

export type LangPacks = Record<string, Record<string, string>>

export const newSourceId = () => `src-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function createStore(local: KeyValueStore, session: KeyValueStore) {
  async function getPrefs(): Promise<Prefs> {
    return (await local.get<Prefs>(PREFS_KEY)) ?? {}
  }
  // Each save reads the stored choices, changes some and writes them back. Saves are queued one
  // after another, so two quick changes (text size, then theme) cannot overwrite each other.
  let queue: Promise<unknown> = Promise.resolve()
  function setPrefs(patch: Prefs): Promise<void> {
    const run = queue.then(async () => local.set(PREFS_KEY, { ...(await getPrefs()), ...patch }))
    queue = run.catch(() => undefined)
    return run
  }

  async function getSecureTerms(sourceId: string, dekHex: string): Promise<TermEntry[]> {
    const blob = await local.get<{ iv: string; ct: string }>(encTermsKey(sourceId))
    if (!blob) return []
    const dek = await importDekHex(dekHex)
    return JSON.parse(await decryptStr(dek, blob.iv, blob.ct)) as TermEntry[]
  }

  async function getTerms(sourceId: string): Promise<TermEntry[]> {
    return (await local.get<TermEntry[]>(termsKey(sourceId))) ?? []
  }

  async function getSessionDek(sourceId: string): Promise<string | null> {
    return (await session.get<string>(dekKey(sourceId))) ?? null
  }

  async function termsForSource(s: GlossarySource): Promise<TermEntry[]> {
    if (s.secured) {
      const dek = await getSessionDek(s.id)
      return dek ? getSecureTerms(s.id, dek) : []
    }
    return getTerms(s.id)
  }

  return {
    getPrefs,
    setPrefs,
    getLangPacks: async (): Promise<LangPacks> => (await local.get<LangPacks>(LANGPACKS_KEY)) ?? {},
    setLangPacks: (packs: LangPacks) => local.set(LANGPACKS_KEY, packs),

    getSources: async (): Promise<GlossarySource[]> => (await local.get<GlossarySource[]>(SOURCES_KEY)) ?? [],
    setSources: (sources: GlossarySource[]) => local.set(SOURCES_KEY, sources),

    getTerms,
    setTerms: (sourceId: string, terms: TermEntry[]) => local.set(termsKey(sourceId), terms),
    deleteTerms: (sourceId: string) => local.remove(termsKey(sourceId)),

    getActiveSourceId: async (): Promise<string | 'all' | null> => (await getPrefs()).activeSourceId ?? null,
    setActiveSourceId: (id: string | 'all' | null) => setPrefs({ activeSourceId: id }),

    getSecureMeta: async (sourceId: string): Promise<SecureSourceMeta | null> =>
      (await local.get<SecureSourceMeta>(secMetaKey(sourceId))) ?? null,
    setSecureMeta: (meta: SecureSourceMeta) => local.set(secMetaKey(meta.sourceId), meta),
    deleteSecureMeta: (sourceId: string) => local.remove(secMetaKey(sourceId)),

    getSecureTerms,
    setSecureTerms: async (sourceId: string, terms: TermEntry[], dekHex: string): Promise<void> => {
      const dek = await importDekHex(dekHex)
      await local.set(encTermsKey(sourceId), await encryptStr(dek, JSON.stringify(terms)))
    },
    // The encrypted terms exactly as stored (for backups); they are never opened here.
    getSecureBlob: async (sourceId: string): Promise<SealedBlob | null> =>
      (await local.get<SealedBlob>(encTermsKey(sourceId))) ?? null,
    setSecureBlob: (sourceId: string, blob: SealedBlob) => local.set(encTermsKey(sourceId), blob),
    deleteEncryptedBlob: (sourceId: string) => local.remove(encTermsKey(sourceId)),

    getSessionDek,
    setSessionDek: (sourceId: string, dekHex: string) => session.set(dekKey(sourceId), dekHex),
    clearSessionDek: (sourceId: string) => session.remove(dekKey(sourceId)),

    // Terms for the active source, or all sources merged when activeId is 'all'.
    // Falls back to the first source if activeId is null or unknown.
    loadGlossary: async (sources: GlossarySource[], activeId: string | 'all' | null): Promise<TermEntry[]> => {
      if (sources.length === 0) return []
      if (activeId === 'all') return (await Promise.all(sources.map(termsForSource))).flat()
      const src = sources.find(s => s.id === activeId) ?? sources[0]
      return src ? termsForSource(src) : []
    },
  }
}

export type Store = ReturnType<typeof createStore>
