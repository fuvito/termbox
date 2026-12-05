import { describe, expect, it } from 'vitest'
import { addTerm, emptySource, exportFileName, isCompleteDraft, removeTerm, updateTerm } from './edit'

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
