import { describe, expect, it } from 'vitest'
import { EMBED_LANGUAGES, loadEmbedT } from './locale'

describe('loadEmbedT', () => {
  it('gives English text for en and for a language that does not exist', async () => {
    const en = await loadEmbedT('en')
    expect((await loadEmbedT('xx'))('embed.powered')).toBe(en('embed.powered'))
    expect(en('embed.count', { count: 3 })).toBe('3 terms')
  })

  it('loads every built-in language, and a language differs from English where it is translated', async () => {
    const en = await loadEmbedT('en')
    for (const lang of EMBED_LANGUAGES) {
      const t = await loadEmbedT(lang)
      expect(t('search.placeholder').length, lang).toBeGreaterThan(0)
    }
    expect((await loadEmbedT('de'))('search.placeholder')).not.toBe(en('search.placeholder'))
  })

  it('shows English for text a language does not have (the embed texts exist only in English)', async () => {
    expect((await loadEmbedT('de'))('embed.count', { count: 2 })).toBe('2 terms')
  })
})
