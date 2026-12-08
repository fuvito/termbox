import { describe, expect, it } from 'vitest'
import { buildShareLink, checkContent, decodeLinkSource, findExistingSource, LinkError, rewriteImportLink, parseSourceUrl, sourceFileName } from './link'
import type { GlossarySource } from './types'

describe('parseSourceUrl', () => {
  it('accepts https addresses', () => {
    expect(parseSourceUrl(' https://example.com/a.csv?v=2 ').href).toBe('https://example.com/a.csv?v=2')
  })

  it('rejects anything else', () => {
    for (const bad of ['', 'nope', 'http://example.com/a.csv', 'file:///etc/passwd', 'javascript:alert(1)',
      'data:text/csv,term', 'termbox://import', 'https://user:pw@example.com/a.csv']) {
      expect(() => parseSourceUrl(bad), bad).toThrow(LinkError)
    }
  })

  it('converts a GitHub file page to the raw file', () => {
    expect(parseSourceUrl('https://github.com/o/r/blob/main/samples/a.csv').href)
      .toBe('https://raw.githubusercontent.com/o/r/main/samples/a.csv')
  })

  it('leaves look-alike hosts alone', () => {
    expect(parseSourceUrl('https://github.com.evil.test/o/r/blob/main/a.csv').hostname).toBe('github.com.evil.test')
  })
})

describe('sourceFileName', () => {
  const name = (url: string, content: string) => sourceFileName(new URL(url), content)

  it('takes the name from the address and the type from the content', () => {
    expect(name('https://x.test/lab%20terms.csv', 'term,definition')).toBe('lab terms.csv')
    expect(name('https://x.test/pack.txt', ' {"terms": []}')).toBe('pack.json')
    expect(name('https://x.test/', 'term,definition')).toBe('.csv')
  })
})

describe('checkContent', () => {
  it('rejects web pages', () => {
    expect(() => checkContent('\n<!DOCTYPE html>')).toThrow(LinkError)
    expect(() => checkContent('term,definition')).not.toThrow()
  })
})

describe('buildShareLink', () => {
  it('encodes the whole address into one parameter', () => {
    const link = buildShareLink('https://x.test/a.csv?id=1&k=a b')
    expect(link).toBe('termbox://import?url=https%3A%2F%2Fx.test%2Fa.csv%3Fid%3D1%26k%3Da%2520b')
    expect(new URL(link).searchParams.get('url')).toBe('https://x.test/a.csv?id=1&k=a%20b')
  })
})

describe('rewriteImportLink', () => {
  const address = 'https://x.test/lab%20terms.csv?v=2&token=a%26b+c'
  const received = (link: string) => {
    const hex = rewriteImportLink(link).match(/^\/import\?src=([0-9a-f]*)$/)?.[1]
    return hex === undefined ? undefined : decodeLinkSource(hex)
  }

  it('keeps the address intact for every kind of link', () => {
    const query = `url=${encodeURIComponent(address)}`
    for (const link of [`termbox://import?${query}`, `termbox:///import?${query}`, `/import?${query}`,
      `exp://192.168.1.2:8081/--/import?${query}&__expo_disable_fab=1`]) {
      expect(received(link), link).toBe(address)
    }
  })

  it('works with the links buildShareLink makes', () => {
    expect(received(buildShareLink(address))).toBe(address)
  })

  it('leaves other links alone', () => {
    for (const link of ['termbox://sources', '/', 'termbox://import', 'https://x.test/import?url=a']) {
      expect(rewriteImportLink(link)).toBe(link)
    }
  })

  it('ignores a malformed source value', () => {
    expect(decodeLinkSource('zz')).toBe('')
  })
})

describe('findExistingSource', () => {
  const source = (name: string, url: string | null): GlossarySource => ({
    id: name, name, url, type: url ? 'url' : 'file', termCount: 1, lastLoaded: '2026-01-01T00:00:00Z',
    autoRefresh: false, secured: false, author: null, authorUrl: null,
  })
  const sources = [source('Cybersecurity', null), source('Lab', 'https://www.example.com/lab.csv?v=1')]

  it('matches the address a glossary was added from, with or without www', () => {
    expect(findExistingSource(sources, 'https://example.com/lab.csv?v=1')?.name).toBe('Lab')
    expect(findExistingSource(sources, 'https://example.com/lab.csv?v=2')).toBeUndefined()
    expect(findExistingSource(sources, 'https://other.test/lab.csv?v=1')).toBeUndefined()
  })

  it('recognizes a bundled glossary by its published address', () => {
    for (const address of ['https://raw.githubusercontent.com/fuvito/termbox/main/samples/cybersecurity.csv',
      'https://github.com/fuvito/termbox/blob/main/samples/cybersecurity.csv']) {
      expect(findExistingSource(sources, address)?.name, address).toBe('Cybersecurity')
    }
    // someone else's file with the same name is a different glossary
    expect(findExistingSource(sources, 'https://example.com/cybersecurity.csv')).toBeUndefined()
  })

  it('finds nothing once it was deleted, or for a bad address', () => {
    expect(findExistingSource([], 'https://example.com/lab.csv?v=1')).toBeUndefined()
    expect(findExistingSource(sources, 'nope')).toBeUndefined()
  })
})
