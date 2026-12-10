import { BUILTIN_STRINGS, createT, type TFunc } from '@termbox/core/i18n'
import { plainLabel } from '@termbox/core/labels'
import { type ReactNode, createContext, useContext, useMemo } from 'react'
import { WEB_STRINGS } from './strings'

// The same translations as the extension and the app (packages/core/src/locales). English for now;
// the language switcher comes with Settings.
const withWeb = (locale: string) => ({ ...WEB_STRINGS, ...(BUILTIN_STRINGS[locale] ?? BUILTIN_STRINGS.en) })
const ENGLISH = createT(withWeb('en'))

const Ctx = createContext<TFunc>(ENGLISH)

export function I18nProvider({ locale = 'en', children }: { locale?: string; children: ReactNode }) {
  const t = useMemo(() => createT(withWeb(locale)), [locale])
  return <Ctx.Provider value={t}>{children}</Ctx.Provider>
}

export const useT = () => useContext(Ctx)

// Some shared labels start with a symbol ("✏ Edit", "✓ Copied"). Buttons here have real icons.
export const plain = plainLabel
