import { BRAND } from '@termbox/core/tokens'
import { useLocale } from '../locale'
import type { Theme } from './shared'

// A slim, dismissible nudge to make a backup, shown above the screens once enough has changed.
export function BackupReminder({ theme, fs, changes, neverBackedUp, onBackup, onLater }: {
  theme: Theme
  fs: number
  changes: number
  neverBackedUp: boolean
  onBackup: () => void
  onLater: () => void
}) {
  const { t } = useLocale()
  const button = { background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '5px 10px', fontSize: fs - 1, cursor: 'pointer', color: theme.text, fontFamily: 'inherit' } as const
  return (
    <section aria-labelledby="reminder-title" style={{ margin: '8px 14px', padding: '10px 12px', border: `1px solid ${theme.border}`, borderRadius: 8, background: theme.surface }}>
      <h2 id="reminder-title" style={{ fontSize: fs, fontWeight: 700, color: theme.text, margin: '0 0 4px' }}>{t('reminder.title')}</h2>
      <p style={{ fontSize: fs - 2, color: theme.secondary, lineHeight: 1.45, margin: '0 0 8px' }}>
        {t(neverBackedUp ? 'reminder.bodyNever' : 'reminder.bodySince', { count: changes })}
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={onBackup} style={{ ...button, background: BRAND, borderColor: BRAND, color: '#fff' }}>{t('reminder.now')}</button>
        <button type="button" onClick={onLater} style={button}>{t('reminder.later')}</button>
      </div>
    </section>
  )
}
