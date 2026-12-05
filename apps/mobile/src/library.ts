import type { SealedBlob } from '@termbox/core/secure'
import type { GlossarySource, SecureSourceMeta, TermEntry } from '@termbox/core/types'
import { File, Paths } from 'expo-file-system'

export interface Library {
  sources: GlossarySource[]
  terms: Record<string, TermEntry[]>   // keyed by source id; PIN-protected sources have none here
  secure?: Record<string, { meta: SecureSourceMeta; blob: SealedBlob }>
  activeId?: string                    // a source id, or 'all'
  hasDefaults?: boolean                // bundled glossaries have been added
}

export const newSourceId = () => `src-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const libraryFile = () => new File(Paths.document, 'termbox-library.json')

export async function readLibrary(): Promise<Library> {
  const file = libraryFile()
  if (!file.exists) return { sources: [], terms: {} }
  return JSON.parse(await file.text()) as Library
}

export async function writeLibrary(library: Library): Promise<void> {
  const file = libraryFile()
  if (!file.exists) file.create()
  await file.write(JSON.stringify(library))
}
