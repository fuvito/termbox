import { generateDekHex } from '@termbox/core/crypto'
import type { GlossarySource, SecureSourceMeta, TermEntry } from '@termbox/core/types'
import { beforeEach, describe, expect, it } from 'vitest'
import { memoryKv } from './kv'
import { createStore, newSourceId, type Store } from './store'

let store: Store
beforeEach(() => {
  store = createStore(memoryKv(), memoryKv())
})

function terms(sourceId: string, n: number): TermEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${sourceId}_${i}`,
    term: `Term ${i}`,
    fullForm: null,
    definition: `Definition ${i}`,
    domain: null,
    sourceReference: null,
    aliases: [],
    sourceId,
  }))
}

function source(id: string, secured = false): GlossarySource {
  return {
    id, name: id, type: 'file', url: null, termCount: 0, lastLoaded: '2026-12-09T00:00:00.000Z',
    autoRefresh: false, secured, author: null, authorUrl: null,
  }
}

describe('sources and terms', () => {
  it('starts empty', async () => {
    expect(await store.getSources()).toEqual([])
    expect(await store.getTerms('x')).toEqual([])
  })
  it('round-trips sources', async () => {
    await store.setSources([source('a')])
    expect(await store.getSources()).toEqual([source('a')])
  })
  it('keeps the terms of each source apart, and deletes one source only', async () => {
    await store.setTerms('a', terms('a', 2))
    await store.setTerms('b', terms('b', 3))
    await store.deleteTerms('a')
    expect(await store.getTerms('a')).toEqual([])
    expect(await store.getTerms('b')).toHaveLength(3)
  })
})

describe('active source and preferences', () => {
  it('is null until chosen', async () => {
    expect(await store.getActiveSourceId()).toBeNull()
  })
  it('stores a source id and "all"', async () => {
    await store.setActiveSourceId('a')
    expect(await store.getActiveSourceId()).toBe('a')
    await store.setActiveSourceId('all')
    expect(await store.getActiveSourceId()).toBe('all')
  })
  it('keeps other preferences when one changes', async () => {
    await store.setPrefs({ hasDefaults: true })
    await store.setActiveSourceId('a')
    expect(await store.getPrefs()).toEqual({ hasDefaults: true, activeSourceId: 'a' })
  })
})

describe('PIN-protected sources', () => {
  const meta: SecureSourceMeta = {
    sourceId: 'a',
    pinSalt: 's', pinEncDek: { iv: 'i', ct: 'c' },
    recoverySalt: 'r', recoveryEncDek: { iv: 'i', ct: 'c' }, recoveryKeyHash: 'h',
  }
  it('round-trips and deletes the security details', async () => {
    expect(await store.getSecureMeta('a')).toBeNull()
    await store.setSecureMeta(meta)
    expect(await store.getSecureMeta('a')).toEqual(meta)
    await store.deleteSecureMeta('a')
    expect(await store.getSecureMeta('a')).toBeNull()
  })
  it('encrypts terms: readable with the key, empty when nothing is stored', async () => {
    const dek = generateDekHex()
    expect(await store.getSecureTerms('a', dek)).toEqual([])
    await store.setSecureTerms('a', terms('a', 3), dek)
    expect(await store.getSecureTerms('a', dek)).toEqual(terms('a', 3))
  })
  it('cannot be read with a different key', async () => {
    await store.setSecureTerms('a', terms('a', 1), generateDekHex())
    await expect(store.getSecureTerms('a', generateDekHex())).rejects.toThrow()
  })
  it('does not store the terms as plain text', async () => {
    const kv = memoryKv()
    const s = createStore(kv, memoryKv())
    await s.setSecureTerms('a', terms('a', 1), generateDekHex())
    expect(JSON.stringify(await kv.get('termbox_enc_terms_a'))).not.toContain('Definition 0')
  })
  it('deletes the encrypted blob', async () => {
    const dek = generateDekHex()
    await store.setSecureTerms('a', terms('a', 1), dek)
    await store.deleteEncryptedBlob('a')
    expect(await store.getSecureTerms('a', dek)).toEqual([])
  })
})

describe('unlocked session key', () => {
  it('is kept in the session store, not the saved library', async () => {
    const local = memoryKv()
    const session = memoryKv()
    const s = createStore(local, session)
    await s.setSessionDek('a', 'abcd')
    expect(await s.getSessionDek('a')).toBe('abcd')
    expect(await local.keys()).toEqual([])
    await s.clearSessionDek('a')
    expect(await s.getSessionDek('a')).toBeNull()
  })
})

describe('loadGlossary', () => {
  beforeEach(async () => {
    await store.setTerms('a', terms('a', 2))
    await store.setTerms('b', terms('b', 3))
  })
  it('is empty with no sources', async () => {
    expect(await store.loadGlossary([], 'a')).toEqual([])
  })
  it('loads one source, or all of them merged', async () => {
    const sources = [source('a'), source('b')]
    expect(await store.loadGlossary(sources, 'b')).toHaveLength(3)
    expect(await store.loadGlossary(sources, 'all')).toHaveLength(5)
  })
  it('falls back to the first source for null or an unknown id', async () => {
    const sources = [source('a'), source('b')]
    expect(await store.loadGlossary(sources, null)).toHaveLength(2)
    expect(await store.loadGlossary(sources, 'gone')).toHaveLength(2)
  })
  it('shows a locked source as empty and an unlocked one as readable', async () => {
    const dek = generateDekHex()
    await store.setSecureTerms('s', terms('s', 4), dek)
    const sources = [source('s', true)]
    expect(await store.loadGlossary(sources, 's')).toEqual([])
    await store.setSessionDek('s', dek)
    expect(await store.loadGlossary(sources, 's')).toHaveLength(4)
    expect(await store.loadGlossary([source('a'), source('s', true)], 'all')).toHaveLength(6)
  })
})

describe('newSourceId', () => {
  it('is unique and starts with src-', () => {
    const ids = new Set(Array.from({ length: 50 }, newSourceId))
    expect(ids.size).toBe(50)
    for (const id of ids) expect(id.startsWith('src-')).toBe(true)
  })
})

describe('setPrefs', () => {
  it('keeps every change when several are saved at once', async () => {
    await Promise.all([store.setPrefs({ theme: 'dark' }), store.setPrefs({ textSize: 'large' }), store.setPrefs({ locale: 'de' })])
    expect(await store.getPrefs()).toMatchObject({ theme: 'dark', textSize: 'large', locale: 'de' })
  })
})
