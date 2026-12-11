import type { Locale, Strings, TFunc } from '@termbox/core/i18n'
import { BUILTIN_LOCALES, BUILTIN_STRINGS, createT } from '@termbox/core/i18n'
import { createContext, useContext } from 'react'

export type { Locale, TFunc } from '@termbox/core/i18n'
export { BUILTIN_LOCALES, BUILTIN_NAMES, normalizeLangCode } from '@termbox/core/i18n'

const CUSTOM_CODES_KEY = 'pref_custom_lang_codes'
const packKey = (code: string) => `lang_pack_${code}`

export function getCustomLangCodes(): string[] {
  try {
    const s = localStorage.getItem(CUSTOM_CODES_KEY)
    return s ? (JSON.parse(s) as string[]) : []
  } catch { return [] }
}

export function getCustomStrings(code: string): Strings | null {
  try {
    const s = localStorage.getItem(packKey(code))
    return s ? (JSON.parse(s) as Strings) : null
  } catch { return null }
}

export function saveCustomPack(code: string, strings: Strings): void {
  const codes = getCustomLangCodes()
  if (!codes.includes(code)) {
    localStorage.setItem(CUSTOM_CODES_KEY, JSON.stringify([...codes, code]))
  }
  localStorage.setItem(packKey(code), JSON.stringify(strings))
}

export function removeCustomPack(code: string): void {
  const codes = getCustomLangCodes().filter(c => c !== code)
  localStorage.setItem(CUSTOM_CODES_KEY, JSON.stringify(codes))
  localStorage.removeItem(packKey(code))
}

export function getAllLocales(): string[] {
  return [...BUILTIN_LOCALES, ...getCustomLangCodes()]
}

export function makeT(locale: Locale): TFunc {
  return createT(BUILTIN_STRINGS[locale] ?? getCustomStrings(locale) ?? {}, locale)
}

interface LocaleCtxValue {
  locale: Locale
  setLocale: (l: Locale) => void
  t: TFunc
}

export const LocaleCtx = createContext<LocaleCtxValue>({
  locale: 'en',
  setLocale: () => {},
  t: makeT('en'),
})

export function useLocale(): LocaleCtxValue {
  return useContext(LocaleCtx)
}
