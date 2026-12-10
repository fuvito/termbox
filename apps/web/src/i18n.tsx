import { plainLabel } from '@termbox/core/labels'
import en from '@termbox/core/locales/en'
import { createTranslator, type TFunc } from '@termbox/core/translate'
import { createContext, useContext } from 'react'
import { WEB_STRINGS } from './strings'

// Reading translations (the part every page needs). The provider that holds all languages is in
// I18nProvider.tsx, so the embeddable page can leave the other languages out.
const ENGLISH_STRINGS: Record<string, string> = { ...WEB_STRINGS, ...en }

export const ENGLISH: TFunc = createTranslator(ENGLISH_STRINGS, en)
export const I18nContext = createContext<TFunc>(ENGLISH)
export const useT = () => useContext(I18nContext)

// Some shared labels start with a symbol ("✏ Edit", "✓ Copied"). Buttons here have real icons.
export const plain = plainLabel
