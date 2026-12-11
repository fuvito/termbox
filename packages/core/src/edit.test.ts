import { describe, expect, it } from 'vitest'
import { addTerm, addTerms, repairTermIds, draftOf, emptySource, exportFileName, isCompleteDraft, removeTerm, splitAliases, updateTerm } from './edit'

const draft = { term: ' API ', fullForm: ' ', definition: ' An interface ' }

describe('term editing', () => {
  it('requires a term and a definition', () => {
    expect(isCompleteDraft(draft)).toBe(true)
    expect(isCompleteDraft({ ...draft, term: ' ' })).toBe(false)
    expect(isCompleteDraft({ ...draft, definition: '' })).toBe(false)
  })

  it('adds a trimmed term', () => {
    expect(addTerm([], draft, 'src')[0]).toMatchObject({ id: 'src_0', term: 'API', fullForm: null, definition: 'An interface' })
  })

  it('never reuses an id after a deletion', () => {
    const two = addTerm(addTerm([], draft, 'src'), draft, 'src')
    const three = addTerm(removeTerm(two, 'src_0'), draft, 'src')
    expect(three.map(t => t.id)).toEqual(['src_1', 'src_2'])
  })

  it('updates only the edited fields of the matching term', () => {
    const [first] = addTerm([], draft, 'src')
    const [updated] = updateTerm([{ ...first, domain: 'Tech' }], 'src_0', { ...draft, term: 'SDK' })
    expect(updated).toMatchObject({ id: 'src_0', term: 'SDK', domain: 'Tech' })
  })
})

describe('the more fields: aliases, domain, source reference', () => {
  const more = { ...draft, aliases: ' Application Programming Interface ; ; interface ', domain: ' Software ', sourceReference: ' ISO 1 ' }

  it('splits aliases on ";", trimming and dropping empty ones', () => {
    expect(splitAliases('a; b ;;c ')).toEqual(['a', 'b', 'c'])
    expect(splitAliases('')).toEqual([])
  })

  it('adds a term with them, trimmed, and empty text means none', () => {
    expect(addTerm([], more, 'src')[0]).toMatchObject({ aliases: ['Application Programming Interface', 'interface'], domain: 'Software', sourceReference: 'ISO 1' })
    expect(addTerm([], { ...more, domain: ' ', aliases: '' }, 'src')[0]).toMatchObject({ domain: null, aliases: [] })
  })

  it('a form without them leaves a term\'s aliases, domain and reference as they were', () => {
    const [first] = addTerm([], more, 'src')
    const [updated] = updateTerm([first as never], 'src_0', draft)
    expect(updated).toMatchObject({ aliases: first?.aliases, domain: 'Software', sourceReference: 'ISO 1' })
  })

  it('a form with them changes them, and an emptied field clears it', () => {
    const [first] = addTerm([], more, 'src')
    const [updated] = updateTerm([first as never], 'src_0', { ...draft, aliases: 'x', domain: '', sourceReference: 'R' })
    expect(updated).toMatchObject({ aliases: ['x'], domain: null, sourceReference: 'R' })
  })

  it('draftOf gives a form the values of an existing term', () => {
    const [first] = addTerm([], more, 'src')
    expect(draftOf(first as never)).toEqual({ term: 'API', fullForm: '', definition: 'An interface', aliases: 'Application Programming Interface; interface', domain: 'Software', sourceReference: 'ISO 1' })
    expect(splitAliases(draftOf(first as never).aliases ?? '')).toEqual(first?.aliases)
  })
})

describe('emptySource', () => {
  const options = { id: 'src', existing: [], fallbackName: 'My Glossary' }

  it('uses the fallback name and avoids duplicates', () => {
    const first = emptySource(' ', options)
    expect(first).toMatchObject({ name: 'My Glossary', termCount: 0 })
    expect(emptySource('My Glossary', { ...options, existing: [first] }).name).toBe('My Glossary - 2')
  })
})

describe('exportFileName', () => {
  it('removes characters that are not safe in file names', () => {
    expect(exportFileName('AI / ML', 'csv')).toBe('ai-ml.csv')
    expect(exportFileName('Türkçe: terimler', 'json')).toBe('türkçe-terimler.json')
    expect(exportFileName('../', 'csv')).toBe('glossary.csv')
  })
})

describe('addTerms', () => {
  it('adds every draft in order with new ids', () => {
    const out = addTerms([], [{ term: 'A', fullForm: '', definition: 'a' }, { term: 'B', fullForm: '', definition: 'b', aliases: 'x; y' }], 's')
    expect(out.map(t => [t.id, t.term])).toEqual([['s_0', 'A'], ['s_1', 'B']])
    expect(out[1].aliases).toEqual(['x', 'y'])
  })
})

describe('repairTermIds', () => {
  const t = (id: string, term: string) => ({ id, sourceId: 's', term, fullForm: null, definition: term, domain: null, sourceReference: null, aliases: [] })
  it('leaves a list without repeated ids as it is', () => {
    const list = [t('s_0', 'A'), t('s_1', 'B')]
    const r = repairTermIds(list)
    expect(r.changed).toBe(false)
    expect(r.terms).toBe(list)
  })
  it('keeps the first term of a repeated id and gives each later one a new unused id', () => {
    const r = repairTermIds([t('s_0', 'A'), t('s_1', 'B'), t('s_1', 'C'), t('s_1', 'D'), t('s_5', 'E')])
    expect(r.changed).toBe(true)
    expect(r.terms.map(x => [x.id, x.term])).toEqual([['s_0', 'A'], ['s_1', 'B'], ['s_6', 'C'], ['s_7', 'D'], ['s_5', 'E']])
    expect(new Set(r.terms.map(x => x.id)).size).toBe(5)
  })
})
