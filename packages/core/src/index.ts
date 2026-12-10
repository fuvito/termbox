// @termbox/search: the glossary matching used by TermBox, without the app around it.

export type { CsvMeta, SourcePackJson } from './csv'
export { csvToTermEntries, parseCsv, parseSourcePackJson, termEntriesToCsv, termEntriesToSourcePackJson } from './csv'
export { matchedAlias, matchRange, splitMatch } from './highlight'
export { autoName, importGlossary, uniqueName } from './import'
export type { SearchResult } from './search'
export { foldText, rankTerms } from './search'
export type { GlossarySource, TermEntry } from './types'
