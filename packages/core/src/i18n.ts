import type { Strings } from './languages'
import de from './locales/de'
import en from './locales/en'
import es from './locales/es'
import fr from './locales/fr'
import ja from './locales/ja'
import ko from './locales/ko'
import pt from './locales/pt'
import rw from './locales/rw'
import sw from './locales/sw'
import tr from './locales/tr'
import vi from './locales/vi'
import zh from './locales/zh'
import { createTranslator, type TFunc } from './translate'

export type { Locale, Strings } from './languages'
export { BUILTIN_LOCALES, BUILTIN_NAMES, normalizeLangCode, parseLanguagePack } from './languages'

export const BUILTIN_STRINGS: Record<string, Strings> = {
  en: en as Strings, de: de as Strings, es: es as Strings, fr: fr as Strings,
  ja: ja as Strings, ko: ko as Strings, pt: pt as Strings, rw: rw as Strings,
  sw: sw as Strings, tr: tr as Strings, vi: vi as Strings, zh: zh as Strings,
}

export type { TFunc } from './translate'

export function createT(strings: Strings, locale = 'en'): TFunc {
  return createTranslator(strings, BUILTIN_STRINGS.en, locale)
}
