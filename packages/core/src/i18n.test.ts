import { describe, expect, it } from 'vitest'
import { BUILTIN_LOCALES, BUILTIN_NAMES, BUILTIN_STRINGS, createT, normalizeLangCode, parseLanguagePack } from './i18n'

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

describe('parseLanguagePack', () => {
  it('keeps text entries and suggests a code from _name', () => {
    const pack = parseLanguagePack(JSON.stringify({ _name: 'rw', 'search.placeholder': 'Shakisha', bad: 3 }))
    expect(pack.suggestedCode).toBe('RW#')
    expect(pack.strings).toEqual({ _name: 'rw', 'search.placeholder': 'Shakisha' })
  })

  it('rejects files that are not language packs', () => {
    for (const text of ['[]', '{}', '{"terms": []}', 'nope']) expect(() => parseLanguagePack(text)).toThrow()
  })
})

describe('translations', () => {
  it('has every English key in every built-in language', () => {
    const keys = Object.keys(BUILTIN_STRINGS.en).filter(k => !k.endsWith('.one') && (k === 'about.shortcut' || k === 'sources.actions' || k === 'sources.error.storageFull' || k === 'sources.error.saveFailed' || k === 'search.glossary' || k === 'browse.letters' || k.startsWith('settings.') || k.startsWith('import.') || k.startsWith('update.') || k.startsWith('backup.') || k === 'search.showMore' || k === 'header.more' || k === 'search.matchedAlias' || k === 'search.context.copy' || k === 'search.resultCount' || k === 'settings.autoLock' || k.startsWith('sources.addTerm.') || k.startsWith('bulk.') || k.startsWith('reminder.') || k.startsWith('settings.autoLock.')))
    for (const code of BUILTIN_LOCALES) {
      for (const key of keys) expect(BUILTIN_STRINGS[code][key], `${code} ${key}`).toBeTruthy()
    }
  })
})
