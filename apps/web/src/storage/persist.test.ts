import { describe, expect, it } from 'vitest'
import { formatBytes, requestPersistence, storageStatus } from './persist'

describe('requestPersistence', () => {
  it('is false when the browser has no storage API', async () => {
    expect(await requestPersistence(undefined)).toBe(false)
    expect(await requestPersistence({})).toBe(false)
  })
  it('returns what the browser answers', async () => {
    expect(await requestPersistence({ persist: async () => true })).toBe(true)
    expect(await requestPersistence({ persist: async () => false })).toBe(false)
  })
  it('is false if the request fails', async () => {
    expect(await requestPersistence({ persist: async () => { throw new Error('no') } })).toBe(false)
  })
})

describe('storageStatus', () => {
  it('reports unknown values when the API is missing', async () => {
    expect(await storageStatus(undefined)).toEqual({ persisted: null, usedBytes: null, quotaBytes: null })
  })
  it('reports persistence, usage and quota', async () => {
    const sm = { persisted: async () => true, estimate: async () => ({ usage: 100, quota: 5000 }) }
    expect(await storageStatus(sm)).toEqual({ persisted: true, usedBytes: 100, quotaBytes: 5000 })
  })
  it('treats a missing usage or quota as unknown', async () => {
    expect(await storageStatus({ estimate: async () => ({}) })).toEqual({
      persisted: null, usedBytes: null, quotaBytes: null,
    })
  })
  it('survives errors from either call', async () => {
    const boom = async () => { throw new Error('no') }
    expect(await storageStatus({ persisted: boom, estimate: boom })).toEqual({
      persisted: null, usedBytes: null, quotaBytes: null,
    })
  })
})

describe('formatBytes', () => {
  it('uses a readable unit', () => {
    expect(formatBytes(500)).toBe('500 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB')
    expect(formatBytes(3 * 1024 * 1024 * 1024)).toBe('3.0 GB')
  })
})
