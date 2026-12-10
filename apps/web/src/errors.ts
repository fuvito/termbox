import type { TFunc } from '@termbox/core/i18n'
import { LinkError } from '@termbox/core/link'

// The browser refuses to save because the device or the site's share of it is full.
export const isStorageFull = (e: unknown): boolean =>
  typeof e === 'object' && e !== null && (e as { name?: string }).name === 'QuotaExceededError'

// What to tell the person when adding a glossary fails. A web page cannot read every address (the
// site has to allow it), so a failed download points to "Add from file".
export function describeImportError(t: TFunc, e: unknown, fileName?: string): string {
  if (isStorageFull(e)) return t('storage.full')
  if (e instanceof LinkError) {
    if (fileName && e.key === 'import.error.notGlossary') return t('import.error.file', { name: fileName })
    return t(e.key === 'import.error.download' ? 'import.error.downloadWeb' : e.key)
  }
  return fileName ? t('import.error.file', { name: fileName }) : t('import.error.download')
}
