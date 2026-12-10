import { matchedAlias } from '@termbox/core/highlight'
import { rankTerms, type SearchResult } from '@termbox/core/search'
import type { TermDraft } from '@termbox/core/edit'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { plain, useT } from '../i18n'
import { Button, Card, Dialog, EmptyState, Icon, Segmented, SearchField, Tag, useToast } from '../ui'
import { useWide } from '../useWide'
import { Marked } from './Marked'
import { TermDetail } from './TermDetail'
import { TermFormDialog } from './TermFormDialog'
import { RESULT_PAGE, nextIndex, pickExamples } from './searchHelpers'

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
  onSelectSource: (id: string | 'all') => void
  onSaveTerm: (sourceId: string, draft: TermDraft, termId: string | null) => Promise<void>
  onDeleteTerm: (sourceId: string, termId: string) => Promise<void>
}

function SearchBody({
  sources,
  activeId,
  terms,
  loading,
  onSelectSource,
  onSaveTerm,
  onDeleteTerm,
}: SearchProps) {
  const t = useT()
  const toast = useToast()
  const wide = useWide()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<Mode>('term')
  const [limit, setLimit] = useState(RESULT_PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<{ mode: 'add'; prefill: string } | { mode: 'edit'; term: SearchResult } | null>(null)
  const [deleting, setDeleting] = useState<SearchResult | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const active = activeId === 'all' ? undefined : (sources.find(s => s.id === activeId) ?? sources[0])
  const pickerValue = activeId === 'all' ? 'all' : (active?.id ?? '')
  const sourceById = useMemo(() => new Map(sources.map(s => [s.id, s])), [sources])
  const locked = !!active?.secured && activeId !== 'all' && terms.length === 0

  const { results, hasMore } = useMemo(() => rankTerms(terms, query, mode, limit), [terms, query, mode, limit])
  const hasQuery = query.trim() !== ''
  // Wide screens always show a term on the right; phones show one only after a tap.
  const selected = results.find(r => r.id === selectedId) ?? (wide ? results[0] : undefined)
  const showDetailOnly = !wide && selectedId !== null && selected !== undefined
  const examples = useMemo(() => pickExamples(terms), [terms])
  const target = activeId !== 'all' && active && !active.secured ? active : undefined // where a new term goes
  const formInitial = useMemo<TermDraft | null>(
    () => (form?.mode === 'edit' ? { term: form.term.term, fullForm: form.term.fullForm ?? '', definition: form.term.definition } : null),
    [form],
  )
  const formSource = form?.mode === 'edit' ? sourceById.get(form.term.sourceId) : target
  const canEdit = (r: SearchResult) => !sourceById.get(r.sourceId)?.secured

  async function save(draft: TermDraft) {
    if (!form || !formSource) return
    await onSaveTerm(formSource.id, draft, form.mode === 'edit' ? form.term.id : null)
    toast(t(form.mode === 'edit' ? 'term.saved' : 'term.added', { term: draft.term.trim(), name: formSource.name }))
  }
  async function confirmDelete() {
    const gone = deleting
    setDeleting(null)
    if (!gone) return
    await onDeleteTerm(gone.sourceId, gone.id)
    setSelectedId(null)
    toast(t('term.deleted', { term: gone.term }))
  }

  const dialogs = (
    <>
      <TermFormDialog
        open={form !== null}
        onClose={() => setForm(null)}
        glossaryName={formSource?.name ?? ''}
        initial={formInitial}
        prefillTerm={form?.mode === 'add' ? form.prefill : ''}
        onSave={save}
      />
      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t('search.context.deleteThisTerm')}
        actions={
          <>
            <Button onClick={() => setDeleting(null)}>{t('search.context.confirm.cancel')}</Button>
            <Button variant="danger" onClick={() => void confirmDelete()}>
              {t('search.context.confirm.delete')}
            </Button>
          </>
        }
      >
        <p>
          {deleting ? t('term.deleteBody', { term: deleting.term, name: sourceById.get(deleting.sourceId)?.name ?? '' }) : ''}
        </p>
      </Dialog>
    </>
  )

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
      <p className="tb-muted" role="status">
        {t('search.loading')}
      </p>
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
          onBack={() => {
            setSelectedId(null)
            // give focus back to the search box so the keyboard user can continue
            setTimeout(() => inputRef.current?.focus(), 0)
          }}
          onEdit={canEdit(selected) ? () => setForm({ mode: 'edit', term: selected }) : undefined}
          onDelete={canEdit(selected) ? () => setDeleting(selected) : undefined}
        />
        {dialogs}
      </>
    )
  }

  const controls = (
    <div className="tb-stack">
      <div className="tb-row tb-row--spread">
      <label className="tb-picker">
        <Icon name="book" size={18} />
        <span className="tb-sr">{t('header.manageSources')}</span>
        <select value={pickerValue} onChange={e => { onSelectSource(e.target.value); change('') }}>
          {sources.length > 1 && <option value="all">{t('search.allSources')}</option>}
          {sources.map(s => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="tb-picker__chevron">
          <Icon name="chevronDown" size={16} />
        </span>
      </label>
      {target && (
        <Button variant="ghost" icon="plus" onClick={() => setForm({ mode: 'add', prefill: '' })}>
          {t('sources.addTerm.title')}
        </Button>
      )}
      </div>
      <SearchField
        value={query}
        onChange={change}
        label={t('search.placeholder')}
        placeholder={t('search.placeholder')}
        clearLabel={t('search.clearSearch')}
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
    </div>
  )

  const hint = (
    <Card>
      {locked ? (
        <EmptyState icon="lock" title={t('search.lockedTitle', { name: active?.name ?? '' })}>
          {t('search.lockedBody')}
        </EmptyState>
      ) : (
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
      )}
    </Card>
  )

  const list = hasQuery && (
    <>
      <p className="tb-sr" role="status">
        {results.length === 0 ? t('search.noResults', { query }) : t('search.resultCount', { count: results.length })}
      </p>
      {results.length === 0 ? (
        <div className="tb-stack">
          <p className="tb-noresults">{t('search.noResults', { query })}</p>
          {target && (
            <div>
              <Button icon="plus" onClick={() => setForm({ mode: 'add', prefill: query.trim() })}>
                {t('term.addNew', { query: query.trim(), name: target.name })}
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
                  onOpen={() => setSelectedId(r.id)}
                />
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="tb-row">
              <p className="tb-small tb-muted">{t('search.hasMore')}</p>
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
        {!wide && !hasQuery && hint}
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
              onEdit={canEdit(selected) ? () => setForm({ mode: 'edit', term: selected }) : undefined}
              onDelete={canEdit(selected) ? () => setDeleting(selected) : undefined}
            />
          ) : (
            hint
          )}
        </div>
      )}
    </div>
  )
}

function ResultItem({
  r,
  query,
  mode,
  selected,
  sourceName,
  onOpen,
}: {
  r: SearchResult
  query: string
  mode: Mode
  selected: boolean
  sourceName: string | undefined
  onOpen: () => void
}) {
  const t = useT()
  const alias = r.matchType === 'alias' && mode === 'term' ? matchedAlias(r, query) : null
  return (
    <button type="button" className="tb-result" aria-current={selected ? 'true' : undefined} onClick={onOpen}>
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
