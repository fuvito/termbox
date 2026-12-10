// Language names, codes and language pack parsing: no translations in here, so a screen that only
// lists the languages does not load all of them (see i18n.ts for the bundled translations).

export type Locale = string

export const BUILTIN_LOCALES: readonly string[] = ['en', 'de', 'es', 'fr', 'ja', 'ko', 'pt', 'rw', 'sw', 'tr', 'vi', 'zh']
export const BUILTIN_NAMES: Record<string, string> = {
  en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français',
  ja: '日本語', ko: '한국어', pt: 'Português', rw: 'Kinyarwanda',
  sw: 'Kiswahili', tr: 'Türkçe', vi: 'Tiếng Việt', zh: '中文',
}

export type Strings = Record<string, string>

// Custom packs are always exactly 3 chars (uppercase letters/digits, padded with #).
// Built-in codes are 2 chars — no namespace collision by design.
export function normalizeLangCode(input: string): string {
  const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (!clean) return '???'
  return clean.slice(0, 3).padEnd(3, '#')
}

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

