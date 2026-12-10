import en from '@termbox/core/locales/en'
import { createTranslator, type TFunc } from '@termbox/core/translate'
import { WEB_STRINGS } from '../strings'

// The embeddable page loads only the language it shows (a few kB), not all twelve.
export const EMBED_LANGUAGES = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'pt', 'rw', 'sw', 'tr', 'vi', 'zh']

const LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  de: () => import('@termbox/core/locales/de'),
  es: () => import('@termbox/core/locales/es'),
  fr: () => import('@termbox/core/locales/fr'),
  ja: () => import('@termbox/core/locales/ja'),
  ko: () => import('@termbox/core/locales/ko'),
  pt: () => import('@termbox/core/locales/pt'),
  rw: () => import('@termbox/core/locales/rw'),
  sw: () => import('@termbox/core/locales/sw'),
  tr: () => import('@termbox/core/locales/tr'),
  vi: () => import('@termbox/core/locales/vi'),
  zh: () => import('@termbox/core/locales/zh'),
}

export async function loadEmbedT(lang: string): Promise<TFunc> {
  const load = LOADERS[lang]
  let own: Record<string, string> = {}
  try {
    if (load) own = (await load()).default
  } catch {
    // offline or blocked: English is still correct, just not translated
  }
  return createTranslator({ ...WEB_STRINGS, ...en, ...own }, { ...WEB_STRINGS, ...en })
}
