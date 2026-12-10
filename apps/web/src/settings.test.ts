import { describe, expect, it } from 'vitest'
import { applyTextSize, knownLocale, resolveTheme, TEXT_SIZES, withoutPack, withPack } from './settings'

describe('resolveTheme', () => {
  it('follows the system only when asked to', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })
})

describe('applyTextSize', () => {
  it('sets the root size as a percentage', () => {
    const root = { style: { fontSize: '' } } as unknown as HTMLElement
    applyTextSize('large', root)
    expect(root.style.fontSize).toBe(`${TEXT_SIZES.large}%`)
  })
  it('keeps the sizes in order', () => {
    const v = Object.values(TEXT_SIZES)
    expect([...v].sort((a, b) => a - b)).toEqual(v)
    expect(TEXT_SIZES.normal).toBe(100)
  })
})

describe('language packs', () => {
  it('adds and replaces a pack without touching the others', () => {
    const one = withPack({}, 'ABC', { a: '1' })
    const two = withPack(one, 'XYZ', { b: '2' })
    expect(withPack(two, 'ABC', { a: '3' })).toEqual({ ABC: { a: '3' }, XYZ: { b: '2' } })
    expect(two.ABC).toEqual({ a: '1' })
  })
  it('removes a pack', () => {
    expect(withoutPack({ ABC: { a: '1' }, XYZ: {} }, 'ABC')).toEqual({ XYZ: {} })
  })
  it('falls back to English for a language that is gone', () => {
    expect(knownLocale('de', {})).toBe('de')
    expect(knownLocale('ABC', { ABC: {} })).toBe('ABC')
    expect(knownLocale('ABC', {})).toBe('en')
    expect(knownLocale(undefined, {})).toBe('en')
  })
})
