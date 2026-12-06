import { uniqueName } from './import'
import type { SealedBlob } from './secure'
import type { GlossarySource, SecureSourceMeta, TermEntry } from './types'

// What a backup holds: everything a person has added, without view choices.
export interface BackupLibrary {
  sources: GlossarySource[]
  terms: Record<string, TermEntry[]>    // protected sources have none here
  secure?: Record<string, { meta: SecureSourceMeta; blob: SealedBlob }>
}

export const BACKUP_FORMAT = 'termbox-backup'

export class BackupError extends Error {}

export function backupFileName(date: Date): string {
  return `termbox-backup-${date.toISOString().slice(0, 10)}.json`
}

export function createBackup(library: BackupLibrary, now = new Date()): string {
  const { sources, terms, secure } = library
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: now.toISOString(), sources, terms, secure: secure ?? {} })
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, fallback: string | null = null) => typeof v === 'string' ? v : fallback
const bad = (): never => { throw new BackupError('not a TermBox backup') }

function sealed(v: unknown): SealedBlob {
  if (!isRecord(v) || typeof v.iv !== 'string' || typeof v.ct !== 'string') return bad()
  return { iv: v.iv, ct: v.ct }
}

function term(v: unknown, sourceId: string, index: number): TermEntry {
  if (!isRecord(v) || typeof v.term !== 'string' || typeof v.definition !== 'string') return bad()
  return {
    id: text(v.id) ?? `${sourceId}_${index}`,
    term: v.term, definition: v.definition,
    fullForm: text(v.fullForm), domain: text(v.domain), sourceReference: text(v.sourceReference),
    aliases: Array.isArray(v.aliases) ? v.aliases.filter((a): a is string => typeof a === 'string') : [],
    sourceId,
  }
}

// Reads and checks a backup file. Throws BackupError for anything else.
export function parseBackup(content: string): BackupLibrary {
  let data: unknown
  try {
    data = JSON.parse(content)
  } catch {
    return bad()
  }
  if (!isRecord(data) || data.format !== BACKUP_FORMAT || data.version !== 1 || !Array.isArray(data.sources)) return bad()
  const termsById = isRecord(data.terms) ? data.terms : {}
  const secureById = isRecord(data.secure) ? data.secure : {}
  const library: BackupLibrary = { sources: [], terms: {}, secure: {} }

  for (const raw of data.sources) {
    if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id || typeof raw.name !== 'string') return bad()
    const id = raw.id
    const base: GlossarySource = {
      id, name: raw.name,
      type: raw.type === 'url' ? 'url' : 'file', url: raw.type === 'url' ? text(raw.url) : null,
      termCount: 0, lastLoaded: text(raw.lastLoaded) ?? new Date().toISOString(), autoRefresh: false, secured: raw.secured === true,
      author: text(raw.author), authorUrl: text(raw.authorUrl),
    }
    if (base.secured) {
      const entry = secureById[id]
      if (!isRecord(entry) || !isRecord(entry.meta)) return bad()
      const m = entry.meta
      if (![m.pinSalt, m.recoverySalt, m.recoveryKeyHash].every(v => typeof v === 'string')) return bad()
      library.secure = {
        ...library.secure,
        [id]: {
          meta: {
            sourceId: id, pinSalt: m.pinSalt as string, pinEncDek: sealed(m.pinEncDek),
            recoverySalt: m.recoverySalt as string, recoveryEncDek: sealed(m.recoveryEncDek),
            recoveryKeyHash: m.recoveryKeyHash as string,
          },
          blob: sealed(entry.blob),
        },
      }
      library.sources.push({ ...base, termCount: typeof raw.termCount === 'number' ? raw.termCount : 0 })
    } else {
      const list = termsById[id]
      if (!Array.isArray(list)) return bad()
      const terms = list.map((t, i) => term(t, id, i))
      library.terms[id] = terms
      library.sources.push({ ...base, termCount: terms.length })
    }
  }
  return library
}

// Adds what the backup has and the library lacks. Nothing existing is changed.
export function mergeBackup(current: BackupLibrary, backup: BackupLibrary): { library: BackupLibrary; added: number; skipped: number } {
  const sources = [...current.sources]
  const terms = { ...current.terms }
  const secure = { ...current.secure }
  let added = 0
  let skipped = 0
  for (const source of backup.sources) {
    // the same id, or a glossary of the same name and size (such as one bundled with the app)
    const here = sources.some(s => s.id === source.id
      || (!source.secured && !s.secured && s.name === source.name && s.termCount === source.termCount))
    if (here) {
      skipped++
      continue
    }
    sources.push({ ...source, name: uniqueName(source.name, sources) })
    if (source.secured) secure[source.id] = (backup.secure as NonNullable<BackupLibrary['secure']>)[source.id]
    else terms[source.id] = backup.terms[source.id]
    added++
  }
  return { library: { sources, terms, secure }, added, skipped }
}
