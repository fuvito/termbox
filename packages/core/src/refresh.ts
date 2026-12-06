import type { TermEntry } from './types'

export interface TermChanges { added: number; changed: number; removed: number }

const key = (t: TermEntry) => t.term.trim().toLowerCase()
const sameContent = (a: TermEntry, b: TermEntry) =>
  a.fullForm === b.fullForm && a.definition === b.definition && a.domain === b.domain
  && a.sourceReference === b.sourceReference && a.aliases.join(';') === b.aliases.join(';')

// Compares the terms a person has with a freshly downloaded copy, matching by term text.
export function diffTerms(current: TermEntry[], incoming: TermEntry[]): TermChanges {
  const waiting = new Map<string, TermEntry[]>()
  for (const t of current) waiting.set(key(t), [...(waiting.get(key(t)) ?? []), t])
  let added = 0
  let changed = 0
  for (const t of incoming) {
    const match = waiting.get(key(t))?.shift()
    if (!match) added++
    else if (!sameContent(match, t)) changed++
  }
  let removed = 0
  for (const left of waiting.values()) removed += left.length
  return { added, changed, removed }
}

export const hasChanges = (c: TermChanges) => c.added + c.changed + c.removed > 0
