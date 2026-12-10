import { BUILTIN_STRINGS, createT } from '@termbox/core/i18n'
import { type ReactNode, useMemo } from 'react'
import { I18nContext } from './i18n'
import type { LangPacks } from './storage/store'
import { WEB_STRINGS } from './strings'

// The same translations as the extension and the app (packages/core/src/locales), plus any language
// packs the person installed. Text a language does not have falls back to English.
// Not used by the embeddable page, which loads only the one language it needs (src/embed/locale.ts).
const withWeb = (locale: string, packs: LangPacks = {}) => ({
  ...WEB_STRINGS,
  ...BUILTIN_STRINGS.en,
  ...(packs[locale] ?? BUILTIN_STRINGS[locale] ?? {}),
})

export function I18nProvider({ locale = 'en', packs, children }: { locale?: string; packs?: LangPacks; children: ReactNode }) {
  const t = useMemo(() => createT(withWeb(locale, packs)), [locale, packs])
  return <I18nContext.Provider value={t}>{children}</I18nContext.Provider>
}
