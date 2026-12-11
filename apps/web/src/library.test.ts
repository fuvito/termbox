import { BackupError } from '@termbox/core/backup'
import { LinkError } from '@termbox/core/link'
import type { GlossarySource } from '@termbox/core/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { addFromText, applyUpdate, compareWithDownload, createEmpty, deleteTerm, exportFile, type Library, makeBackup, removeSource, restoreFromBackup, saveTerm, saveTerms } from './library'
import { memoryKv } from './storage/kv'
import { createStore, type Store } from './storage/store'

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

describe('saveTerm and deleteTerm', () => {
  const draft = (term: string, definition = 'A definition', fullForm = '') => ({ term, fullForm, definition })
  async function mine() {
    const { library, source } = await createEmpty(store, empty, 'Mine', 'G')
    return { library, id: source.id }
  }

  it('adds a term, saves it and keeps the count in step', async () => {
    const { library, id } = await mine()
    const r = await saveTerm(store, library, id, draft(' API ', ' Programs talking ', 'Application Programming Interface'), null)
    expect(r.term).toMatchObject({ term: 'API', definition: 'Programs talking', fullForm: 'Application Programming Interface', sourceId: id })
    expect(r.library.sources[0]?.termCount).toBe(1)
    expect(await store.getTerms(id)).toHaveLength(1)
    expect((await store.getSources())[0]?.termCount).toBe(1)
  })
  it('gives every new term its own id, even after a deletion', async () => {
    const { library, id } = await mine()
    const a = await saveTerm(store, library, id, draft('A'), null)
    const b = await saveTerm(store, a.library, id, draft('B'), null)
    const afterDelete = await deleteTerm(store, b.library, id, a.term.id)
    const c = await saveTerm(store, afterDelete, id, draft('C'), null)
    expect(new Set([a.term.id, b.term.id, c.term.id]).size).toBe(3)
  })
  it('changes an existing term and keeps what the form does not show', async () => {
    const { library, id } = await mine()
    const csv = 'term,definition,domain,aliases\nPCR,Old,Biology,qPCR;rt-PCR\n'
    const added = await addFromText(store, library, csv, 'x.csv', { fallbackName: 'G' })
    const sid = added.source.id
    const term = (await store.getTerms(sid))[0]
    if (!term) throw new Error('no term')
    const r = await saveTerm(store, added.library, sid, draft('PCR', 'New definition'), term.id)
    expect(r.term).toMatchObject({ definition: 'New definition', domain: 'Biology', aliases: ['qPCR', 'rt-PCR'] })
    expect(r.library.sources.find(s => s.id === sid)?.termCount).toBe(1)
    expect(id).toBeTruthy()
  })
  it('refuses an incomplete draft and saves nothing', async () => {
    const { library, id } = await mine()
    await expect(saveTerm(store, library, id, draft('  ', 'x'), null)).rejects.toThrow('needed')
    await expect(saveTerm(store, library, id, draft('x', '   '), null)).rejects.toThrow('needed')
    expect(await store.getTerms(id)).toEqual([])
  })
  it('refuses to change a term that is gone, or a glossary that does not exist', async () => {
    const { library, id } = await mine()
    await expect(saveTerm(store, library, id, draft('A'), 'nope')).rejects.toThrow('no longer exists')
    await expect(saveTerm(store, library, 'missing', draft('A'), null)).rejects.toThrow('cannot be edited')
    await expect(deleteTerm(store, library, 'missing', 'x')).rejects.toThrow('cannot be edited')
  })
  it('refuses to edit a protected glossary while it is locked', async () => {
    const { library, id } = await mine()
    const locked = { ...library, sources: library.sources.map(s => ({ ...s, secured: true })) }
    await expect(saveTerm(store, locked, id, draft('A'), null)).rejects.toThrow('locked')
    await expect(deleteTerm(store, locked, id, 'x')).rejects.toThrow('locked')
  })
  it('adds several terms in one write, and saves none when one is incomplete', async () => {
    const { library, id } = await mine()
    const after = await saveTerms(store, library, id, [draft('A'), draft('B', 'b', 'Bee')])
    expect(after.sources[0]?.termCount).toBe(2)
    expect((await store.getTerms(id)).map(t => t.id)).toEqual([`${id}_0`, `${id}_1`])
    await expect(saveTerms(store, after, id, [draft('C'), draft('D', ' ')])).rejects.toThrow('needed')
    await expect(saveTerms(store, after, id, [])).rejects.toThrow('needed')
    await expect(saveTerms(store, after, 'missing', [draft('E')])).rejects.toThrow('cannot be edited')
    expect(await store.getTerms(id)).toHaveLength(2)
  })
  it('deletes a term and updates the count', async () => {
    const { library, id } = await mine()
    const a = await saveTerm(store, library, id, draft('A'), null)
    const b = await saveTerm(store, a.library, id, draft('B'), null)
    const after = await deleteTerm(store, b.library, id, a.term.id)
    expect(after.sources[0]?.termCount).toBe(1)
    expect((await store.getTerms(id)).map(t => t.term)).toEqual(['B'])
  })
})

describe('backup and restore', () => {
  async function twoGlossaries() {
    const a = await addFromText(store, empty, CSV, 'first.csv', { fallbackName: 'G' })
    const b = await addFromText(store, a.library, 'term,definition\nGPU,Graphics\n', 'second.csv', { fallbackName: 'G' })
    return { library: b.library, a: a.source, b: b.source }
  }
  const fresh = () => createStore(memoryKv(), memoryKv())

  it('names the file after the date and holds every glossary with its terms', async () => {
    const { library } = await twoGlossaries()
    const b = await makeBackup(store, library, new Date('2026-12-10T08:00:00Z'))
    expect(b.filename).toBe('termbox-backup-2026-12-10.json')
    const data = JSON.parse(b.text)
    expect(data.format).toBe('termbox-backup')
    expect(data.sources).toHaveLength(2)
    expect(Object.values(data.terms).flat()).toHaveLength(3)
  })
  it('restores a backup into an empty library, terms and all', async () => {
    const { library } = await twoGlossaries()
    const { text } = await makeBackup(store, library)
    const other = fresh()
    const r = await restoreFromBackup(other, empty, text)
    expect(r).toMatchObject({ added: 2, skipped: 0 })
    expect(r.library.sources.map(s => s.name)).toEqual(['First', 'Second'])
    expect(await other.getSources()).toEqual(r.library.sources)
    for (const s of r.library.sources) expect((await other.getTerms(s.id)).length).toBe(s.termCount)
  })
  it('adds only what is missing and changes nothing that is already there', async () => {
    const { library, a } = await twoGlossaries()
    const { text } = await makeBackup(store, library)
    const withoutSecond = await removeSource(store, library, library.sources[1]?.id ?? '')
    const edited = await saveTerm(store, withoutSecond, a.id, { term: 'New', fullForm: '', definition: 'Added after backup' }, null)
    const r = await restoreFromBackup(store, edited.library, text)
    expect(r).toMatchObject({ added: 1, skipped: 1 })
    expect(r.library.sources).toHaveLength(2)
    expect((await store.getTerms(a.id)).map(t => t.term)).toContain('New') // the edit survived
  })
  it('restoring the same file twice adds nothing the second time', async () => {
    const { library } = await twoGlossaries()
    const { text } = await makeBackup(store, library)
    const r = await restoreFromBackup(store, library, text)
    expect(r).toMatchObject({ added: 0, skipped: 2 })
    expect(r.library.sources).toHaveLength(2)
  })
  it('carries a protected glossary over still encrypted', async () => {
    const { library, a } = await twoGlossaries()
    const meta = { sourceId: a.id, pinSalt: 's', pinEncDek: { iv: 'i', ct: 'c' }, recoverySalt: 'r', recoveryEncDek: { iv: 'i', ct: 'c' }, recoveryKeyHash: 'h' }
    await store.setSecureMeta(meta)
    await store.setSecureBlob(a.id, { iv: 'iv1', ct: 'ct1' })
    const locked = { ...library, sources: library.sources.map(s => (s.id === a.id ? { ...s, secured: true } : s)) }
    const { text } = await makeBackup(store, locked)
    expect(text).not.toContain('Application Programming Interface')
    const other = fresh()
    const r = await restoreFromBackup(other, empty, text)
    expect(r.added).toBe(2)
    expect(await other.getSecureMeta(a.id)).toEqual(meta)
    expect(await other.getSecureBlob(a.id)).toEqual({ iv: 'iv1', ct: 'ct1' })
    expect(await other.getTerms(a.id)).toEqual([])
  })
  it('refuses a file that is not a backup and saves nothing', async () => {
    await expect(restoreFromBackup(store, empty, 'nope')).rejects.toThrow(BackupError)
    await expect(restoreFromBackup(store, empty, '{"terms": []}')).rejects.toThrow(BackupError)
    expect(await store.getSources()).toEqual([])
  })
})
