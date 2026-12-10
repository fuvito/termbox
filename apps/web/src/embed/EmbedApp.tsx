import { groupByLetter } from '@termbox/core/browse'
import { importGlossary } from '@termbox/core/import'
import { LinkError } from '@termbox/core/link'
import { rankTerms } from '@termbox/core/search'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { downloadGlossary } from '../download'
import { describeImportError } from '../errors'
import { useT } from '../i18n'
import { ResultItem } from '../screens/ResultItem'
import { RESULT_PAGE } from '../screens/searchHelpers'
import { TermDetail } from '../screens/TermDetail'
import { Button, SearchField, Segmented } from '../ui'
import type { EmbedParams } from './params'

// The page's main landmark when the embed is opened on its own. Inside another website's page, which has
// its own main, a second one would confuse screen readers, so the embed is a named region there.
const framed = typeof window !== 'undefined' && window.self !== window.top
function Page({ label, children }: { label: string; children: ReactNode }) {
  return framed ? (
    <section className="tb-embed" aria-label={label}>
      {children}
    </section>
  ) : (
    <main className="tb-embed">{children}</main>
  )
}

type Mode = 'term' | 'definition'
type View = 'search' | 'browse'
const letterId = (letter: string) => `tb-letter-${letter === '#' ? 'other' : letter}`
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
  const [view, setView] = useState<View>(params.view)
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
  const groups = useMemo(() => (view === 'browse' ? groupByLetter(terms) : []), [terms, view])
  const selected = terms.find(x => x.id === selectedId)

  const powered = (
    <p className="tb-embed__powered tb-small">
      <a href="https://fuatyazar.com/termbox" target="_blank" rel="noopener noreferrer">
        {t('embed.powered')}
      </a>
    </p>
  )

  if (data.status === 'loading') {
    return (
      <Page label={t('search.title')}>
        <h1 className="tb-sr">{t('search.title')}</h1>
        <p className="tb-muted" role="status">
          {t('search.loading')}
        </p>
      </Page>
    )
  }
  if (data.status === 'error') {
    return (
      <Page label={t('search.title')}>
        <h1 className="tb-sr">{t('search.title')}</h1>
        <p role="alert" className="tb-alert">
          {data.message}
        </p>
        {powered}
      </Page>
    )
  }

  if (selected) {
    return (
      <Page label={data.source.name}>
        <h1 className="tb-sr">{data.source.name}</h1>
        <TermDetail
          term={selected}
          source={data.source}
          query={query}
          mode={mode}
          onBack={() => {
            setSelectedId(null)
            if (view === 'search') setTimeout(() => inputRef.current?.focus(), 0)
          }}
        />
        {powered}
      </Page>
    )
  }

  const hasQuery = query.trim() !== ''
  const change = (q: string) => {
    setQuery(q)
    setLimit(RESULT_PAGE)
  }
  return (
    <Page label={data.source.name}>
      <h1 className="tb-embed__title">{data.source.name}</h1>
      <p className="tb-small tb-muted">{t('embed.count', { count: terms.length })}</p>
      <div className="tb-stack">
        <Segmented<View>
          label={t('embed.view')}
          value={view}
          onChange={setView}
          options={[
            { value: 'search', label: t('embed.view.search') },
            { value: 'browse', label: t('embed.view.browse') },
          ]}
        />
        {view === 'browse' ? (
          <>
            <nav className="tb-letters" aria-label={t('browse.title')}>
              {groups.map(g => (
                <button
                  key={g.letter}
                  type="button"
                  className="tb-letters__btn"
                  aria-label={t('browse.jump', { letter: g.letter === '#' ? '0–9 / #' : g.letter })}
                  onClick={() => document.getElementById(letterId(g.letter))?.scrollIntoView({ block: 'start' })}
                >
                  {g.letter}
                </button>
              ))}
            </nav>
            {groups.map(g => (
              <section key={g.letter} className="tb-letter-group">
                <h2 id={letterId(g.letter)} className="tb-letter">
                  {g.letter}
                </h2>
                <ul className="tb-results">
                  {g.terms.map(r => (
                    <li key={r.id}>
                      <ResultItem r={r} selected={false} sourceName={undefined} onOpen={() => setSelectedId(r.id)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
      {powered}
    </Page>
  )
}
