import { BUILTIN_STRINGS, createT, type TFunc } from '@termbox/core/i18n'
import { plainLabel } from '@termbox/core/labels'
import { createContext, type ReactNode, useContext, useMemo } from 'react'
import type { LangPacks } from './storage/store'
import { WEB_STRINGS } from './strings'

// The same translations as the extension and the app (packages/core/src/locales), plus any language
// packs the person installed. Text a language does not have falls back to English.
const withWeb = (locale: string, packs: LangPacks = {}) => ({
  ...WEB_STRINGS,
  ...BUILTIN_STRINGS.en,
  ...(packs[locale] ?? BUILTIN_STRINGS[locale] ?? {}),
})
const ENGLISH = createT(withWeb('en'))

const Ctx = createContext<TFunc>(ENGLISH)

export function I18nProvider({ locale = 'en', packs, children }: { locale?: string; packs?: LangPacks; children: ReactNode }) {
  const t = useMemo(() => createT(withWeb(locale, packs)), [locale, packs])
  return <Ctx.Provider value={t}>{children}</Ctx.Provider>
}

export const useT = () => useContext(Ctx)

// Some shared labels start with a symbol ("✏ Edit", "✓ Copied"). Buttons here have real icons.
export const plain = plainLabel
