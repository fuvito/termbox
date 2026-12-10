// When to nudge the person to make a backup. The data lives only in this browser, so a nudge after
// real work is worth it; but not for someone who only searches, and not again right after a "later".

export const REMINDER_MIN_CHANGES = 5 // changes to glossaries or terms since the last backup
export const REMINDER_QUIET_DAYS = 14 // after a backup, or after "Remind me later"

const DAY = 24 * 60 * 60 * 1000
const older = (iso: string | null, now: Date, days: number) => iso === null || now.getTime() - new Date(iso).getTime() > days * DAY

export function backupReminderDue(
  state: { changes: number; lastBackup: string | null; dismissedAt: string | null },
  now: Date = new Date(),
): boolean {
  if (state.changes < REMINDER_MIN_CHANGES) return false
  return older(state.lastBackup, now, REMINDER_QUIET_DAYS) && older(state.dismissedAt, now, REMINDER_QUIET_DAYS)
}
