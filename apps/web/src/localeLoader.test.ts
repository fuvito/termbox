import { describe, expect, it } from 'vitest'
import { loadBuiltinStrings } from './localeLoader'

describe('loadBuiltinStrings', () => {
  it('loads the text of a built-in language', async () => {
    const de = await loadBuiltinStrings('de')
    expect(de['settings.title']).toBe('Einstellungen')
  })
  it('gives nothing for English (it ships with the page) or an unknown code', async () => {
    expect(await loadBuiltinStrings('en')).toEqual({})
    expect(await loadBuiltinStrings('xx')).toEqual({})
  })
})
