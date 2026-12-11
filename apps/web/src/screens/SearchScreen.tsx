import type { TermDraft } from '@termbox/core/edit'
import { rankTerms } from '@termbox/core/search'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Button, Card, EmptyState, SearchField, Segmented } from '../ui'
import type { PinActions } from '../useLibrary'
import { useWide } from '../useWide'
import { GlossaryPicker } from './GlossaryPicker'
import { LockedNotice } from './LockedNotice'
import { ResultItem } from './ResultItem'
import { nextIndex, pickExamples, RESULT_PAGE } from './searchHelpers'
import { TermDetail } from './TermDetail'
import { useCopyDefinition } from './useCopyDefinition'
import { useTermEditing } from './useTermEditing'

type Mode = 'term' | 'definition'

// The search screen. It gets the library as input and never touches storage itself, so the same
// screen can later power the embeddable version (docs/WEB-TASKLIST.md, section 11).
export function SearchScreen(props: SearchProps) {
  const t = useT()
  return (
    <>
      <h1 className="tb-sr">{t('search.title')}</h1>
      <SearchBody {...props} />
    </>
  )
}

interface SearchProps {
  sources: GlossarySource[]
  activeId: string | 'all' | null
  terms: TermEntry[]
  loading: boolean
  unlocked: string[]
  pin: PinActions
  onSelectSource: (id: string | 'all') => void
  onSaveTerm: (sourceId: string, draft: TermDraft, termId: string | null) => Promise<void>
  onSaveTerms: (sourceId: string, drafts: TermDraft[]) => Promise<void>
  onDeleteTerm: (sourceId: string, termId: string) => Promise<void>
  copyOnOpen: boolean
}

function SearchBody({
  sources,
  activeId,
  terms,
  loading,
  unlocked,
  pin,
  onSelectSource,
  onSaveTerm,
  onSaveTerms,
  onDeleteTerm,
  copyOnOpen,
}: SearchProps) {
  const t = useT()
  const copy = useCopyDefinition()
  const wide = useWide()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<Mode>('term')
  const [limit, setLimit] = useState(RESULT_PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [opened, setOpened] = useState(0) // goes up each time a term is opened, moves focus to it
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const active = activeId === 'all' ? undefined : (sources.find(s => s.id === activeId) ?? sources[0])
  const pickerValue = activeId === 'all' ? 'all' : (active?.id ?? '')
  const locked = !!active?.secured && activeId !== 'all' && !unlocked.includes(active.id)

  const { results, hasMore, total } = useMemo(() => rankTerms(terms, query, mode, limit), [terms, query, mode, limit])
  const hasQuery = query.trim() !== ''
  // Wide screens always show a term on the right; phones show one only after a tap.
  const selected = results.find(r => r.id === selectedId) ?? (wide ? results[0] : undefined)
  const showDetailOnly = !wide && selectedId !== null && selected !== undefined
  const examples = useMemo(() => pickExamples(terms), [terms])
  const target = activeId !== 'all' && active && !locked ? active : undefined // where a new term goes
  const { sourceById, canEdit, add, addMany, edit, remove, dialogs } = useTermEditing({
    sources,
    unlocked,
    target,
    terms,
    onSaveTerm,
    onSaveTerms,
    onDeleteTerm,
    onDeleted: () => setSelectedId(null),
  })

  // "/" jumps to the search box, as on many sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      if (el.closest('input, textarea, select, [contenteditable], dialog')) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function change(q: string) {
    setQuery(q)
    setLimit(RESULT_PAGE)
    setSelectedId(null)
  }

  function focusResult(i: number) {
    listRef.current?.querySelectorAll<HTMLElement>('.tb-result')[i]?.focus()
  }

  function onListKey(e: React.KeyboardEvent<HTMLUListElement>) {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>('.tb-result')]
    const i = items.indexOf(document.activeElement as HTMLElement)
    e.preventDefault()
    if (e.key === 'ArrowUp' && i === 0) inputRef.current?.focus()
    else items[nextIndex(i, e.key as 'ArrowDown', items.length)]?.focus()
  }

  if (loading) {
    return (
      <div className="tb-stack">
        <p className="tb-muted" role="status">
          {t('search.loading')}
        </p>
        <div className="tb-skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    )
  }

  if (sources.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="book"
          title={t('search.empty.body')}
          action={
            <a className="tb-btn tb-btn--primary" href="#/glossaries">
              {t('search.empty.addGlossary')}
            </a>
          }
        />
      </Card>
    )
  }

  if (showDetailOnly && selected) {
    return (
      <>
        <TermDetail
          term={selected}
          source={sourceById.get(selected.sourceId)}
          query={query}
          mode={mode}
          focusSignal={opened}
          onBack={() => {
            setSelectedId(null)
            // give focus back to the search box so the keyboard user can continue
            setTimeout(() => inputRef.current?.focus(), 0)
          }}
          onEdit={canEdit(selected) ? () => edit(selected) : undefined}
          onDelete={canEdit(selected) ? () => remove(selected) : undefined}
        />
        {dialogs}
      </>
    )
  }

  const controls = (
    <div className="tb-stack">
      <GlossaryPicker
        sources={sources}
        value={pickerValue}
        onChange={id => {
          onSelectSource(id)
          change('')
        }}
        onAddTerm={target ? () => add() : undefined}
            onAddMany={target ? addMany : undefined}
      />
      <SearchField
        value={query}
        onChange={change}
        label={t('search.placeholder')}
        placeholder={t('search.placeholder')}
        clearLabel={t('search.clearSearch')}
        hint="/"
        inputRef={inputRef}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' && results.length > 0) {
            e.preventDefault()
            focusResult(0)
          }
        }}
      />
      <Segmented<Mode>
        label={t('search.placeholder')}
        value={mode}
        onChange={m => { setMode(m); setLimit(RESULT_PAGE); setSelectedId(null) }}
        options={[
          { value: 'term', label: t('search.mode.term') },
          { value: 'definition', label: t('search.mode.definition') },
        ]}
      />
      {query.trim() === '' && <p className="tb-small tb-muted">{t('search.private')}</p>}
    </div>
  )

  const hint =
    locked && active ? (
      <LockedNotice
        source={active}
        title={t('search.lockedTitle', { name: active.name })}
        body={t('search.lockedBody')}
        buttonLabel={t('pin.unlockButton')}
        pin={pin}
      />
    ) : (
      <Card>
        <EmptyState icon="search" title={t('search.idle')}>
          {examples.length > 0 && (
            <span className="tb-examples">
              <span className="tb-small tb-muted">{t('search.try')}</span>
              {examples.map(ex => (
                <Button key={ex} onClick={() => { change(ex); inputRef.current?.focus() }}>
                  {ex}
                </Button>
              ))}
            </span>
          )}
        </EmptyState>
      </Card>
    )

  const list = hasQuery && !locked && (
    <>
      <p className="tb-sr" role="status">
        {results.length === 0 ? t('search.noResults', { query }) : t('search.resultCount', { count: results.length })}
      </p>
      {results.length === 0 ? (
        <div className="tb-stack">
          <p className="tb-noresults">{t('search.noResults', { query: shortQuery(query) })}</p>
          {target && (
            <div>
              <Button icon="plus" onClick={() => add(query.trim())}>
                {t('term.addNew', { query: shortQuery(query.trim()), name: target.name })}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <ul className="tb-results" ref={listRef} onKeyDown={onListKey}>
            {results.map(r => (
              <li key={r.id}>
                <ResultItem
                  r={r}
                  query={query}
                  mode={mode}
                  selected={wide && selected?.id === r.id}
                  sourceName={activeId === 'all' ? sourceById.get(r.sourceId)?.name : undefined}
                  onOpen={() => {
                    if (copyOnOpen) copy(r.definition)
                    setSelectedId(r.id)
                    setOpened(n => n + 1)
                  }}
                />
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="tb-row">
              <p className="tb-small tb-muted">{t('search.showing', { shown: results.length, total })}</p>
              <Button onClick={() => setLimit(n => n + RESULT_PAGE)}>{t('search.showMore')}</Button>
            </div>
          )}
        </>
      )}
    </>
  )

  return (
    <div className="tb-split">
      <div className="tb-stack tb-split__list">
        {controls}
        {!wide && (locked || !hasQuery) && hint}
        {list}
      </div>
      {dialogs}
      {wide && (
        <div className="tb-split__detail">
          {selected ? (
            <TermDetail
              term={selected}
              source={sourceById.get(selected.sourceId)}
              query={query}
              mode={mode}
              focusSignal={opened}
              onReturn={() => listRef.current?.querySelector<HTMLElement>(`[data-term-id="${selected.id}"]`)?.focus()}
              onEdit={canEdit(selected) ? () => edit(selected) : undefined}
              onDelete={canEdit(selected) ? () => remove(selected) : undefined}
            />
          ) : (
            hint
          )}
        </div>
      )}
    </div>
  )
}

// A pasted address or long token would fill the screen when quoted back.
function shortQuery(q: string): string {
  return q.length > 40 ? `${q.slice(0, 40)}…` : q
}
