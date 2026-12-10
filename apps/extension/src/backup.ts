import { type BackupLibrary, BACKUP_FORMAT, backupFileName, createBackup, mergeBackup, parseBackup } from '@termbox/core/backup'
import {
  getSecureBlob, getSecureMeta, getSources, getTerms, setSecureBlob, setSecureMeta, setSources, setTerms, deleteTerms, deleteEncryptedBlob, deleteSecureMeta,
} from './storage'

// The whole library as a backup file (the same file the web and iPhone apps make and read).
// Protected glossaries go in as they are stored: encrypted, with their PIN data.
async function gather(): Promise<BackupLibrary> {
  const sources = await getSources()
  const terms: BackupLibrary['terms'] = {}
  const secure: NonNullable<BackupLibrary['secure']> = {}
  for (const s of sources) {
    if (s.secured) {
      const [meta, blob] = await Promise.all([getSecureMeta(s.id), getSecureBlob(s.id)])
      if (meta && blob) secure[s.id] = { meta, blob }
    } else {
      terms[s.id] = await getTerms(s.id)
    }
  }
  return { sources, terms, secure }
}

export async function makeBackup(now = new Date()): Promise<{ filename: string; text: string }> {
  return { filename: backupFileName(now), text: createBackup(await gather(), now) }
}

// True when the text is a TermBox backup rather than a CSV or a glossary file.
export function looksLikeBackup(content: string): boolean {
  if (!content.trimStart().startsWith('{')) return false
  try { return (JSON.parse(content) as { format?: unknown }).format === BACKUP_FORMAT } catch { return false }
}

// Adds the glossaries of a backup that are not here yet; nothing that exists changes.
// Throws BackupError when the file is not a backup, StorageError when storage is full (nothing is listed then
// that has no terms: the data goes in first, the list last).
export async function restoreFromBackup(content: string): Promise<{ added: number; skipped: number }> {
  const incoming = parseBackup(content)
  const current = await gather()
  const merged = mergeBackup(current, incoming)
  const known = new Set(current.sources.map(s => s.id))
  const written: string[] = []
  try {
    for (const s of merged.library.sources) {
      if (known.has(s.id)) continue
      const sealed = merged.library.secure?.[s.id]
      if (s.secured && sealed) {
        await setSecureMeta(sealed.meta)
        await setSecureBlob(s.id, sealed.blob)
      } else {
        await setTerms(s.id, merged.library.terms[s.id] ?? [])
      }
      written.push(s.id)
    }
    await setSources(merged.library.sources)
  } catch (err) {
    await Promise.all(written.map(async id => {
      await deleteTerms(id).catch(() => {})
      await deleteEncryptedBlob(id).catch(() => {})
      await deleteSecureMeta(id).catch(() => {})
    }))
    throw err
  }
  return { added: merged.added, skipped: merged.skipped }
}
