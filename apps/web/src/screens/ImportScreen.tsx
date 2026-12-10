import { findExistingSource, parseSourceUrl } from '@termbox/core/link'
import type { GlossarySource } from '@termbox/core/types'
import { useState } from 'react'
import { describeImportError } from '../errors'
import { useT } from '../i18n'
import { Button, Card, useToast } from '../ui'
import { AlreadyHaveError, type GlossaryActions } from '../useLibrary'

// Opened from a link (#/import?url=...), for example a button on a website. Anyone can make such a
// link, so nothing is downloaded until the person has seen the address and chosen to add it.
export function ImportScreen({
  url,
  sources,
  loading,
  actions,
}: {
  url: string | undefined
  sources: GlossarySource[]
  loading: boolean
  actions: GlossaryActions
}) {
  const t = useT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // exactly what will be requested (a GitHub file page becomes the file itself)
  let target: URL | null = null
  try {
    if (url) target = parseSourceUrl(url)
  } catch {}
  const existing = target && !busy ? findExistingSource(sources, target.href) : undefined

  const open = (id: string) => {
    actions.select(id)
    window.location.hash = '#/'
  }

  async function add() {
    if (!target) return
    setBusy(true)
    setError(null)
    try {
      const s = await actions.addAddress(target.href, t('autoName.default'))
      toast(t('glossaries.added', { name: s.name, count: s.termCount }))
      window.location.hash = '#/'
    } catch (e) {
      if (e instanceof AlreadyHaveError) open(e.source.id)
      else setError(describeImportError(t, e))
      setBusy(false)
    }
  }

  return (
    <div className="tb-stack tb-import">
      <h1 className="tb-h1">{t('import.title')}</h1>
      {!target ? (
        <Card>
          <div className="tb-stack">
            <p role="alert" className="tb-alert">
              {t('import.error.invalidUrl')}
            </p>
            <div>
              <a className="tb-btn" href="#/glossaries">
                {t('header.manageSources')}
              </a>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="tb-stack">
            <h2 className="tb-h2">{t('import.confirm')}</h2>
            <p className="tb-importaddress" data-testid="import-address">
              <strong>{target.host}</strong>
              <span className="tb-muted">{target.pathname + target.search}</span>
            </p>
            <p className="tb-small tb-muted">{t('import.warning')}</p>
            {existing ? (
              <p role="status">
                {t('import.exists', { name: existing.name })}{' '}
                <Button variant="ghost" onClick={() => open(existing.id)}>
                  {t('import.open')}
                </Button>
              </p>
            ) : (
              <div className="tb-row">
                <Button variant="primary" icon="download" disabled={busy || loading} onClick={() => void add()}>
                  {busy ? t('glossaries.working') : t('import.add')}
                </Button>
                <a className="tb-btn" href="#/glossaries">
                  {t('pin.cancel')}
                </a>
              </div>
            )}
            {error && (
              <p role="alert" className="tb-alert">
                {error}
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
