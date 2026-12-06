import { foldText } from './search'
import type { TermEntry } from './types'

const FOLD: Record<string, string> = {
  'ı': 'i', 'ß': 'ss', 'ł': 'l', 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'đ': 'd', 'ð': 'd', 'þ': 'th',
}
const MARK = /[̀-ͯ]/

// Folds one character the way `foldText` does, but without trimming or joining spaces.
const foldChar = (ch: string) =>
  ch.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[ıßłøæœđðþ]/g, c => FOLD[c])

// Where the query first matches inside the text as it is written, as [start, end).
// The match is found on folded text (`cafe` marks `Café`) and mapped back to the original.
export function matchRange(text: string, query: string): [number, number] | null {
  const q = foldText(query)
  if (!q) return null
  let folded = ''
  const starts: number[] = []    // for each folded UTF-16 unit, where it begins in the original
  const ends: number[] = []      // and where it ends
  let at = 0
  for (const ch of text) {
    const next = at + ch.length
    if (/\s/.test(ch)) {
      if (folded && !folded.endsWith(' ')) { folded += ' '; starts.push(at); ends.push(next) }
    } else {
      const piece = foldChar(ch)
      folded += piece
      for (let k = 0; k < piece.length; k++) { starts.push(at); ends.push(next) }    // one entry per UTF-16 unit
    }
    at = next
  }
  const found = folded.indexOf(q)
  if (found < 0) return null
  let end = ends[found + q.length - 1]
  while (end < text.length && MARK.test(text[end])) end++    // keep accents with their letter
  return [starts[found], end]
}

export function splitMatch(text: string, range: [number, number] | null) {
  if (!range) return { before: text, match: '', after: '' }
  return { before: text.slice(0, range[0]), match: text.slice(range[0], range[1]), after: text.slice(range[1]) }
}

// The alias a term was found by, for results that matched through an alias.
export function matchedAlias(entry: TermEntry, query: string): string | null {
  const q = foldText(query)
  if (!q) return null
  return entry.aliases.find(a => foldText(a).startsWith(q)) ?? entry.aliases.find(a => foldText(a).includes(q)) ?? null
}
