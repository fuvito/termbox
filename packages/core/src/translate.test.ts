import { describe, expect, it } from 'vitest'
import { BUILTIN_STRINGS, createT } from './i18n'
import { createTranslator, pluralCategory } from './translate'

describe('pluralCategory', () => {
  it('follows the rules of the language', () => {
    expect(pluralCategory('en', 1)).toBe('one')
    expect(pluralCategory('en', 0)).toBe('other')
    expect(pluralCategory('fr', 0)).toBe('one') // French counts 0 as singular
    expect(pluralCategory('ru', 2)).toBe('few')
    expect(pluralCategory('ru', 5)).toBe('many')
    expect(pluralCategory('ar', 0)).toBe('zero')
    expect(pluralCategory('ja', 1)).toBe('other') // no plural forms
  })
  it('uses the English rule for Kinyarwanda and for codes the browser does not know', () => {
    expect(pluralCategory('rw', 1)).toBe('one')
    expect(pluralCategory('rw', 3)).toBe('other')
    expect(pluralCategory('XYZ', 1)).toBe('one')
    expect(pluralCategory('not a code!', 4)).toBe('other')
  })
})

describe('plural variants in a text', () => {
  const strings = { n: '{count} items', 'n.one': '{count} item' }
  it('picks the singular for one and the general text otherwise', () => {
    const t = createTranslator(strings, strings, 'en')
    expect(t('n', { count: 1 })).toBe('1 item')
    expect(t('n', { count: 2 })).toBe('2 items')
    expect(t('n', { count: 0 })).toBe('0 items')
  })
  it('takes the number from "plural" when "count" is formatted text', () => {
    const t = createTranslator(strings, strings, 'en')
    expect(t('n', { count: '1', plural: 1 })).toBe('1 item')
    expect(t('n', { count: '3,326', plural: 3326 })).toBe('3,326 items')
  })
  it('a language with more forms uses its own categories, falling back to "other" then the general text', () => {
    const ru = { n: '{count} штук', 'n.one': '{count} штука', 'n.few': '{count} штуки' }
    const t = createTranslator(ru, strings, 'ru')
    expect(t('n', { count: 1 })).toBe('1 штука')
    expect(t('n', { count: 3 })).toBe('3 штуки')
    expect(t('n', { count: 5 })).toBe('5 штук') // "many" is not given: the general text
    expect(createTranslator({ n: 'x', 'n.other': 'y {count}' }, strings, 'ru')('n', { count: 5 })).toBe('y 5')
  })
  it('a text without variants, or without a number, is as before', () => {
    const t = createTranslator({ a: 'plain', n: '{count} x' }, {}, 'en')
    expect(t('a', { count: 1 })).toBe('plain')
    expect(t('n')).toBe('{count} x')
    expect(t('missing')).toBe('missing')
  })
  it('a language without its own text falls back to English, with the language\'s rule', () => {
    expect(createTranslator({}, strings, 'de')('n', { count: 1 })).toBe('1 item')
  })
})

describe('the built-in languages', () => {
  it('say "1" in the singular where the language has one', () => {
    const one = (code: string) => createT(BUILTIN_STRINGS[code], code)('sources.termCount', { count: 1 })
    expect(one('en')).toBe('1 term')
    expect(one('de')).toBe('1 Begriff')
    expect(one('es')).toBe('1 término')
    expect(one('fr')).toBe('1 terme')
    expect(one('pt')).toBe('1 termo')
    expect(one('sw')).toBe('neno 1')
    expect(one('rw')).toBe('ijambo 1')
    expect(one('ja')).toBe('1件')
  })
  it('and in the plural otherwise', () => {
    expect(createT(BUILTIN_STRINGS.en, 'en')('sources.termCount', { count: 5 })).toBe('5 terms')
    expect(createT(BUILTIN_STRINGS.fr, 'fr')('sources.termCount', { count: 5 })).toBe('5 termes')
    expect(createT(BUILTIN_STRINGS.rw, 'rw')('sources.termCount', { count: 5 })).toBe('amagambo 5')
  })
})

describe('language packs made before plural variants', () => {
  it('"sources.termCount" was the singular and "sources.termCountPlural" the general text', () => {
    const pack = { 'sources.termCount': 'ijambo {count}', 'sources.termCountPlural': 'amagambo {count}' }
    const t = createTranslator(pack, {}, 'rw')
    expect(t('sources.termCount', { count: 1 })).toBe('ijambo 1')
    expect(t('sources.termCount', { count: 4 })).toBe('amagambo 4')
  })
})
