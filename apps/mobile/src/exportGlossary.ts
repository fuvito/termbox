import { termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { exportFileName } from '@termbox/core/edit'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'

// Writes the glossary to a temporary file and opens the system share sheet.
export async function exportGlossary(source: GlossarySource, terms: TermEntry[], format: 'csv' | 'json') {
  const file = new File(Paths.cache, exportFileName(source.name, format))
  if (!file.exists) file.create()
  await file.write(format === 'csv' ? termEntriesToCsv(terms) : termEntriesToSourcePackJson(terms, source))
  await Sharing.shareAsync(file.uri, format === 'csv'
    ? { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' }
    : { mimeType: 'application/json', UTI: 'public.json' })
}
