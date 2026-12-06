import { describe, expect, it } from 'vitest'
import { matchedAlias, matchRange, splitMatch } from './highlight'
import type { TermEntry } from './types'

const marked = (text: string, query: string) => {
  const { match } = splitMatch(text, matchRange(text, query))
  return match
}

describe('matchRange', () => {
  it('finds plain matches ignoring case', () => {
    expect(matchRange('Test Driven Development', 'driven')).toEqual([5, 11])
    expect(matchRange('API', 'ap')).toEqual([0, 2])
  })

  it('marks the original letters when accents are ignored', () => {
    expect(marked('Un café noir', 'cafe')).toBe('café')
    expect(marked('Ünite', 'unite')).toBe('Ünite')
    expect(marked('İstanbul', 'istanbul')).toBe('İstanbul')
    expect(marked('Işık', 'isik')).toBe('Işık')
    expect(marked('Vì sao: Từ điển', 'tu dien')).toBe('Từ điển')
  })

  it('handles letters that fold to several', () => {
    expect(marked('Straße', 'strasse')).toBe('Straße')
    expect(marked('Straße', 'stra')).toBe('Stra')
    expect(marked('Straße', 'ss')).toBe('ß')
  })

  it('keeps combining accents with their letter', () => {
    const decomposed = 'café noir'    // e + combining acute
    expect(marked(decomposed, 'cafe')).toBe('café')
  })

  it('treats runs of spaces as one', () => {
    expect(marked('Test   Driven', 'test driven')).toBe('Test   Driven')
    expect(marked('  leading', 'lead')).toBe('lead')
  })

  it('works with characters outside the basic plane', () => {
    expect(marked('😀 smile', 'smile')).toBe('smile')
  })

  it('returns null when nothing matches or the query is empty', () => {
    expect(matchRange('abc', 'xyz')).toBeNull()
    expect(matchRange('abc', '  ')).toBeNull()
  })
})

describe('matchedAlias', () => {
  const entry = { id: '1', term: 'Test Driven Development', fullForm: null, definition: 'x', domain: null, sourceReference: null, aliases: ['TDD', 'Développement piloté'], sourceId: 's' } as TermEntry
  it('names the alias that matched', () => {
    expect(matchedAlias(entry, 'tdd')).toBe('TDD')
    expect(matchedAlias(entry, 'developpement')).toBe('Développement piloté')
    expect(matchedAlias(entry, 'zzz')).toBeNull()
  })
})
