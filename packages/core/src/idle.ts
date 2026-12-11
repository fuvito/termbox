// Idle lock: protected glossaries lock after a time without use. `minutes` is the choice from
// Settings; a negative number means never.
export const IDLE_LOCK_CHOICES = [1, 5, 15, 30, -1] as const
export const DEFAULT_IDLE_LOCK = 15

export const idleExpired = (lastActive: number, now: number, minutes: number): boolean =>
  minutes >= 0 && now - lastActive >= minutes * 60_000
