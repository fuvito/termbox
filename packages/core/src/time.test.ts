import { describe, expect, it } from 'vitest'
import { createT } from './i18n'
import { timeAgo } from './time'

describe('timeAgo', () => {
  const t = createT({})
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

  it('picks the largest fitting unit', () => {
    expect(timeAgo(t, ago(0))).toBe('just now')
    expect(timeAgo(t, ago(5))).toBe('5m ago')
    expect(timeAgo(t, ago(180))).toBe('3h ago')
    expect(timeAgo(t, ago(60 * 48))).toBe('2d ago')
  })
})
