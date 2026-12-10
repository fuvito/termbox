import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { idbKv, isQuotaError, memoryKv, sessionKv } from './kv'

function fakeWebStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
    other: m,
  }
}

function behavesLikeAStore(name: string, make: () => ReturnType<typeof memoryKv>) {
  describe(name, () => {
    it('returns undefined for a missing key', async () => {
      expect(await make().get('nope')).toBeUndefined()
    })
    it('saves and reads back objects and arrays', async () => {
      const kv = make()
      await kv.set('a', { x: [1, 2, { y: 'z' }] })
      expect(await kv.get('a')).toEqual({ x: [1, 2, { y: 'z' }] })
    })
    it('overwrites a value', async () => {
      const kv = make()
      await kv.set('a', 1)
      await kv.set('a', 2)
      expect(await kv.get('a')).toBe(2)
    })
    it('removes a value, and removing a missing key is fine', async () => {
      const kv = make()
      await kv.set('a', 1)
      await kv.remove('a')
      await kv.remove('never-there')
      expect(await kv.get('a')).toBeUndefined()
    })
    it('lists keys', async () => {
      const kv = make()
      await kv.set('a', 1)
      await kv.set('b', 2)
      expect((await kv.keys()).sort()).toEqual(['a', 'b'])
    })
  })
}

behavesLikeAStore('memoryKv', () => memoryKv())
let n = 0
behavesLikeAStore('idbKv', () => idbKv(`test-db-${n++}`))
behavesLikeAStore('sessionKv', () => sessionKv(fakeWebStorage()))

describe('memoryKv', () => {
  it('keeps its own copy, so changing the original later does not change what was saved', async () => {
    const kv = memoryKv()
    const obj = { list: [1] }
    await kv.set('a', obj)
    obj.list.push(2)
    expect(await kv.get('a')).toEqual({ list: [1] })
  })
})

describe('idbKv', () => {
  it('keeps data between two openings of the same database', async () => {
    await idbKv('persist-db').set('a', 'kept')
    expect(await idbKv('persist-db').get('a')).toBe('kept')
  })
  it('keeps databases with different names apart', async () => {
    await idbKv('db-one').set('a', 1)
    expect(await idbKv('db-two').get('a')).toBeUndefined()
  })
  it('lets go of the database when something wants to delete it, and starts afresh on next use', async () => {
    const kv = idbKv('deleted-db')
    await kv.set('a', 'before')
    // without letting go, this would wait for the open connection forever
    await new Promise<void>((resolve, reject) => {
      const del = indexedDB.deleteDatabase('deleted-db')
      del.onsuccess = () => resolve()
      del.onerror = () => reject(del.error)
      del.onblocked = () => reject(new Error('the delete was blocked by the open connection'))
    })
    expect(await kv.get('a')).toBeUndefined()
    await kv.set('a', 'after')
    expect(await kv.get('a')).toBe('after')
  })
})

describe('sessionKv', () => {
  it('only lists and touches its own prefix, leaving other keys alone', async () => {
    const ws = fakeWebStorage()
    ws.setItem('someone_else', 'x')
    const kv = sessionKv(ws)
    await kv.set('dek', 'abc')
    expect(await kv.keys()).toEqual(['dek'])
    expect(ws.getItem('someone_else')).toBe('x')
    expect(ws.getItem('termbox_web_session_dek')).toBe('"abc"')
  })
})

describe('isQuotaError', () => {
  it('recognises the quota errors of Chrome, Safari and Firefox', () => {
    expect(isQuotaError({ name: 'QuotaExceededError' })).toBe(true)
    expect(isQuotaError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true)
  })
  it('ignores everything else', () => {
    expect(isQuotaError(new Error('x'))).toBe(false)
    expect(isQuotaError(null)).toBe(false)
    expect(isQuotaError('QuotaExceededError')).toBe(false)
  })
})
