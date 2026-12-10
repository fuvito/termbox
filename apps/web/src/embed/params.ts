// The address of the embedded page: /termbox/web/embed.html?src=<https address>&theme=light|dark|auto&lang=en&view=search|browse
// Everything here comes from the publisher's page, so it is checked before use.

export interface EmbedParams {
  src: string | null // the glossary address; checked again when it is downloaded (https only)
  theme: 'light' | 'dark' | 'auto'
  lang: string // one of the built-in languages
  view: 'search' | 'browse' // what is shown first
}

export function parseEmbedParams(search: string, languages: string[]): EmbedParams {
  const q = new URLSearchParams(search)
  const theme = q.get('theme')
  const lang = q.get('lang')?.toLowerCase() ?? ''
  const src = q.get('src')?.trim()
  const view = q.get('view')
  return {
    src: src || null,
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    lang: languages.includes(lang) ? lang : 'en',
    view: view === 'browse' ? 'browse' : 'search',
  }
}
