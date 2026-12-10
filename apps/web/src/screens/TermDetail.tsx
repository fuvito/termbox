import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { Button, Card, Tag, useToast } from '../ui'
import { plain, useT } from '../i18n'
import { Marked } from './Marked'

// One opened term: everything about it, with Copy, Edit and Delete.
export function TermDetail({
  term,
  source,
  query,
  mode,
  onBack,
  onEdit,
  onDelete,
}: {
  term: TermEntry
  source: GlossarySource | undefined
  query: string
  mode: 'term' | 'definition'
  onBack?: () => void
  onEdit?: () => void
  onDelete?: () => void
}) {
  const t = useT()
  const toast = useToast()

  async function copy() {
    try {
      await navigator.clipboard.writeText(term.definition)
      toast(plain(t('search.copied')))
    } catch {
      toast(t('search.copyFailed'))
    }
  }

  return (
    <Card className="tb-detail">
      <div className="tb-stack">
        {onBack && (
          <div>
            <Button variant="ghost" icon="chevronLeft" onClick={onBack}>
              {t('pin.back')}
            </Button>
          </div>
        )}
        <div>
          <h2 className="tb-detail__term">
            <Marked text={term.term} query={mode === 'term' ? query : ''} />
          </h2>
          {term.fullForm && <p className="tb-detail__full">{term.fullForm}</p>}
        </div>
        <div className="tb-row">
          {term.domain && <Tag>{term.domain}</Tag>}
          {source && <Tag tone="source">{source.name}</Tag>}
        </div>
        <p className="tb-detail__definition">
          <Marked text={term.definition} query={mode === 'definition' ? query : ''} />
        </p>
        {term.aliases.length > 0 && (
          <p className="tb-small tb-muted">{t('search.alsoKnownAs', { aliases: term.aliases.join(', ') })}</p>
        )}
        {term.sourceReference && <p className="tb-small tb-muted">{t('search.sourceRef', { ref: term.sourceReference })}</p>}
        {source?.author && (
          <p className="tb-small tb-muted">
            {t('about.author')}:{' '}
            {source.authorUrl ? (
              <a href={source.authorUrl} target="_blank" rel="noopener noreferrer">
                {source.author}
              </a>
            ) : (
              source.author
            )}
          </p>
        )}
        <div className="tb-row">
          <Button icon="copy" onClick={copy}>
            {plain(t('search.context.copy'))}
          </Button>
          {onEdit && (
            <Button icon="pencil" onClick={onEdit}>
              {plain(t('search.context.edit'))}
            </Button>
          )}
          {onDelete && (
            <Button icon="trash" variant="danger" onClick={onDelete}>
              {plain(t('search.context.delete'))}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
