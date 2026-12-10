// The address of the embedded page: /termbox/web/embed.html?src=<https address>&theme=light|dark|auto&lang=en
// Everything here comes from the publisher's page, so it is checked before use.

export interface EmbedParams {
  src: string | null // the glossary address; checked again when it is downloaded (https only)
  theme: 'light' | 'dark' | 'auto'
  lang: string // one of the built-in languages
}

export function parseEmbedParams(search: string, languages: string[]): EmbedParams {
  const q = new URLSearchParams(search)
  const theme = q.get('theme')
  const lang = q.get('lang')?.toLowerCase() ?? ''
  const src = q.get('src')?.trim()
  return {
    src: src || null,
    theme: theme === 'light' || theme === 'dark' ? theme : 'auto',
    lang: languages.includes(lang) ? lang : 'en',
  }
}
