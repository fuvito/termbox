import en from '@termbox/core/locales/en'
import { createTranslator } from '@termbox/core/translate'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { I18nContext } from './i18n'
import { loadBuiltinStrings } from './localeLoader'
import type { LangPacks } from './storage/store'
import { WEB_STRINGS } from './strings'

// The same translations as the extension and the app (packages/core/src/locales), plus any language
// packs the person installed. Text a language does not have falls back to English. English ships
// with the page; any other built-in language is fetched when it is chosen (src/localeLoader.ts).
const ENGLISH = { ...WEB_STRINGS, ...en }

export function I18nProvider({ locale = 'en', packs, children }: { locale?: string; packs?: LangPacks; children: ReactNode }) {
  const pack = packs?.[locale]
  const [loaded, setLoaded] = useState<{ locale: string; strings: Record<string, string> } | null>(null)
  useEffect(() => {
    if (pack || locale === 'en') return
    let current = true
    void loadBuiltinStrings(locale).then(strings => {
      if (current) setLoaded({ locale, strings })
    })
    return () => {
      current = false
    }
  }, [locale, pack])
  const t = useMemo(() => {
    const own = pack ?? (loaded?.locale === locale ? loaded.strings : {})
    return createTranslator({ ...ENGLISH, ...own }, ENGLISH, locale)
  }, [locale, pack, loaded])
  return <I18nContext.Provider value={t}>{children}</I18nContext.Provider>
}
