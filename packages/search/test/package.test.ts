import { describe, expect, it } from 'vitest'
// the built package, the way a user gets it
// @ts-expect-error built output has no path alias; types are checked in the build
import * as lib from '../dist/index.js'

describe('@termbox/search (built)', () => {
  const csv = 'term,definition,aliases\nAPI,A set of rules,interface\nPCR,A technique\nCafé,A shop\n'
  const { terms, source } = lib.importGlossary(csv, 'my-words.csv', { id: 's', existing: [], fallbackName: 'G' })

  it('imports a CSV', () => {
    expect(terms).toHaveLength(3)
    expect(source.name).toBe('My Words')
  })
  it('ranks by term, alias and definition, ignoring case and accents', () => {
    expect(lib.rankTerms(terms, 'ap').results[0].term).toBe('API')
    expect(lib.rankTerms(terms, 'interface').results[0].matchType).toBe('alias')
    expect(lib.rankTerms(terms, 'cafe').results[0].term).toBe('Café')
    expect(lib.rankTerms(terms, 'technique', 'definition').results[0].term).toBe('PCR')
  })
  it('exports only the public functions', () => {
    expect(Object.keys(lib).sort()).toEqual(
      ['autoName', 'csvToTermEntries', 'foldText', 'importGlossary', 'matchRange', 'matchedAlias', 'parseCsv', 'parseSourcePackJson', 'rankTerms', 'splitMatch', 'termEntriesToCsv', 'termEntriesToSourcePackJson', 'uniqueName'],
    )
  })
})
