import { importGlossary } from '@termbox/core/import'
import { LinkError } from '@termbox/core/link'
import { rankTerms } from '@termbox/core/search'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadGlossary } from '../download'
import { describeImportError } from '../errors'
import { useT } from '../i18n'
import { ResultItem } from '../screens/ResultItem'
import { RESULT_PAGE } from '../screens/searchHelpers'
import { TermDetail } from '../screens/TermDetail'
import { Button, SearchField, Segmented } from '../ui'
import type { EmbedParams } from './params'

type Mode = 'term' | 'definition'
type Loaded = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; source: GlossarySource; terms: TermEntry[] }

// The glossary search a website embeds in an iframe: search and copy only. It keeps the glossary in
// memory (nothing is saved, nothing is read from the visitor's own library) and its only request is
// the download of the glossary the publisher named.
export function EmbedApp({ params }: { params: EmbedParams }) {
  const t = useT()
  const [data, setData] = useState<Loaded>({ status: 'loading' })
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<Mode>('term')
  const [limit, setLimit] = useState(RESULT_PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!params.src) return setData({ status: 'error', message: t('embed.noSrc') })
      try {
        const file = await downloadGlossary(params.src)
        const { source, terms } = importGlossary(file.content, file.filename, { id: 'embed', existing: [], fallbackName: 'Glossary' })
        if (cancelled) return
        if (terms.length === 0) return setData({ status: 'error', message: t('import.error.notGlossary') })
        setData({ status: 'ready', source, terms })
      } catch (e) {
        // the app's own wording sends people to "Add from file", which does not exist here
        const message = e instanceof LinkError && e.key === 'import.error.download' ? t('embed.loadFailed') : describeImportError(t, e)
        if (!cancelled) setData({ status: 'error', message })
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [params.src, t])

  const terms = data.status === 'ready' ? data.terms : []
  const { results, hasMore } = useMemo(() => rankTerms(terms, query, mode, limit), [terms, query, mode, limit])
  const selected = results.find(r => r.id === selectedId)

  const powered = (
    <p className="tb-embed__powered tb-small">
      <a href="https://fuatyazar.com/termbox" target="_blank" rel="noopener noreferrer">
        {t('embed.powered')}
      </a>
    </p>
  )

  if (data.status === 'loading') {
    return (
      <main className="tb-embed">
        <h1 className="tb-sr">{t('search.title')}</h1>
        <p className="tb-muted" role="status">
          {t('search.loading')}
        </p>
      </main>
    )
  }
  if (data.status === 'error') {
    return (
      <main className="tb-embed">
        <h1 className="tb-sr">{t('search.title')}</h1>
        <p role="alert" className="tb-alert">
          {data.message}
        </p>
        {powered}
      </main>
    )
  }

  if (selected) {
    return (
      <main className="tb-embed">
        <h1 className="tb-sr">{data.source.name}</h1>
        <TermDetail
          term={selected}
          source={data.source}
          query={query}
          mode={mode}
          onBack={() => {
            setSelectedId(null)
            setTimeout(() => inputRef.current?.focus(), 0)
          }}
        />
        {powered}
      </main>
    )
  }

  const hasQuery = query.trim() !== ''
  const change = (q: string) => {
    setQuery(q)
    setLimit(RESULT_PAGE)
  }
  return (
    <main className="tb-embed">
      <h1 className="tb-embed__title">{data.source.name}</h1>
      <p className="tb-small tb-muted">{t('embed.count', { count: terms.length })}</p>
      <div className="tb-stack">
        <SearchField
          value={query}
          onChange={change}
          label={t('search.placeholder')}
          placeholder={t('search.placeholder')}
          clearLabel={t('search.clearSearch')}
          inputRef={inputRef}
        />
        <Segmented<Mode>
          label={t('search.placeholder')}
          value={mode}
          onChange={m => {
            setMode(m)
            setLimit(RESULT_PAGE)
          }}
          options={[
            { value: 'term', label: t('search.mode.term') },
            { value: 'definition', label: t('search.mode.definition') },
          ]}
        />
        {hasQuery && (
          <>
            <p className="tb-sr" role="status">
              {results.length === 0 ? t('search.noResults', { query }) : t('search.resultCount', { count: results.length })}
            </p>
            {results.length === 0 ? (
              <p className="tb-noresults">{t('search.noResults', { query })}</p>
            ) : (
              <ul className="tb-results">
                {results.map(r => (
                  <li key={r.id}>
                    <ResultItem r={r} query={query} mode={mode} selected={false} sourceName={undefined} onOpen={() => setSelectedId(r.id)} />
                  </li>
                ))}
              </ul>
            )}
            {hasMore && (
              <div className="tb-row">
                <p className="tb-small tb-muted">{t('search.hasMore')}</p>
                <Button onClick={() => setLimit(n => n + RESULT_PAGE)}>{t('search.showMore')}</Button>
              </div>
            )}
          </>
        )}
      </div>
      {powered}
    </main>
  )
}
