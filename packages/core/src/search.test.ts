import { describe, expect, it } from 'vitest'
import { rankTerms } from './search'
import type { TermEntry } from './types'

function entry(term: string, overrides: Partial<Omit<TermEntry, 'term' | 'id'>> = {}): TermEntry {
  return {
    id: term,
    term,
    fullForm: null,
    definition: `Definition of ${term}`,
    domain: null,
    sourceReference: null,
    aliases: [],
    sourceId: 'src',
    ...overrides,
  }
}

// ─── rankTerms — term mode ────────────────────────────────────────────────────

describe('rankTerms (term mode)', () => {
  it('returns no results for a query shorter than 2 characters', () => {
    expect(rankTerms([entry('API')], 'a').results).toHaveLength(0)
  })

  it('returns no results for an empty query', () => {
    expect(rankTerms([entry('API')], '').results).toHaveLength(0)
  })

  it('returns no results when nothing matches', () => {
    expect(rankTerms([entry('API'), entry('DNA')], 'xyz').results).toHaveLength(0)
  })

  it('matches an exact term and sets matchType to "exact"', () => {
    const { results } = rankTerms([entry('API')], 'api')
    expect(results).toHaveLength(1)
    expect(results[0]!.matchType).toBe('exact')
  })

  it('is case-insensitive', () => {
    expect(rankTerms([entry('DNA')], 'DNA').results[0]!.matchType).toBe('exact')
    expect(rankTerms([entry('DNA')], 'dna').results[0]!.matchType).toBe('exact')
    expect(rankTerms([entry('DNA')], 'Dna').results[0]!.matchType).toBe('exact')
  })

  it('trims whitespace from the query before matching', () => {
    expect(rankTerms([entry('API')], '  api  ').results[0]!.term).toBe('API')
  })

  it('matches a term prefix and sets matchType to "prefix"', () => {
    const { results } = rankTerms([entry('CRISPR')], 'cri')
    expect(results[0]!.matchType).toBe('prefix')
  })

  it('matches a term substring', () => {
    const { results } = rankTerms([entry('CRISPR')], 'spr')
    expect(results).toHaveLength(1)
  })

  it('matches an alias prefix and sets matchType to "alias"', () => {
    const { results } = rankTerms([entry('PCR', { aliases: ['polymerase chain reaction'] })], 'poly')
    expect(results[0]!.matchType).toBe('alias')
  })

  it('matches an alias substring and sets matchType to "alias"', () => {
    const { results } = rankTerms([entry('PCR', { aliases: ['polymerase chain reaction'] })], 'chain')
    expect(results[0]!.matchType).toBe('alias')
  })

  it('ranks: exact → prefix → alias prefix → substring → alias substring', () => {
    const terms = [
      entry('rna'),                                           // exact
      entry('rnasome'),                                       // prefix
      entry('xrp', { aliases: ['rna based protein'] }),      // alias prefix (term has no 'rna')
      entry('messenger rna'),                                 // substring
      entry('xyz', { aliases: ['something with rna here'] }), // alias substring
    ]
    const { results } = rankTerms(terms, 'rna')
    expect(results.map(r => r.term)).toEqual([
      'rna',
      'rnasome',
      'xrp',
      'messenger rna',
      'xyz',
    ])
  })

  it('sets hasMore: true when total matches exceed the limit', () => {
    const terms = Array.from({ length: 12 }, (_, i) => entry(`term${i}`))
    const { hasMore, results } = rankTerms(terms, 'te', 'term', 10)
    expect(hasMore).toBe(true)
    expect(results).toHaveLength(10)
  })

  it('reports how many terms matched in all, not just the page', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ id: `t${i}`, term: `alpha${i}`, fullForm: null, definition: 'd', domain: null, sourceReference: null, aliases: [], sourceId: 's' }))
    const r = rankTerms(many, 'alpha', 'term', 10)
    expect(r.results).toHaveLength(10)
    expect(r.total).toBe(25)
    expect(rankTerms(many, '', 'term', 10).total).toBe(0)
  })

  it('sets hasMore: false when total matches fit within the limit', () => {
    const { hasMore } = rankTerms([entry('test'), entry('testing')], 'test', 'term', 10)
    expect(hasMore).toBe(false)
  })
})

// ─── rankTerms — definition mode ─────────────────────────────────────────────

describe('rankTerms (definition mode)', () => {
  it('matches when the definition contains the query', () => {
    const { results } = rankTerms(
      [entry('API', { definition: 'A programming interface standard' })],
      'programming',
      'definition',
    )
    expect(results).toHaveLength(1)
  })

  it('does not match against the term name', () => {
    const { results } = rankTerms(
      [entry('API', { definition: 'An interface specification' })],
      'api',
      'definition',
    )
    expect(results).toHaveLength(0)
  })

  it('ranks definition starts-with before definition contains', () => {
    const terms = [
      entry('A', { definition: 'The process involves learning and adaptation' }),
      entry('B', { definition: 'Learning is a fundamental process' }),
    ]
    const { results } = rankTerms(terms, 'learning', 'definition')
    expect(results[0]!.term).toBe('B')  // starts with 'learning'
    expect(results[1]!.term).toBe('A')  // contains 'learning'
  })

  it('is case-insensitive in definition search', () => {
    const { results } = rankTerms(
      [entry('ML', { definition: 'Machine Learning is a subset of AI' })],
      'MACHINE',
      'definition',
    )
    expect(results).toHaveLength(1)
  })
})

// ─── folding and the index ────────────────────────────────────────────────────

describe('rankTerms (folding)', () => {
  const names = (terms: TermEntry[], query: string, mode: 'term' | 'definition' = 'term') =>
    rankTerms(terms, query, mode).results.map(r => r.term)

  it('ignores accents in both directions', () => {
    const glossary = [entry('Café'), entry('Ünite'), entry('naive')]
    expect(names(glossary, 'cafe')).toEqual(['Café'])
    expect(names(glossary, 'UNITE')).toEqual(['Ünite'])
    expect(names(glossary, 'naïve')).toEqual(['naive'])
  })

  it('handles Turkish dotted and dotless i', () => {
    const glossary = [entry('İstanbul'), entry('Işık')]
    expect(names(glossary, 'istanbul')).toEqual(['İstanbul'])
    expect(names(glossary, 'ISTANBUL')).toEqual(['İstanbul'])
    expect(names(glossary, 'İstanbul')).toEqual(['İstanbul'])
    expect(names(glossary, 'isik')).toEqual(['Işık'])
  })

  it('folds letters that have no accent form', () => {
    const glossary = [entry('Straße'), entry('Łódź'), entry('Øre'), entry('Þing')]
    expect(names(glossary, 'strasse')).toEqual(['Straße'])
    expect(names(glossary, 'lodz')).toEqual(['Łódź'])
    expect(names(glossary, 'ore')).toEqual(['Øre'])
    expect(names(glossary, 'thing')).toEqual(['Þing'])
  })

  it('handles Vietnamese tone marks', () => {
    expect(names([entry('Từ điển')], 'tu dien')).toEqual(['Từ điển'])
  })

  it('does not merge letters in other scripts', () => {
    const hindi = [entry('कि'), entry('क')]
    expect(names(hindi, 'कि')).toEqual(['कि'])
    const kana = [entry('がっこう'), entry('かん')]
    expect(names(kana, 'かん')).toEqual(['かん'])
    expect(names([entry('한국어'), entry('한글')], '한글')).toEqual(['한글'])
  })

  it('ignores extra spaces', () => {
    expect(names([entry('Test Driven Development')], '  test   driven ')).toEqual(['Test Driven Development'])
    expect(names([entry('Test   Driven')], 'test driven')).toEqual(['Test   Driven'])
  })

  it('folds definitions and aliases too', () => {
    const glossary = [entry('TDD', { definition: 'Développement piloté', aliases: ['Qualité'] })]
    expect(names(glossary, 'developpement', 'definition')).toEqual(['TDD'])
    expect(names(glossary, 'qualite')).toEqual(['TDD'])
  })
})

describe('rankTerms (one character)', () => {
  it('finds only exact terms and aliases', () => {
    const glossary = [entry('R'), entry('C', { aliases: ['c'] }), entry('Rust'), entry('Go', { aliases: ['R'] })]
    expect(rankTerms(glossary, 'r').results.map(r => [r.term, r.matchType])).toEqual([['R', 'exact'], ['Go', 'alias']])
  })

  it('does nothing in definition mode or for an empty query', () => {
    const glossary = [entry('R')]
    expect(rankTerms(glossary, 'r', 'definition').results).toEqual([])
    expect(rankTerms(glossary, '   ').results).toEqual([])
  })
})

describe('rankTerms (index)', () => {
  it('reflects a new glossary array', () => {
    const first = [entry('Alpha')]
    expect(rankTerms(first, 'alpha').results).toHaveLength(1)
    const second = [...first, entry('Alphabet')]
    expect(rankTerms(second, 'alpha').results).toHaveLength(2)
    expect(rankTerms(first, 'alpha').results).toHaveLength(1)
  })

  it('stays fast on a large glossary once indexed', () => {
    const big = Array.from({ length: 60_000 }, (_, i) => entry(`Ünite ${i}`))
    rankTerms(big, 'unit')
    const started = performance.now()
    for (let i = 0; i < 20; i++) rankTerms(big, 'unite 5')
    expect((performance.now() - started) / 20).toBeLessThan(50)
  })
})
