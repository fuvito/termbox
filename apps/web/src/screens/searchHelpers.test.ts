import type { TermEntry } from '@termbox/core/types'
import { describe, expect, it } from 'vitest'
import { nextIndex, pickExamples } from './searchHelpers'

const entry = (term: string): TermEntry => ({
  id: term, term, fullForm: null, definition: 'd', domain: null, sourceReference: null, aliases: [], sourceId: 's',
})

describe('pickExamples', () => {
  it('is empty for an empty glossary', () => {
    expect(pickExamples([])).toEqual([])
  })
  it('prefers short single-word terms', () => {
    const terms = ['Machine Learning', 'LLM', 'Gradient Descent', 'GAN', 'Overfitting the data', 'RNN', 'CNN', 'NLP'].map(entry)
    const ex = pickExamples(terms)
    expect(ex).toHaveLength(3)
    for (const e of ex) expect(e.length).toBeLessThanOrEqual(6)
  })
  it('gives different examples and is stable', () => {
    const terms = Array.from({ length: 30 }, (_, i) => entry(`T${i}`))
    const a = pickExamples(terms)
    expect(new Set(a).size).toBe(3)
    expect(pickExamples(terms)).toEqual(a)
  })
  it('falls back to any terms when few are short', () => {
    const ex = pickExamples(['Long term one', 'Long term two', 'Long term three', 'Long term four'].map(entry))
    expect(ex).toHaveLength(3)
  })
  it('returns fewer when the glossary is tiny', () => {
    expect(pickExamples([entry('A1'), entry('B2')])).toHaveLength(2)
  })
})

describe('nextIndex', () => {
  it('moves down and up but stops at the ends', () => {
    expect(nextIndex(0, 'ArrowDown', 3)).toBe(1)
    expect(nextIndex(2, 'ArrowDown', 3)).toBe(2)
    expect(nextIndex(1, 'ArrowUp', 3)).toBe(0)
    expect(nextIndex(0, 'ArrowUp', 3)).toBe(0)
  })
  it('jumps with Home and End', () => {
    expect(nextIndex(1, 'Home', 5)).toBe(0)
    expect(nextIndex(1, 'End', 5)).toBe(4)
  })
  it('starts at the first or last item when nothing is focused', () => {
    expect(nextIndex(-1, 'ArrowDown', 4)).toBe(0)
    expect(nextIndex(-1, 'ArrowUp', 4)).toBe(3)
  })
  it('does nothing for an empty list', () => {
    expect(nextIndex(0, 'ArrowDown', 0)).toBe(-1)
  })
})
