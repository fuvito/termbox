import { describe, expect, it } from 'vitest'
import { buildHash, isKnownHash, parseHash } from './route'

describe('parseHash', () => {
  it('opens search for an empty hash', () => {
    expect(parseHash('')).toEqual({ name: 'search', params: {} })
    expect(parseHash('#/')).toEqual({ name: 'search', params: {} })
  })
  it('reads known screens, with or without a trailing slash', () => {
    expect(parseHash('#/glossaries').name).toBe('glossaries')
    expect(parseHash('#/browse/').name).toBe('browse')
    expect(parseHash('#/design').name).toBe('design')
  })
  it('falls back to search for an unknown screen', () => {
    expect(parseHash('#/nope').name).toBe('search')
  })
  it('reads query parameters, including an encoded address', () => {
    const r = parseHash('#/import?url=https%3A%2F%2Fexample.com%2Fa.csv')
    expect(r.name).toBe('import')
    expect(r.params.url).toBe('https://example.com/a.csv')
  })
})

describe('buildHash', () => {
  it('round-trips', () => {
    const h = buildHash('import', { url: 'https://example.com/a.csv?x=1' })
    expect(parseHash(h)).toEqual({ name: 'import', params: { url: 'https://example.com/a.csv?x=1' } })
  })
  it('uses the bare hash for search', () => {
    expect(buildHash('search')).toBe('#/')
  })
})

describe('isKnownHash', () => {
  it('knows the real screens, with or without query and trailing slash', () => {
    for (const h of ['', '#/', '#/browse/', '#/import?url=x', '#/settings']) expect(isKnownHash(h)).toBe(true)
  })
  it('does not know anything else', () => {
    expect(isKnownHash('#/nope')).toBe(false)
    expect(isKnownHash('#/suggest')).toBe(false)
  })
})
