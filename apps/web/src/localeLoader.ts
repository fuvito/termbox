// Loads one built-in language when it is needed, as its own small file (about 3 kB compressed),
// instead of shipping all twelve with the first page. Shared by the app and the embeddable page.

type Loader = () => Promise<{ default: Record<string, string> }>

const LOADERS: Record<string, Loader> = {
  de: () => import('@termbox/core/locales/de'),
  es: () => import('@termbox/core/locales/es'),
  fr: () => import('@termbox/core/locales/fr'),
  ja: () => import('@termbox/core/locales/ja'),
  ko: () => import('@termbox/core/locales/ko'),
  pt: () => import('@termbox/core/locales/pt'),
  rw: () => import('@termbox/core/locales/rw'),
  sw: () => import('@termbox/core/locales/sw'),
  tr: () => import('@termbox/core/locales/tr'),
  vi: () => import('@termbox/core/locales/vi'),
  zh: () => import('@termbox/core/locales/zh'),
}

// The text of a built-in language, or an empty object for English, an unknown code, or when the file
// cannot be fetched (offline, blocked): English is still correct, just not translated.
export async function loadBuiltinStrings(lang: string): Promise<Record<string, string>> {
  const load = LOADERS[lang]
  if (!load) return {}
  try {
    return (await load()).default
  } catch {
    return {}
  }
}
