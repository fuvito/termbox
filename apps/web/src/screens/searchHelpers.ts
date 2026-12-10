import type { TermEntry } from '@termbox/core/types'

export const RESULT_PAGE = 10 // results shown at first, and added by each "Show more"

// A few short terms (mostly acronyms) from the glossary, to show as "Try:" examples.
// Spread across the glossary so they are not all from one letter; the same glossary always
// gives the same examples.
export function pickExamples(terms: TermEntry[], count = 3): string[] {
  const short = terms.filter(t => t.term.length >= 2 && t.term.length <= 6 && !/\s/.test(t.term))
  const pool = short.length >= count ? short : terms
  if (pool.length === 0) return []
  const out: string[] = []
  const step = Math.max(1, Math.floor(pool.length / count))
  for (let i = 0; out.length < count && i < pool.length * 2; i++) {
    const term = pool[(i * step + Math.floor(i / count)) % pool.length]?.term
    if (term && !out.includes(term)) out.push(term)
  }
  return out
}

// Where to move focus in a list of results: ArrowDown/ArrowUp stay inside the list.
export function nextIndex(current: number, key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End', length: number): number {
  if (length === 0) return -1
  if (key === 'Home') return 0
  if (key === 'End') return length - 1
  if (current < 0) return key === 'ArrowDown' ? 0 : length - 1
  return key === 'ArrowDown' ? Math.min(current + 1, length - 1) : Math.max(current - 1, 0)
}
