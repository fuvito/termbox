import type { TermDraft } from './edit'
import type { TermEntry } from './types'

// Table entry: many terms typed or pasted into rows. Each row is a draft with the four columns
// of the table; the rest (domain, source reference) are left out and stay empty.

export const blankRow = (): TermDraft => ({ term: '', fullForm: '', definition: '', aliases: '' })

export const isBlankRow = (r: TermDraft): boolean => !(r.term.trim() || r.fullForm.trim() || r.definition.trim() || (r.aliases ?? '').trim())

// Tab-separated text, as copied from a spreadsheet: a row per line, a cell per tab. A cell in
// double quotes may hold tabs and line breaks; "" inside it is one quote.
export function parseTabs(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/\r\n?/g, '\n')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === '\t') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row) }
  return rows
}

// True when pasted text is more than one cell, so it should fill the table instead of one field.
export const looksLikeTable = (text: string): boolean => /[\t\n]/.test(text.replace(/\n$/, ''))

const COLUMNS = ['term', 'fullForm', 'definition', 'aliases'] as const
export type BulkColumn = (typeof COLUMNS)[number]

// Pasted cells as rows, in the table's column order starting at column `from`. A first line that
// is a header ("Term", ..., "Definition") is skipped.
export function rowsFromPaste(text: string, from = 0): TermDraft[] {
  let cells = parseTabs(text)
  const first = cells[0]?.map(c => c.trim().toLowerCase())
  if (from === 0 && first && first[0] === 'term' && first.includes('definition')) cells = cells.slice(1)
  return cells
    .filter(r => r.some(c => c.trim()))
    .map(r => {
      const row = blankRow()
      r.slice(0, COLUMNS.length - from).forEach((c, i) => { row[COLUMNS[from + i]] = c.trim() })
      return row
    })
}

export interface RowCheck {
  blank: boolean
  missing: 'term' | 'definition' | null   // a row with something in it needs both
  duplicate: 'table' | 'glossary' | null  // allowed, but worth a look
}

const key = (s: string) => s.trim().toLowerCase()

export function checkRows(rows: TermDraft[], existing: TermEntry[]): RowCheck[] {
  const have = new Set(existing.map(t => key(t.term)))
  const seen = new Set<string>()
  return rows.map(r => {
    const blank = isBlankRow(r)
    const missing = blank ? null : !r.term.trim() ? 'term' : !r.definition.trim() ? 'definition' : null
    let duplicate: RowCheck['duplicate'] = null
    if (!blank && r.term.trim()) {
      const k = key(r.term)
      if (seen.has(k)) duplicate = 'table'
      else if (have.has(k)) duplicate = 'glossary'
      seen.add(k)
    }
    return { blank, missing, duplicate }
  })
}
