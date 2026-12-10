import { useT } from '../i18n'
import { Button, Card } from '../ui'

// A dismissible nudge to make a backup, shown above the screens once enough has changed.
export function BackupReminder({
  changes,
  neverBackedUp,
  onBackup,
  onLater,
}: {
  changes: number
  neverBackedUp: boolean
  onBackup: () => void
  onLater: () => void
}) {
  const t = useT()
  return (
    <Card className="tb-reminder">
      <section className="tb-stack" aria-labelledby="reminder-title">
        <h2 id="reminder-title" className="tb-h2">
          {t('reminder.title')}
        </h2>
        <p>{t(neverBackedUp ? 'reminder.bodyNever' : 'reminder.bodySince', { count: changes })}</p>
        <div className="tb-row">
          <Button variant="primary" icon="download" onClick={onBackup}>
            {t('reminder.now')}
          </Button>
          <Button onClick={onLater}>{t('reminder.later')}</Button>
        </div>
      </section>
    </Card>
  )
}
