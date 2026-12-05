import type { TermEntry } from './types'

export interface LetterGroup {
  letter: string       // 'A'–'Z', or '#' for everything else
  terms: TermEntry[]
}

// Terms sorted A–Z and grouped under one header per letter.
export function groupByLetter(glossary: TermEntry[]): LetterGroup[] {
  const collator = new Intl.Collator(undefined, { sensitivity: 'base' })
  const groups = new Map<string, TermEntry[]>()
  for (const entry of [...glossary].sort((a, b) => collator.compare(a.term, b.term))) {
    const first = entry.term[0] ?? ''
    const letter = /[a-zA-Z]/.test(first) ? first.toUpperCase() : '#'
    const group = groups.get(letter)
    if (group) group.push(entry)
    else groups.set(letter, [entry])
  }
  return Array.from(groups, ([letter, terms]) => ({ letter, terms }))
}
