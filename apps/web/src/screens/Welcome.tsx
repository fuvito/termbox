import type { IconName } from '@termbox/core/icons'
import { useT } from '../i18n'
import { Button, Card, Icon } from '../ui'

const STEPS: { icon: IconName; key: string }[] = [
  { icon: 'search', key: 'welcome.step1' },
  { icon: 'plus', key: 'welcome.step2' },
  { icon: 'download', key: 'welcome.step3' },
]

// Three short steps for a first visit, shown above the search. It does not block anything: dismiss
// it, or open Help. Help can bring it back.
export function Welcome({ onDismiss }: { onDismiss: () => void }) {
  const t = useT()
  return (
    <Card className="tb-welcome">
      <section className="tb-stack" aria-labelledby="welcome-title">
        <h2 id="welcome-title" className="tb-h2">
          {t('welcome.title')}
        </h2>
        <p className="tb-muted">{t('welcome.intro')}</p>
        <ol className="tb-steps">
          {STEPS.map(s => (
            <li key={s.key}>
              <span className="tb-steps__icon">
                <Icon name={s.icon} size={20} />
              </span>
              <span>
                <strong>{t(`${s.key}.title`)}</strong>
                <br />
                <span className="tb-secondary">{t(`${s.key}.body`)}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="tb-row">
          <Button variant="primary" onClick={onDismiss}>
            {t('welcome.start')}
          </Button>
          <Button
            onClick={() => {
              onDismiss()
              window.location.hash = '#/help'
            }}
          >
            {t('welcome.help')}
          </Button>
        </div>
      </section>
    </Card>
  )
}
