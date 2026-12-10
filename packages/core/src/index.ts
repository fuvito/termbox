// @termbox/search: the glossary matching used by TermBox, without the app around it.
export { foldText, rankTerms } from './search'
export type { SearchResult } from './search'
export { matchRange, splitMatch, matchedAlias } from './highlight'
export { parseCsv, csvToTermEntries, parseSourcePackJson, termEntriesToCsv, termEntriesToSourcePackJson } from './csv'
export type { CsvMeta, SourcePackJson } from './csv'
export { importGlossary, autoName, uniqueName } from './import'
export type { TermEntry, GlossarySource } from './types'
