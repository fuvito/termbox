import { beforeEach, describe, expect, it } from 'vitest'
import { addFromText, deleteTerm, type Library, readTerms, saveTerm } from './library'
import { addProtection, checkRecoveryKey, lockNow, newRecoveryKey, removeProtection, resetPin, unlock, unlockedIds } from './protection'
import { memoryKv } from './storage/kv'
import { createStore, type Store } from './storage/store'

const CSV = 'term,definition\nAPI,Programs talking\nCPU,The processor\n'
const empty: Library = { sources: [], activeId: null }
const RK = 'abcd-efgh-ijkl-mnop'

let store: Store
let library: Library
let id: string
beforeEach(async () => {
  store = createStore(memoryKv(), memoryKv())
  const r = await addFromText(store, empty, CSV, 'mine.csv', { fallbackName: 'G' })
  library = r.library
  id = r.source.id
})

describe('PIN protection', () => {
  it('encrypts the terms, removes the readable copy, and leaves the glossary unlocked', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    expect(library.sources[0]?.secured).toBe(true)
    expect(await store.getTerms(id)).toEqual([]) // no plain copy left
    expect(JSON.stringify(await store.getSecureBlob(id))).not.toContain('Programs')
    expect(await unlockedIds(store, library)).toEqual([id])
    expect((await readTerms(store, library.sources[0]!)).map(t => t.term)).toEqual(['API', 'CPU'])
    expect((await store.getSources())[0]?.secured).toBe(true)
  })
  it('is locked after lockNow and reads nothing until the right PIN is given', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    await lockNow(store, id)
    expect(await unlockedIds(store, library)).toEqual([])
    await expect(readTerms(store, library.sources[0]!)).rejects.toThrow('locked')
    expect(await store.loadGlossary(library.sources, id)).toEqual([])
    expect(await unlock(store, id, 'wrong')).toBe(false)
    expect(await unlockedIds(store, library)).toEqual([])
    expect(await unlock(store, id, '1234')).toBe(true)
    expect(await unlockedIds(store, library)).toEqual([id])
    expect(await store.loadGlossary(library.sources, id)).toHaveLength(2)
  })
  it('edits an unlocked glossary and keeps it encrypted', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    const added = await saveTerm(store, library, id, { term: 'GPU', fullForm: '', definition: 'Graphics' }, null)
    expect(added.library.sources[0]?.termCount).toBe(3)
    expect(await store.getTerms(id)).toEqual([]) // still no plain copy
    const after = await deleteTerm(store, added.library, id, added.term.id)
    expect((await readTerms(store, after.sources[0]!)).map(t => t.term)).toEqual(['API', 'CPU'])
  })
  it('forgot PIN: the recovery key checks out, a new PIN works, the old one does not', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    await lockNow(store, id)
    expect(await checkRecoveryKey(store, id, 'wrong-key')).toBe(false)
    expect(await checkRecoveryKey(store, id, ` ${RK} `)).toBe(true)
    await expect(resetPin(store, id, 'wrong-key', '9999')).rejects.toThrow('Invalid')
    await resetPin(store, id, RK, '9999')
    expect(await unlockedIds(store, library)).toEqual([id])
    await lockNow(store, id)
    expect(await unlock(store, id, '1234')).toBe(false)
    expect(await unlock(store, id, '9999')).toBe(true)
    expect(await checkRecoveryKey(store, id, RK)).toBe(true) // the recovery key still works
  })
  it('removing protection restores readable terms and deletes the protection data', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    await lockNow(store, id)
    await expect(removeProtection(store, library, id)).rejects.toThrow('Unlock')
    await unlock(store, id, '1234')
    library = await removeProtection(store, library, id)
    expect(library.sources[0]?.secured).toBe(false)
    expect((await store.getTerms(id)).map(t => t.term)).toEqual(['API', 'CPU'])
    expect(await store.getSecureMeta(id)).toBeNull()
    expect(await store.getSecureBlob(id)).toBeNull()
    expect(await unlockedIds(store, library)).toEqual([])
  })
  it('refuses to protect a glossary twice or one that does not exist', async () => {
    library = await addProtection(store, library, id, '1234', RK)
    await expect(addProtection(store, library, id, '1234', RK)).rejects.toThrow()
    await expect(addProtection(store, library, 'nope', '1234', RK)).rejects.toThrow()
  })
  it('makes recovery keys that look like the ones in the other apps', () => {
    expect(newRecoveryKey()).toMatch(/^[a-z0-9]{4}(-[a-z0-9]{4}){3,}$/i)
    expect(newRecoveryKey()).not.toBe(newRecoveryKey())
  })
})
