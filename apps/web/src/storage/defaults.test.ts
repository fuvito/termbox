import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DEFAULT_GLOSSARIES } from '@termbox/core/defaults'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ensureDefaults } from './defaults'
import { memoryKv } from './kv'
import { createStore, type Store } from './store'

// The real bundled files, read from disk instead of fetched.
const publicDir = resolve(import.meta.dirname, '../../../extension/public')
const loadText = vi.fn(async (file: string) => readFileSync(resolve(publicDir, file), 'utf8'))

let store: Store
beforeEach(() => {
  store = createStore(memoryKv(), memoryKv())
  loadText.mockClear()
})

describe('ensureDefaults', () => {
  it('adds the five bundled glossaries on first launch, with terms, and makes AI / ML active', async () => {
    expect(await ensureDefaults(store, loadText)).toBe(true)
    const sources = await store.getSources()
    expect(sources.map(s => s.name)).toEqual(DEFAULT_GLOSSARIES.map(g => g.name))
    for (const s of sources) {
      expect(s.termCount).toBeGreaterThan(0)
      expect(await store.getTerms(s.id)).toHaveLength(s.termCount)
    }
    expect(await store.getActiveSourceId()).toBe(sources[0]?.id)
  })

  it('does nothing the second time', async () => {
    await ensureDefaults(store, loadText)
    loadText.mockClear()
    expect(await ensureDefaults(store, loadText)).toBe(false)
    expect(loadText).not.toHaveBeenCalled()
  })

  it('does not bring back a glossary the user deleted', async () => {
    await ensureDefaults(store, loadText)
    const [first, ...rest] = await store.getSources()
    await store.setSources(rest)
    await ensureDefaults(store, loadText)
    expect((await store.getSources()).some(s => s.id === first?.id)).toBe(false)
    expect(await store.getSources()).toHaveLength(4)
  })

  it('skips a bundled glossary that is already there and keeps the chosen active one', async () => {
    await store.setSources([
      { id: 'mine', name: 'AI / ML', type: 'file', url: null, termCount: 0, lastLoaded: '', autoRefresh: false, secured: false, author: null, authorUrl: null },
    ])
    await store.setActiveSourceId('mine')
    await ensureDefaults(store, loadText)
    expect(await store.getSources()).toHaveLength(5)
    expect(await store.getActiveSourceId()).toBe('mine')
    expect(loadText).toHaveBeenCalledTimes(4)
  })

  it('leaves everything unchanged if a file cannot be loaded, so the next launch tries again', async () => {
    const failing = vi.fn(async (file: string) => {
      if (file.startsWith('cyber')) throw new Error('offline')
      return loadText(file)
    })
    await expect(ensureDefaults(store, failing)).rejects.toThrow('offline')
    expect((await store.getPrefs()).hasDefaults).toBeUndefined()
    expect(await store.getSources()).toEqual([])
  })
})
