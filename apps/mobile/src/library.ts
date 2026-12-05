import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { File, Paths } from 'expo-file-system'

export interface Library {
  sources: GlossarySource[]
  terms: Record<string, TermEntry[]>   // keyed by source id
}

const libraryFile = () => new File(Paths.document, 'termbox-library.json')

export async function loadLibrary(): Promise<Library> {
  const file = libraryFile()
  if (!file.exists) return { sources: [], terms: {} }
  return JSON.parse(await file.text()) as Library
}

export async function saveLibrary(library: Library): Promise<void> {
  const file = libraryFile()
  if (!file.exists) file.create()
  await file.write(JSON.stringify(library))
}
