import { BUILTIN_STRINGS, createT } from '@termbox/core/i18n'
import { getLocales } from 'expo-localization'

const language = getLocales()[0].languageCode ?? 'en'

export const t = createT(BUILTIN_STRINGS[language] ?? BUILTIN_STRINGS.en)
