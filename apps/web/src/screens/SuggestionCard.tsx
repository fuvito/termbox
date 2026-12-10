import { plain, useT } from '../i18n'
import { SUGGESTION_EMAIL, suggestionLink } from '../suggestion'
import { Button, Card, useToast } from '../ui'

// "Send a suggestion": opens the person's mail app, or copies the address for webmail.
export function SuggestionCard() {
  const t = useT()
  const toast = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(SUGGESTION_EMAIL)
      toast(plain(t('search.copied')))
    } catch {
      toast(t('search.copyFailed'))
    }
  }
  return (
    <Card>
      <section className="tb-stack" aria-labelledby="suggest-title">
        <h2 id="suggest-title" className="tb-h2">
          {t('suggest.title')}
        </h2>
        <p>{t('suggest.body', { email: SUGGESTION_EMAIL })}</p>
        <div className="tb-row">
          <a className="tb-btn tb-btn--primary" href={suggestionLink(__APP_VERSION__)}>
            {t('suggest.write')}
          </a>
          <Button icon="copy" onClick={() => void copy()}>
            {t('suggest.copy')}
          </Button>
        </div>
      </section>
    </Card>
  )
}
