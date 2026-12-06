import { describe, expect, it } from 'vitest'
import { diffTerms, hasChanges } from './refresh'
import type { TermEntry } from './types'

const term = (name: string, definition = 'd', aliases: string[] = []): TermEntry => ({
  id: name, term: name, fullForm: null, definition, domain: null, sourceReference: null, aliases, sourceId: 's',
})

describe('diffTerms', () => {
  it('finds nothing when the copies match, ignoring case and ids', () => {
    const changes = diffTerms([term('API'), term('PCR')], [{ ...term('pcr'), id: 'x' }, term('api')])
    expect(changes).toEqual({ added: 0, changed: 0, removed: 0 })
    expect(hasChanges(changes)).toBe(false)
  })

  it('counts added, changed and removed terms', () => {
    const current = [term('A'), term('B', 'old'), term('C')]
    const incoming = [term('A'), term('B', 'new'), term('D'), term('E', 'x', ['y'])]
    expect(diffTerms(current, incoming)).toEqual({ added: 2, changed: 1, removed: 1 })
  })

  it('handles repeated terms one for one', () => {
    expect(diffTerms([term('A'), term('A')], [term('A')])).toEqual({ added: 0, changed: 0, removed: 1 })
    expect(diffTerms([term('A')], [term('A'), term('A')])).toEqual({ added: 1, changed: 0, removed: 0 })
  })

  it('notices alias changes', () => {
    expect(diffTerms([term('A', 'd', ['x'])], [term('A', 'd', ['y'])]).changed).toBe(1)
  })
})
