import { termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { backupFileName } from '@termbox/core/backup'
import { exportFileName } from '@termbox/core/edit'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { Directory, File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

const exportsFolder = () => new Directory(Paths.cache, 'exports')

// Exports are plain text, so they are removed on app start and when a source is locked.
export function clearExports() {
  const folder = exportsFolder()
  if (folder.exists) folder.delete()
}

// Writes the glossary to a temporary file and opens the system share sheet.
export async function exportGlossary(source: GlossarySource, terms: TermEntry[], format: 'csv' | 'json') {
  const folder = exportsFolder()
  if (!folder.exists) folder.create()
  const file = new File(folder, exportFileName(source.name, format))
  if (!file.exists) file.create()
  await file.write(format === 'csv' ? termEntriesToCsv(terms) : termEntriesToSourcePackJson(terms, source))
  await Sharing.shareAsync(file.uri, format === 'csv'
    ? { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' }
    : { mimeType: 'application/json', UTI: 'public.json' })
}

// Writes a whole-library backup and opens the system share sheet.
export async function exportBackup(content: string) {
  const folder = exportsFolder()
  if (!folder.exists) folder.create()
  const file = new File(folder, backupFileName(new Date()))
  if (!file.exists) file.create()
  await file.write(content)
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' })
}
