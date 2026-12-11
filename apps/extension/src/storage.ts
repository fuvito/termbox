import { decryptStr, encryptStr, importDekHex } from '@termbox/core/crypto'
import { repairTermIds } from '@termbox/core/edit'
import type { SealedBlob } from '@termbox/core/secure'
import type { GlossarySource, SecureSourceMeta, TermEntry } from '@termbox/core/types'

const SOURCES_KEY = 'termbox_sources'
const termsKey = (sourceId: string) => `termbox_terms_${sourceId}`
const encTermsKey = (sourceId: string) => `termbox_enc_terms_${sourceId}`
const secMetaKey = (sourceId: string) => `termbox_sec_meta_${sourceId}`
const PREFS_KEY = 'termbox_prefs'

function storageGet<T>(key: string): Promise<T | undefined> {
  return new Promise(resolve => {
    chrome.storage.local.get(key, result => resolve(result[key] as T | undefined))
  })
}

// A failed write (most often: the storage quota is full). The browser reports it through
// chrome.runtime.lastError inside the callback; ignoring it made a failed save look like a success.
export class StorageError extends Error {
  readonly quota: boolean
  constructor(message: string) {
    super(message)
    this.name = 'StorageError'
    this.quota = /quota/i.test(message)
  }
}

function done(resolve: () => void, reject: (e: Error) => void) {
  return () => {
    const err = chrome.runtime?.lastError
    if (err) reject(new StorageError(err.message ?? 'Could not save'))
    else resolve()
  }
}

function storageSet(key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => chrome.storage.local.set({ [key]: value }, done(resolve, reject)))
}

function storageRemove(key: string): Promise<void> {
  return new Promise((resolve, reject) => chrome.storage.local.remove(key, done(resolve, reject)))
}

// chrome.storage.session — persists across popup open/close, cleared on browser restart
// Accessed lazily so tests can stub chrome after module load.
function getSession() {
  return (chrome.storage as unknown as { session: typeof chrome.storage.local }).session
}

function sessionGet<T>(key: string): Promise<T | undefined> {
  return new Promise(resolve => getSession().get(key, result => resolve(result[key] as T | undefined)))
}

function sessionSet(key: string, value: unknown): Promise<void> {
  return new Promise(resolve => getSession().set({ [key]: value }, resolve))
}

function sessionRemove(key: string): Promise<void> {
  return new Promise(resolve => getSession().remove(key, resolve))
}

export async function getSources(): Promise<GlossarySource[]> {
  return (await storageGet<GlossarySource[]>(SOURCES_KEY)) ?? []
}

export async function setSources(sources: GlossarySource[]): Promise<void> {
  await storageSet(SOURCES_KEY, sources)
}

// Terms saved by extension versions before 1.1.0 can share an id; they are repaired here, once, and saved.
export async function getTerms(sourceId: string): Promise<TermEntry[]> {
  const stored = (await storageGet<TermEntry[]>(termsKey(sourceId))) ?? []
  const { terms, changed } = repairTermIds(stored)
  if (changed) await setTerms(sourceId, terms)
  return terms
}

export async function setTerms(sourceId: string, terms: TermEntry[]): Promise<void> {
  await storageSet(termsKey(sourceId), terms)
}

export async function deleteTerms(sourceId: string): Promise<void> {
  await storageRemove(termsKey(sourceId))
}

export async function getActiveSourceId(): Promise<string | 'all' | null> {
  const prefs = await storageGet<{ activeSourceId?: string | 'all' | null }>(PREFS_KEY)
  return prefs?.activeSourceId ?? null
}

// Each change reads the saved choices, changes some and writes them back. Changes are queued one after
// another, so two quick ones (two edits counted, or an edit and the active glossary) cannot overwrite each other.
let prefsQueue: Promise<unknown> = Promise.resolve()
function updatePrefs(change: (prefs: Record<string, unknown>) => Record<string, unknown>): Promise<void> {
  const run = prefsQueue.then(async () => {
    await storageSet(PREFS_KEY, change((await storageGet<Record<string, unknown>>(PREFS_KEY)) ?? {}))
  })
  prefsQueue = run.catch(() => undefined)
  return run
}

export async function setActiveSourceId(id: string | 'all' | null): Promise<void> {
  await updatePrefs(prefs => ({ ...prefs, activeSourceId: id }))
}

// ── Backup reminder ───────────────────────────────────────────────────────────

export interface BackupState {
  lastBackup: string | null    // ISO time of the last backup file made here
  changes: number              // edits to glossaries or terms since then
  dismissedAt: string | null   // "Remind me later"
}

export async function getBackupState(): Promise<BackupState> {
  const p = await storageGet<{ lastBackup?: string; changesSinceBackup?: number; reminderDismissedAt?: string }>(PREFS_KEY)
  return { lastBackup: p?.lastBackup ?? null, changes: p?.changesSinceBackup ?? 0, dismissedAt: p?.reminderDismissedAt ?? null }
}

// One more edit to count toward the reminder. Never fails the edit it belongs to.
export async function countChange(): Promise<void> {
  await updatePrefs(p => ({ ...p, changesSinceBackup: ((p.changesSinceBackup as number | undefined) ?? 0) + 1 })).catch(() => undefined)
}

export async function markBackup(now = new Date()): Promise<void> {
  await updatePrefs(({ reminderDismissedAt: _later, ...p }) => ({ ...p, lastBackup: now.toISOString(), changesSinceBackup: 0 }))
}

export async function dismissReminder(now = new Date()): Promise<void> {
  await updatePrefs(p => ({ ...p, reminderDismissedAt: now.toISOString() }))
}

// ── Secure source meta ────────────────────────────────────────────────────────

export async function getSecureMeta(sourceId: string): Promise<SecureSourceMeta | null> {
  return (await storageGet<SecureSourceMeta>(secMetaKey(sourceId))) ?? null
}

export async function setSecureMeta(meta: SecureSourceMeta): Promise<void> {
  await storageSet(secMetaKey(meta.sourceId), meta)
}

export async function deleteSecureMeta(sourceId: string): Promise<void> {
  await storageRemove(secMetaKey(sourceId))
}

// ── Encrypted terms ───────────────────────────────────────────────────────────

export async function getSecureTerms(sourceId: string, dekHex: string): Promise<TermEntry[]> {
  const blob = await storageGet<{ iv: string; ct: string }>(encTermsKey(sourceId))
  if (!blob) return []
  const dek = await importDekHex(dekHex)
  const json = await decryptStr(dek, blob.iv, blob.ct)
  return repairTermIds(JSON.parse(json) as TermEntry[]).terms // saved with the next change
}

export async function setSecureTerms(sourceId: string, terms: TermEntry[], dekHex: string): Promise<void> {
  const dek = await importDekHex(dekHex)
  const blob = await encryptStr(dek, JSON.stringify(terms))
  await storageSet(encTermsKey(sourceId), blob)
}

// The sealed blob as stored, for backups: the backup never sees the key or the readable terms.
export async function getSecureBlob(sourceId: string): Promise<SealedBlob | null> {
  return (await storageGet<SealedBlob>(encTermsKey(sourceId))) ?? null
}

export async function setSecureBlob(sourceId: string, blob: SealedBlob): Promise<void> {
  await storageSet(encTermsKey(sourceId), blob)
}

export async function deleteEncryptedBlob(sourceId: string): Promise<void> {
  await storageRemove(encTermsKey(sourceId))
}

// ── Session DEK (cleared when browser closes) ─────────────────────────────────

export async function getSessionDek(sourceId: string): Promise<string | null> {
  return (await sessionGet<string>(`termbox_dek_${sourceId}`)) ?? null
}

export async function setSessionDek(sourceId: string, dekHex: string): Promise<void> {
  await sessionSet(`termbox_dek_${sourceId}`, dekHex)
}

export async function clearSessionDek(sourceId: string): Promise<void> {
  await sessionRemove(`termbox_dek_${sourceId}`)
}

// ── Last use (for locking after a while without use) ──────────────────────────
// Kept in session storage next to the keys, so it ends together with them.

export async function touchActivity(): Promise<void> {
  await sessionSet('termbox_last_used', Date.now())
}

export async function getLastActivity(): Promise<number | null> {
  return (await sessionGet<number>('termbox_last_used')) ?? null
}

// Loads terms for the active source, or merges all sources if activeId === 'all'.
// Falls back to the first source if activeId is null.
async function termsForSource(s: GlossarySource): Promise<TermEntry[]> {
  if (s.secured) {
    const dek = await getSessionDek(s.id)
    if (!dek) return []
    return getSecureTerms(s.id, dek)
  }
  return getTerms(s.id)
}

export async function loadGlossary(
  sources: GlossarySource[],
  activeId: string | 'all' | null,
): Promise<TermEntry[]> {
  if (sources.length === 0) return []
  if (activeId === 'all') {
    const all = await Promise.all(sources.map(termsForSource))
    return all.flat()
  }
  const src = sources.find(s => s.id === activeId) ?? sources[0]
  if (!src) return []
  return termsForSource(src)
}
