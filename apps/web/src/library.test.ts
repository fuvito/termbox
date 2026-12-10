import { LinkError } from '@termbox/core/link'
import type { GlossarySource } from '@termbox/core/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { applyUpdate, addFromText, compareWithDownload, createEmpty, exportFile, removeSource, type Library } from './library'
import { memoryKv } from './storage/kv'
import { type Store, createStore } from './storage/store'

const CSV = 'term,full_form,definition,domain\nAPI,Application Programming Interface,A way programs talk,Software\nCPU,,The processor,Hardware\n'
const empty: Library = { sources: [], activeId: null }

let store: Store
beforeEach(() => {
  store = createStore(memoryKv(), memoryKv())
})

describe('addFromText', () => {
  it('adds a glossary from a CSV file, saves its terms and makes it active', async () => {
    const { library, source } = await addFromText(store, empty, CSV, 'my-terms.csv', { fallbackName: 'Glossary' })
    expect(source.name).toBe('My Terms')
    expect(source.termCount).toBe(2)
    expect(library.activeId).toBe(source.id)
    expect(await store.getTerms(source.id)).toHaveLength(2)
    expect(await store.getSources()).toEqual(library.sources)
    expect(await store.getActiveSourceId()).toBe(source.id)
  })
  it('remembers the web address for glossaries downloaded from one', async () => {
    const { source } = await addFromText(store, empty, CSV, 'x.csv', { url: 'https://example.com/x.csv', fallbackName: 'G' })
    expect(source.type).toBe('url')
    expect(source.url).toBe('https://example.com/x.csv')
  })
  it('gives a second glossary with the same name a different name', async () => {
    const one = await addFromText(store, empty, CSV, 'terms.csv', { fallbackName: 'G' })
    const two = await addFromText(store, one.library, CSV, 'terms.csv', { fallbackName: 'G' })
    expect(two.library.sources.map(s => s.name)).toEqual(['Terms', 'Terms - 2'])
  })
  it('reads a TermBox JSON pack', async () => {
    const pack = JSON.stringify({ _name: 'Pack One', _author: 'Me', terms: [{ term: 'A', definition: 'Alpha' }] })
    const { source } = await addFromText(store, empty, pack, 'p.json', { fallbackName: 'G' })
    expect(source.name).toBe('Pack One')
    expect(source.termCount).toBe(1)
    expect(source.author).toBe('Me')
  })
  it('refuses a file with no terms, and saves nothing', async () => {
    await expect(addFromText(store, empty, 'nothing,here\n', 'x.csv', { fallbackName: 'G' })).rejects.toThrow(LinkError)
    expect(await store.getSources()).toEqual([])
  })
  it('refuses a file over 5 MB', async () => {
    const big = `term,definition\n${'a,b\n'.repeat(1_400_000)}`
    await expect(addFromText(store, empty, big, 'big.csv', { fallbackName: 'G' })).rejects.toMatchObject({ key: 'import.error.tooLarge' })
  })
})

describe('createEmpty', () => {
  it('creates an empty active glossary with the given name', async () => {
    const { library, source } = await createEmpty(store, empty, 'My Notes', 'My Glossary')
    expect(source.name).toBe('My Notes')
    expect(source.termCount).toBe(0)
    expect(library.activeId).toBe(source.id)
    expect(await store.getTerms(source.id)).toEqual([])
  })
  it('uses the default name when none is typed, and keeps names unique', async () => {
    const a = await createEmpty(store, empty, '  ', 'My Glossary')
    const b = await createEmpty(store, a.library, '', 'My Glossary')
    expect(b.library.sources.map(s => s.name)).toEqual(['My Glossary', 'My Glossary - 2'])
  })
})

describe('removeSource', () => {
  async function two() {
    const a = await addFromText(store, empty, CSV, 'a.csv', { fallbackName: 'G' })
    const b = await addFromText(store, a.library, CSV, 'b.csv', { fallbackName: 'G' })
    return { a: a.source, b: b.source, library: b.library }
  }
  it('removes the glossary and everything stored for it', async () => {
    const { a, b, library } = await two()
    await store.setSessionDek(a.id, 'abcd')
    const after = await removeSource(store, library, a.id)
    expect(after.sources.map(s => s.id)).toEqual([b.id])
    expect(await store.getTerms(a.id)).toEqual([])
    expect(await store.getSessionDek(a.id)).toBeNull()
    expect(await store.getSources()).toEqual(after.sources)
  })
  it('moves the active choice to another glossary when the active one is deleted', async () => {
    const { a, b, library } = await two() // b is active
    expect((await removeSource(store, library, b.id)).activeId).toBe(a.id)
  })
  it('keeps the active choice when another glossary is deleted', async () => {
    const { a, b, library } = await two()
    expect((await removeSource(store, library, a.id)).activeId).toBe(b.id)
  })
  it('has no active glossary after the last one is deleted, even from "all"', async () => {
    const { a, b, library } = await two()
    const all = { ...library, activeId: 'all' as const }
    const one = await removeSource(store, all, a.id)
    expect(one.activeId).toBe('all')
    const none = await removeSource(store, one, b.id)
    expect(none).toEqual({ sources: [], activeId: null })
    expect(await store.getActiveSourceId()).toBeNull()
  })
})

describe('updates', () => {
  async function glossary() {
    const { library, source } = await addFromText(store, empty, CSV, 'x.csv', { url: 'https://example.com/x.csv', fallbackName: 'G' })
    return { library, source, terms: await store.getTerms(source.id) }
  }
  it('counts new, changed and removed terms without saving anything', async () => {
    const { source, terms } = await glossary()
    const next = 'term,definition\nAPI,A better definition\nGPU,Graphics\n'
    const { changes, fresh } = compareWithDownload(terms, source, next, 'x.csv')
    expect(changes).toEqual({ added: 1, changed: 1, removed: 1 })
    expect(fresh).toHaveLength(2)
    expect(await store.getTerms(source.id)).toEqual(terms)
  })
  it('reports no changes for the same file', async () => {
    const { source, terms } = await glossary()
    expect(compareWithDownload(terms, source, CSV, 'x.csv').changes).toEqual({ added: 0, changed: 0, removed: 0 })
  })
  it('refuses a download that holds no terms', async () => {
    const { source, terms } = await glossary()
    expect(() => compareWithDownload(terms, source, 'a,b\n', 'x.csv')).toThrow(LinkError)
  })
  it('applies an update: new terms, count and time', async () => {
    const { library, source, terms } = await glossary()
    const { fresh } = compareWithDownload(terms, source, 'term,definition\nGPU,Graphics\n', 'x.csv')
    const after = await applyUpdate(store, library, source.id, fresh)
    expect(after.sources[0]?.termCount).toBe(1)
    expect(await store.getTerms(source.id)).toHaveLength(1)
    expect((await store.getSources())[0]?.termCount).toBe(1)
  })
})

describe('exportFile', () => {
  const source = { name: 'My Glossary', author: 'Me', authorUrl: null } as GlossarySource
  const terms = [{ id: 'a_0', term: 'API', fullForm: null, definition: 'Programs talking', domain: null, sourceReference: null, aliases: [], sourceId: 'a' }]
  it('makes a CSV named after the glossary', () => {
    const f = exportFile(source, terms, 'csv')
    expect(f.filename).toMatch(/\.csv$/)
    expect(f.mime).toContain('text/csv')
    expect(f.text).toContain('API')
  })
  it('makes a JSON pack with the author', () => {
    const f = exportFile(source, terms, 'json')
    expect(f.filename).toMatch(/\.json$/)
    expect(JSON.parse(f.text).terms).toHaveLength(1)
    expect(f.text).toContain('Me')
  })
})
