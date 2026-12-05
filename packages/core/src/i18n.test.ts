import { describe, expect, it } from 'vitest'
import { BUILTIN_LOCALES, BUILTIN_NAMES, BUILTIN_STRINGS, createT, normalizeLangCode } from './i18n'

describe('built-in locales', () => {
  it('has a name and strings for every locale', () => {
    for (const code of BUILTIN_LOCALES) {
      expect(BUILTIN_NAMES[code]).toBeTruthy()
      expect(BUILTIN_STRINGS[code]).toBeDefined()
    }
  })
})

describe('normalizeLangCode', () => {
  it('uppercases, strips, truncates and pads', () => {
    expect(normalizeLangCode(' a-b ')).toBe('AB#')
    expect(normalizeLangCode('abcd')).toBe('ABC')
    expect(normalizeLangCode('--')).toBe('???')
  })
})

describe('createT', () => {
  it('prefers the given strings, then English, then the key', () => {
    const [key, english] = Object.entries(BUILTIN_STRINGS.en)[0]
    expect(createT({ [key]: 'custom' })(key)).toBe('custom')
    expect(createT({})(key)).toBe(english)
    expect(createT({})('no.such.key')).toBe('no.such.key')
  })

  it('fills variables and leaves unknown ones in place', () => {
    expect(createT({ k: '{a} and {b}' })('k', { a: 1 })).toBe('1 and {b}')
  })
})
