import { matchedAlias } from '@termbox/core/highlight'
import type { SearchResult } from '@termbox/core/search'
import type { TermEntry } from '@termbox/core/types'
import { plain, useT } from '../i18n'
import { Tag } from '../ui'
import { Marked } from './Marked'

// One term in a list (search results and Browse A–Z). A plain term has no match to highlight.
export function ResultItem({
  r,
  query = '',
  mode = 'term',
  selected,
  sourceName,
  onOpen,
}: {
  r: TermEntry & Partial<Pick<SearchResult, 'matchType'>>
  query?: string
  mode?: 'term' | 'definition'
  selected: boolean
  sourceName: string | undefined
  onOpen: () => void
}) {
  const t = useT()
  const alias = r.matchType === 'alias' && mode === 'term' ? matchedAlias(r, query) : null
  return (
    <button type="button" className="tb-result" data-term-id={r.id} aria-current={selected ? 'true' : undefined} onClick={onOpen}>
      <span className="tb-result__head">
        <span className="tb-term">
          <Marked text={r.term} query={mode === 'term' ? query : ''} />
        </span>
        {r.fullForm && <span className="tb-result__full">{r.fullForm}</span>}
      </span>
      {(r.domain || sourceName) && (
        <span className="tb-row">
          {r.domain && <Tag>{r.domain}</Tag>}
          {sourceName && <Tag tone="source">{sourceName}</Tag>}
        </span>
      )}
      {alias && <span className="tb-small tb-muted">{plain(t('search.matchedAlias', { alias }))}</span>}
      <span className="tb-result__snippet">
        <Marked text={r.definition} query={mode === 'definition' ? query : ''} />
      </span>
    </button>
  )
}
