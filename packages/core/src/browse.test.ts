import { describe, expect, it } from 'vitest'
import { groupByLetter } from './browse'
import type { TermEntry } from './types'

const entry = (term: string): TermEntry => ({
  id: term, term, fullForm: null, definition: 'd', domain: null, sourceReference: null, aliases: [], sourceId: 's',
})

describe('groupByLetter', () => {
  it('sorts case-insensitively and groups by first letter', () => {
    const groups = groupByLetter(['beta', 'API', 'aes', 'Bash'].map(entry))
    expect(groups.map(g => g.letter)).toEqual(['A', 'B'])
    expect(groups[0].terms.map(t => t.term)).toEqual(['aes', 'API'])
  })

  it('collects digits and accented initials under a single # header', () => {
    const groups = groupByLetter(['2FA', 'Eve', 'Éclair', 'Fox'].map(entry))
    expect(groups.map(g => g.letter)).toEqual(['#', 'E', 'F'])
    expect(groups[0].terms).toHaveLength(2)
  })

  it('returns nothing for an empty glossary', () => {
    expect(groupByLetter([])).toEqual([])
  })
})
