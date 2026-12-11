import { describe, expect, it } from 'vitest'
import { idleExpired } from './idle'

describe('idleExpired', () => {
  it('is false before the time is up and true from then on', () => {
    expect(idleExpired(0, 14 * 60_000, 15)).toBe(false)
    expect(idleExpired(0, 15 * 60_000, 15)).toBe(true)
    expect(idleExpired(0, 99 * 60_000, 15)).toBe(true)
  })
  it('never expires when the choice is negative', () => {
    expect(idleExpired(0, 1e12, -1)).toBe(false)
  })
})
