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

export type Locale = string

export const BUILTIN_LOCALES: readonly string[] = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'pt', 'rw', 'sw', 'tr', 'vi', 'zh']
export const BUILTIN_NAMES: Record<string, string> = {
  en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français',
  ja: '日本語', ko: '한국어', pt: 'Português', rw: 'Kinyarwanda',
  sw: 'Kiswahili', tr: 'Türkçe', vi: 'Tiếng Việt', zh: '中文',
}

export type Strings = Record<string, string>

export const BUILTIN_STRINGS: Record<string, Strings> = {
  en: en as Strings, de: de as Strings, es: es as Strings, fr: fr as Strings,
  ja: ja as Strings, ko: ko as Strings, pt: pt as Strings, rw: rw as Strings,
  sw: sw as Strings, tr: tr as Strings, vi: vi as Strings, zh: zh as Strings,
}

// Custom packs are always exactly 3 chars (uppercase letters/digits, padded with #).
// Built-in codes are 2 chars — no namespace collision by design.
export function normalizeLangCode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!clean) return '???'
  return clean.slice(0, 3).padEnd(3, '#')
}

export type TFunc = (key: string, vars?: Record<string, string | number>) => string

// Reads a language pack file. Only text entries are kept.
export function parseLanguagePack(text: string): { strings: Strings; suggestedCode: string } {
  const parsed = JSON.parse(text) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || 'terms' in parsed) {
    throw new Error('Not a language pack')
  }
  const strings = Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === 'string')) as Strings
  if (Object.keys(strings).length === 0) throw new Error('Not a language pack')
  return { strings, suggestedCode: strings._name ? normalizeLangCode(strings._name) : '' }
}

export function createT(strings: Strings): TFunc {
  const fallback = BUILTIN_STRINGS.en
  return (key, vars) => {
    const template = strings[key] ?? fallback[key] ?? key
    if (!vars) return template
    return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`))
  }
}
