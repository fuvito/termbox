import en from '@termbox/core/locales/en'
import { createTranslator, type TFunc } from '@termbox/core/translate'
import { loadBuiltinStrings } from '../localeLoader'
import { WEB_STRINGS } from '../strings'

// The embeddable page loads only the language it shows (a few kB), not all twelve.
export const EMBED_LANGUAGES = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'pt', 'rw', 'sw', 'tr', 'vi', 'zh']

export async function loadEmbedT(lang: string): Promise<TFunc> {
  const own = await loadBuiltinStrings(lang)
  return createTranslator({ ...WEB_STRINGS, ...en, ...own }, { ...WEB_STRINGS, ...en }, lang)
}
