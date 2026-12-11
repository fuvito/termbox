import { describe, expect, it } from 'vitest'
import { blankRow, checkRows, isBlankRow, looksLikeTable, parseTabs, rowsFromPaste } from './bulk'
import type { TermEntry } from './types'

const entry = (term: string): TermEntry => ({ id: 'a_0', sourceId: 'a', term, fullForm: null, definition: 'd', domain: null, sourceReference: null, aliases: [] })
const row = (term: string, definition: string) => ({ ...blankRow(), term, definition })

describe('parseTabs', () => {
  it('splits lines and tabs, with Windows line ends and a final line break', () => {
    expect(parseTabs('a\tb\r\nc\td\n')).toEqual([['a', 'b'], ['c', 'd']])
  })
  it('keeps tabs, line breaks and quotes inside a quoted cell', () => {
    expect(parseTabs('"x\ty\nz ""q"""\tw')).toEqual([['x\ty\nz "q"', 'w']])
  })
  it('keeps empty cells', () => {
    expect(parseTabs('a\t\tc')).toEqual([['a', '', 'c']])
  })
  it('is empty for no text', () => {
    expect(parseTabs('')).toEqual([])
  })
})

describe('looksLikeTable', () => {
  it('is false for one plain value and true for tabs or several lines', () => {
    expect(looksLikeTable('hello world')).toBe(false)
    expect(looksLikeTable('hello\n')).toBe(false)
    expect(looksLikeTable('a\tb')).toBe(true)
    expect(looksLikeTable('a\nb')).toBe(true)
  })
})

describe('rowsFromPaste', () => {
  it('maps columns to term, full form, definition, other names', () => {
    expect(rowsFromPaste('API\tApplication Programming Interface\tRules\tapis; interface')).toEqual([
      { term: 'API', fullForm: 'Application Programming Interface', definition: 'Rules', aliases: 'apis; interface' },
    ])
  })
  it('skips a header line and empty lines, and ignores extra columns', () => {
    const rows = rowsFromPaste('Term\tFull form\tDefinition\tOther names\n\nA\t\tdef\t\tX\textra\n')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({ term: 'A', fullForm: '', definition: 'def', aliases: '' })
  })
  it('starts at a later column when pasted into one', () => {
    expect(rowsFromPaste('x\ty', 2)).toEqual([{ term: '', fullForm: '', definition: 'x', aliases: 'y' }])
  })
})

describe('checkRows', () => {
  it('ignores blank rows and flags a row that has only one of term and definition', () => {
    const c = checkRows([blankRow(), row('A', ''), row('', 'd'), row('B', 'd')], [])
    expect(c.map(x => x.blank)).toEqual([true, false, false, false])
    expect(c.map(x => x.missing)).toEqual([null, 'definition', 'term', null])
  })
  it('flags repeats in the table and terms the glossary already has, ignoring case', () => {
    const c = checkRows([row('Api', 'd'), row('api', 'd'), row('New', 'd')], [entry('API')])
    expect(c.map(x => x.duplicate)).toEqual(['glossary', 'table', null])
  })
  it('isBlankRow is true only when every cell is empty', () => {
    expect(isBlankRow(blankRow())).toBe(true)
    expect(isBlankRow({ ...blankRow(), aliases: ' x ' })).toBe(false)
  })
})
