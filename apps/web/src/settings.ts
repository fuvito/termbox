import { BUILTIN_LOCALES } from '@termbox/core/languages'
import type { LangPacks, Prefs } from './storage/store'
import type { ThemeMode } from './theme'

export type ThemePref = NonNullable<Prefs['theme']>
export type TextSize = NonNullable<Prefs['textSize']>

export const TEXT_SIZES: Record<TextSize, number> = { small: 90, normal: 100, large: 115, xlarge: 130 }

export const resolveTheme = (pref: ThemePref, systemDark: boolean): ThemeMode =>
  pref === 'system' ? (systemDark ? 'dark' : 'light') : pref

// Everything is sized in rem, so changing the root size scales the whole page.
export function applyTextSize(size: TextSize, root: HTMLElement = document.documentElement): void {
  root.style.fontSize = `${TEXT_SIZES[size]}%`
}

export const isBuiltinLocale = (code: string) => BUILTIN_LOCALES.includes(code)

// A saved locale that no longer exists (a removed pack) falls back to English.
export const knownLocale = (code: string | undefined, packs: LangPacks): string =>
  code && (isBuiltinLocale(code) || code in packs) ? code : 'en'

export function withPack(packs: LangPacks, code: string, strings: Record<string, string>): LangPacks {
  return { ...packs, [code]: strings }
}

export function withoutPack(packs: LangPacks, code: string): LangPacks {
  const { [code]: _gone, ...rest } = packs
  return rest
}
