import { describe, expect, it } from 'vitest'
import { isSafari } from './browser'
import { backupReminderDue, REMINDER_MIN_CHANGES } from './reminder'

const NOW = new Date('2026-12-20T12:00:00Z')
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString()
const state = (over: Partial<Parameters<typeof backupReminderDue>[0]> = {}) => ({ changes: 10, lastBackup: null, dismissedAt: null, ...over })

describe('backupReminderDue', () => {
  it('stays quiet for someone who has hardly changed anything', () => {
    expect(backupReminderDue(state({ changes: 0 }), NOW)).toBe(false)
    expect(backupReminderDue(state({ changes: REMINDER_MIN_CHANGES - 1 }), NOW)).toBe(false)
  })
  it('asks once enough has changed and there never was a backup', () => {
    expect(backupReminderDue(state({ changes: REMINDER_MIN_CHANGES }), NOW)).toBe(true)
  })
  it('does not ask while the last backup is recent', () => {
    expect(backupReminderDue(state({ lastBackup: daysAgo(3) }), NOW)).toBe(false)
    expect(backupReminderDue(state({ lastBackup: daysAgo(14) }), NOW)).toBe(false)
  })
  it('asks again when the last backup is old', () => {
    expect(backupReminderDue(state({ lastBackup: daysAgo(15) }), NOW)).toBe(true)
  })
  it('does not ask again right after Remind me later, but does after two weeks', () => {
    expect(backupReminderDue(state({ dismissedAt: daysAgo(1) }), NOW)).toBe(false)
    expect(backupReminderDue(state({ dismissedAt: daysAgo(15) }), NOW)).toBe(true)
  })
})

describe('isSafari', () => {
  const SAFARI_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15'
  const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
  it('recognises Safari on a Mac and on an iPhone', () => {
    expect(isSafari(SAFARI_MAC)).toBe(true)
    expect(isSafari(SAFARI_IPHONE)).toBe(true)
  })
  it('does not mistake other browsers for it', () => {
    expect(isSafari('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36')).toBe(false)
    expect(isSafari('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0')).toBe(false)
    expect(isSafari('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1')).toBe(false)
    expect(isSafari('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:127.0) Gecko/20100101 Firefox/127.0')).toBe(false)
  })
})
