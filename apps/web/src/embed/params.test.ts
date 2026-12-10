import { describe, expect, it } from 'vitest'
import { parseEmbedParams } from './params'

const LANGS = ['en', 'de', 'fr']

describe('parseEmbedParams', () => {
  it('reads the glossary address, theme and language', () => {
    expect(parseEmbedParams('?src=https%3A%2F%2Fa.example%2Fg.csv&theme=dark&lang=de', LANGS)).toEqual({
      src: 'https://a.example/g.csv',
      theme: 'dark',
      lang: 'de',
      view: 'search',
    })
  })
  it('falls back to automatic theme and English for anything it does not know', () => {
    expect(parseEmbedParams('?theme=purple&lang=xx', LANGS)).toEqual({ src: null, theme: 'auto', lang: 'en', view: 'search' })
    expect(parseEmbedParams('', LANGS)).toEqual({ src: null, theme: 'auto', lang: 'en', view: 'search' })
  })
  it('starts on A–Z only when asked, and otherwise on the search', () => {
    expect(parseEmbedParams('?view=browse', LANGS).view).toBe('browse')
    expect(parseEmbedParams('?view=BROWSE', LANGS).view).toBe('search')
    expect(parseEmbedParams('?view=other', LANGS).view).toBe('search')
  })
  it('ignores the case of the language and blank addresses', () => {
    expect(parseEmbedParams('?lang=FR&src=%20%20', LANGS)).toMatchObject({ lang: 'fr', src: null })
  })
  it('never accepts a language that is not built in, such as an injected one', () => {
    expect(parseEmbedParams('?lang=__proto__', LANGS).lang).toBe('en')
    expect(parseEmbedParams('?lang=de<script>', LANGS).lang).toBe('en')
  })
})
