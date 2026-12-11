import { describe, expect, it } from 'vitest'
import { backupReminderDue, REMINDER_MIN_CHANGES } from './reminder'

const NOW = new Date('2026-12-20T12:00:00Z')
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000).toISOString()
const state = (over: Partial<Parameters<typeof backupReminderDue>[0]> = {}) => ({ changes: 10, lastBackup: null, dismissedAt: null, ...over })

describe('backupReminderDue', () => {
  it('is quiet until enough has changed, then asks when there was never a backup', () => {
    expect(backupReminderDue(state({ changes: REMINDER_MIN_CHANGES - 1 }), NOW)).toBe(false)
    expect(backupReminderDue(state({ changes: REMINDER_MIN_CHANGES }), NOW)).toBe(true)
  })
  it('waits 14 days after a backup and after "later"', () => {
    expect(backupReminderDue(state({ lastBackup: daysAgo(14) }), NOW)).toBe(false)
    expect(backupReminderDue(state({ lastBackup: daysAgo(15) }), NOW)).toBe(true)
    expect(backupReminderDue(state({ dismissedAt: daysAgo(2) }), NOW)).toBe(false)
    expect(backupReminderDue(state({ dismissedAt: daysAgo(15) }), NOW)).toBe(true)
  })
})
