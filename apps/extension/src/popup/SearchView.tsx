import { matchedAlias } from '@termbox/core/highlight'
import { plainLabel } from '@termbox/core/labels'
import { rankTerms, type SearchResult } from '@termbox/core/search'
import { BRAND } from '@termbox/core/tokens'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocale } from '../locale'
import { countChange, getSecureTerms, getSessionDek, getSources, getTerms, setSecureTerms, setSources, setTerms, setActiveSourceId } from '../storage'
import { HeaderMenu } from './HeaderMenu'
import { LanguageModal } from './LanguageModal'
import { Icon, Marked, type Prefs, RESULT_PAGE, type Theme } from './shared'

export function SearchView({
  sources,
  activeSourceId,
  glossary,
  unlockedSources,
  onOpenSources,
  onOpenBrowse,
  onOpenAbout,
  onReload,
  onRequestUnlock,
  theme,
  prefs,
  size,
  setSize,
}: {
  sources: GlossarySource[]
  activeSourceId: string | 'all' | null
  glossary: TermEntry[]
  unlockedSources: Set<string>
  onOpenSources: () => void
  onOpenBrowse: () => void
  onOpenAbout: () => void
  onReload: () => Promise<void>
  onRequestUnlock: (sourceId: string) => void
  theme: Theme
  prefs: Prefs
  size: { w: number; h: number }
  setSize: (v: { w: number; h: number }) => void
}) {
  const [query, setQuery] = useState(() => {
    try { return localStorage.getItem('lastQuery') ?? '' } catch { return '' }
  })
  const [searchMode, setSearchMode] = useState<'term' | 'definition'>(() => {
    try { return (localStorage.getItem('lastSearchMode') as 'term' | 'definition') ?? 'term' } catch { return 'term' }
  })
  const [limit, setLimit] = useState(RESULT_PAGE)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<{ id: string; x: number; y: number } | null>(null)
  const [showLangModal, setShowLangModal] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ term: '', fullForm: '', definition: '' })
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    if (!contextMenu) return
    const close = () => { setContextMenu(null); setConfirmDeleteId(null) }
    document.addEventListener('click', close)
    document.addEventListener('contextmenu', close)
    return () => { document.removeEventListener('click', close); document.removeEventListener('contextmenu', close) }
  }, [contextMenu])

  function copyDefinition(id: string, definition: string) {
    void navigator.clipboard.writeText(definition).then(() => {
      setCopiedId(id)
      setTimeout(() => setCopiedId(prev => prev === id ? null : prev), 1500)
    })
  }

  function openContextMenu(e: React.MouseEvent, r: SearchResult) {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ id: r.id, x: e.clientX, y: e.clientY })
  }

  function startEdit(r: SearchResult) {
    setEditingId(r.id)
    setEditForm({ term: r.term, fullForm: r.fullForm ?? '', definition: r.definition })
    setContextMenu(null)
  }

  async function handleEditSave(r: SearchResult) {
    if (!editForm.term.trim() || !editForm.definition.trim()) return
    const patch = { term: editForm.term.trim(), fullForm: editForm.fullForm.trim() || null, definition: editForm.definition.trim() }
    const src = sources.find(s => s.id === r.sourceId)
    if (src?.secured) {
      const dek = await getSessionDek(r.sourceId)
      if (!dek) return
      const terms = await getSecureTerms(r.sourceId, dek)
      await setSecureTerms(r.sourceId, terms.map(t => t.id === r.id ? { ...t, ...patch } : t), dek)
    } else {
      const terms = await getTerms(r.sourceId)
      await setTerms(r.sourceId, terms.map(t => t.id === r.id ? { ...t, ...patch } : t))
    }
    await countChange()
    setEditingId(null)
    await onReload()
  }

  async function handleTermDelete(r: SearchResult) {
    const src = sources.find(s => s.id === r.sourceId)
    let updated: TermEntry[]
    if (src?.secured) {
      const dek = await getSessionDek(r.sourceId)
      if (!dek) return
      const terms = await getSecureTerms(r.sourceId, dek)
      updated = terms.filter(t => t.id !== r.id)
      await setSecureTerms(r.sourceId, updated, dek)
    } else {
      const terms = await getTerms(r.sourceId)
      updated = terms.filter(t => t.id !== r.id)
      await setTerms(r.sourceId, updated)
    }
    await setSources((await getSources()).map(s => s.id === r.sourceId ? { ...s, termCount: updated.length } : s))
    await countChange()
    setContextMenu(null)
    setConfirmDeleteId(null)
    await onReload()
  }

  const fs = prefs.fontSize
  const { t, locale } = useLocale()


  // remembered for the next time the popup opens, once typing pauses
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (query.trim()) localStorage.setItem('lastQuery', query.trim())
        else localStorage.removeItem('lastQuery')
      } catch {}
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  const makeResizer = (edges: { right?: boolean; left?: boolean; bottom?: boolean }) => (e: React.MouseEvent) => {
    e.preventDefault()
    // movementX/Y are screenX-based deltas, unaffected by the popup window
    // repositioning that happens when Chrome re-anchors a right-anchored popup.
    // Left-edge resize inverts movementX: dragging left (negative) widens the popup.
    let w = size.w, h = size.h
    const onMove = (ev: MouseEvent) => {
      if (edges.right)  w = Math.max(280, Math.min(700, w + ev.movementX))
      if (edges.left)   w = Math.max(280, Math.min(700, w - ev.movementX))
      if (edges.bottom) h = Math.max(220, Math.min(550, h + ev.movementY))
      setSize({ w: Math.round(w), h: Math.round(h) })
    }
    const onUp = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  const noSources = sources.length === 0
  const activeSrc = activeSourceId && activeSourceId !== 'all'
    ? sources.find(s => s.id === activeSourceId) ?? sources[0]
    : null
  const activeIsLocked = activeSrc?.secured && !unlockedSources.has(activeSrc.id)
  const canSearch = query.trim().length >= 1 && !noSources && !activeIsLocked

  // The box does not exist until the glossaries have loaded, so focus it when it appears (and again
  // after an unlock). The first time, select a remembered search so typing replaces it.
  const firstFocus = useRef(true)
  const boxShown = !noSources && !activeIsLocked
  useEffect(() => {
    const box = inputRef.current
    if (!boxShown || !box) return
    box.focus()
    if (firstFocus.current) {
      box.select()
      firstFocus.current = false
    }
  }, [boxShown])
  // With no results to focus, a scrolling area needs to be focusable itself, or the keyboard cannot scroll it
  // (it happens when something such as the backup reminder takes room above it).
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el) setOverflows(el.scrollHeight > el.clientHeight)
  })

  // results follow the query, mode and glossary, so nothing goes stale when one changes
  const { results, hasMore, total } = useMemo(
    () => canSearch ? rankTerms(glossary, query, searchMode, limit) : { results: [] as SearchResult[], hasMore: false, total: 0 },
    [canSearch, glossary, query, searchMode, limit],
  )
  const hasSearched = canSearch && (searchMode === 'term' || query.trim().length >= 2)
  const sourceMap = Object.fromEntries(sources.map(s => [s.id, s.name]))
  const showSourceBadge = sources.length > 1

  const activeSourceLabel =
    sources.length === 0 ? null
    : activeSourceId === 'all' ? t('search.allSources')
    : sources.find(s => s.id === activeSourceId)?.name ?? sources[0]?.name ?? null

  const hdrBtn: React.CSSProperties = {
    background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: 8, color: '#fff', cursor: 'pointer',
    width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
    fontFamily: 'inherit',
  }
  const actionBtn: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 8,
    padding: '4px 10px', fontSize: fs - 2, color: theme.secondary, cursor: 'pointer', fontFamily: 'inherit',
  }
  const edgeH:  React.CSSProperties = { position: 'absolute', bottom: 0, left: 14, right: 14, height: 5, cursor: 'ns-resize', zIndex: 10 }
  const edgeVR: React.CSSProperties = { position: 'absolute', top: 0, right: 0, width: 5, bottom: 14, cursor: 'ew-resize', zIndex: 10 }
  const edgeVL: React.CSSProperties = { position: 'absolute', top: 0, left: 0,  width: 5, bottom: 14, cursor: 'ew-resize', zIndex: 10 }

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', width: '100%', height: '100%', background: theme.bg, overflow: 'hidden' }}>

      {/* Resize handles — pointer-only drag controls, no keyboard equivalent */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drag handle */}
      <div style={edgeH}  onMouseDown={makeResizer({ bottom: true })} />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drag handle */}
      <div style={edgeVR} onMouseDown={makeResizer({ right: true })} />
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drag handle */}
      <div style={edgeVL} onMouseDown={makeResizer({ left: true })} />
      {/* Bottom-right corner */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drag handle */}
      <div
        onMouseDown={makeResizer({ right: true, bottom: true })}
        style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, cursor: 'nwse-resize', zIndex: 11 }}>
        <svg aria-hidden="true" width="9" height="9" viewBox="0 0 9 9" style={{ position: 'absolute', right: 2, bottom: 2 }}>
          <path d="M9 3 L3 9 M9 6 L6 9 M9 0 L0 9" stroke={theme.muted} strokeWidth="1.2" opacity="0.5" />
        </svg>
      </div>
      {/* Bottom-left corner */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drag handle */}
      <div
        onMouseDown={makeResizer({ left: true, bottom: true })}
        style={{ position: 'absolute', left: 0, bottom: 0, width: 14, height: 14, cursor: 'nesw-resize', zIndex: 11 }}>
        <svg aria-hidden="true" width="9" height="9" viewBox="0 0 9 9" style={{ position: 'absolute', left: 2, bottom: 2 }}>
          <path d="M0 3 L6 9 M0 6 L3 9 M0 0 L9 9" stroke={theme.muted} strokeWidth="1.2" opacity="0.5" />
        </svg>
      </div>

      {/* Header */}
      <header style={{ background: BRAND, padding: '10px 12px 10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <h1 style={{ margin: 0, fontWeight: 700, color: '#fff', fontSize: 20, letterSpacing: '-0.3px' }}>TermBox</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" onClick={onOpenBrowse} style={hdrBtn} title={t('header.browseAZ')} aria-label={t('header.browseAZ')}>
            <Icon name="list" size={19} />
          </button>
          <button type="button" onClick={onOpenSources} style={hdrBtn} title={t('header.manageSources')} aria-label={t('header.manageSources')}>
            <Icon name="book" size={19} />
          </button>
          <HeaderMenu prefs={prefs} onOpenAbout={onOpenAbout} onOpenLanguage={() => setShowLangModal(true)}
            language={locale} t={t} theme={theme} button={hdrBtn} />
        </div>
      </header>
      {showLangModal && (
        <LanguageModal theme={theme} prefs={prefs} onClose={() => setShowLangModal(false)} />
      )}

      {/* Empty state when no sources */}
      {noSources ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 20px', background: theme.bg }}>
          <svg aria-hidden="true" width="48" height="48" fill="none" stroke={theme.muted} strokeWidth={1.2} viewBox="0 0 24 24" style={{ marginBottom: 16, opacity: 0.45 }}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <line x1="10" y1="9" x2="8" y2="9" />
          </svg>
          <p style={{ fontSize: fs, color: theme.muted, marginBottom: 16, textAlign: 'center', lineHeight: 1.5 }}>
            {t('search.empty.body')}
          </p>
          <button type="button"
            onClick={onOpenSources}
            style={{ background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 20px', fontSize: fs, cursor: 'pointer' }}>
            {t('search.empty.addGlossary')}
          </button>
        </div>
      ) : activeIsLocked ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 20px', background: theme.bg }}>
          <span style={{ fontSize: 40, marginBottom: 14 }}>🔒</span>
          <p style={{ fontSize: fs, color: theme.text, fontWeight: 600, margin: '0 0 6px', textAlign: 'center' }}>
            {t('search.lockedTitle', { name: activeSrc?.name ?? '' })}
          </p>
          <p style={{ fontSize: fs - 1, color: theme.muted, margin: '0 0 20px', textAlign: 'center', lineHeight: 1.5 }}>
            {t('search.lockedBody')}
          </p>
          <button type="button"
            onClick={() => { if (activeSrc) onRequestUnlock(activeSrc.id) }}
            style={{ background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '9px 24px', fontSize: fs, cursor: 'pointer' }}>
            {t('search.enterPin')}
          </button>
        </div>
      ) : (
        <>
          {/* Search panel */}
          <div style={{ background: theme.surface, padding: '12px 14px', borderBottom: `1px solid ${theme.border}`, flexShrink: 0 }}>
            {activeSourceLabel && (
              // A real list of glossaries: changing glossary is one choice here, not a trip to the
              // Glossaries screen. The last entry opens that screen.
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', maxWidth: '100%', marginBottom: 10 }}>
                <span aria-hidden="true" style={{ position: 'absolute', left: 10, display: 'flex', pointerEvents: 'none', color: theme.secondary }}>
                  <Icon name="book" size={13} />
                </span>
                <select
                  value={activeSourceId === 'all' ? 'all' : (sources.find(s => s.id === activeSourceId)?.id ?? sources[0]?.id ?? '')}
                  aria-label={t('search.glossary')}
                  onChange={e => {
                    const id = e.target.value
                    if (id === '__manage') { onOpenSources(); return }
                    void setActiveSourceId(id).then(onReload)
                  }}
                  style={{
                    appearance: 'none', maxWidth: '100%', padding: '4px 28px 4px 28px',
                    border: `1px solid ${theme.border}`, borderRadius: 999, background: theme.bg, color: theme.secondary,
                    fontSize: fs - 1, fontFamily: 'inherit', cursor: 'pointer', textOverflow: 'ellipsis',
                  }}>
                  {sources.length > 1 && (
                    <option value="all">{t('search.allSources')} ({sources.reduce((n, x) => n + x.termCount, 0)})</option>
                  )}
                  {sources.map(x => (
                    <option key={x.id} value={x.id}>{x.secured ? '🔒 ' : ''}{x.name}</option>
                  ))}
                  <option value="__manage">{t('header.manageSources')}…</option>
                </select>
                <span aria-hidden="true" style={{ position: 'absolute', right: 9, display: 'flex', pointerEvents: 'none', color: theme.secondary }}>
                  <Icon name="chevronDown" size={13} />
                </span>
              </div>
            )}
            <div className="tb-field" style={{
              display: 'flex', alignItems: 'center', gap: 8, height: 42, padding: '0 6px 0 12px', borderRadius: 12,
              border: `1px solid ${theme.fieldBorder}`, background: theme.bg, color: theme.muted,
            }}>
              <Icon name="search" size={18} />
              <input
                ref={inputRef}
                type="text"
                placeholder={t('search.placeholder')}
                aria-label={t('search.placeholder')}
                value={query}
                onChange={e => { setQuery(e.target.value); setLimit(RESULT_PAGE) }}
                style={{
                  flex: 1, minWidth: 0, border: 'none', background: 'transparent', color: theme.text,
                  fontSize: fs + 1, outline: 'none', fontFamily: 'inherit',
                }}
              />
              {query.length > 0 && (
                <button type="button" title={t('search.clearSearch')} aria-label={t('search.clearSearch')}
                  onClick={() => {
                    setQuery('')
                    setLimit(RESULT_PAGE)
                    inputRef.current?.focus()
                  }}
                  style={{
                    background: 'none', border: 'none', borderRadius: 8, width: 30, height: 30, cursor: 'pointer',
                    color: theme.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
            <div style={{ display: 'flex', marginTop: 10, background: theme.bg, borderRadius: 10, padding: 3, border: `1px solid ${theme.border}` }}>
              {(['term', 'definition'] as const).map(mode => (
                <button key={mode} type="button" aria-pressed={searchMode === mode}
                  onClick={() => { setSearchMode(mode); setLimit(RESULT_PAGE); try { localStorage.setItem('lastSearchMode', mode) } catch {} }}
                  style={{
                    flex: 1, padding: '6px 0', fontSize: fs - 1, border: 'none', borderRadius: 8,
                    cursor: 'pointer', fontFamily: 'inherit',
                    background: searchMode === mode ? BRAND : 'transparent',
                    color: searchMode === mode ? '#fff' : theme.secondary,
                    fontWeight: searchMode === mode ? 600 : 400,
                    transition: 'background-color 0.15s, color 0.15s',
                  }}>
                  {mode === 'term' ? t('search.mode.term') : t('search.mode.definition')}
                </button>
              ))}
            </div>
          </div>

          {/* Results area */}
          <div ref={scrollRef} tabIndex={overflows && results.length === 0 ? 0 : undefined} data-scroll style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
            {!hasSearched && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px 56px', color: theme.muted }}>
                <svg aria-hidden="true" width="54" height="54" fill="none" stroke="currentColor" strokeWidth={1.2} viewBox="0 0 24 24" style={{ marginBottom: 12, opacity: 0.35 }}>
                  <circle cx={11} cy={11} r={8} />
                  <path d="m21 21-4.35-4.35" strokeLinecap="round" />
                </svg>
                <p style={{ fontSize: fs, margin: 0 }}>{t('search.idle')}</p>
              </div>
            )}

            {/* read out by screen readers whenever the results change */}
            <div role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
              {hasSearched && results.length > 0 ? t('search.resultCount', { count: hasMore ? `${results.length} / ${total}` : `${results.length}` }) : ''}
            </div>

            {hasSearched && results.length === 0 && (
              <p role="status" style={{ fontSize: fs, color: theme.muted, padding: '14px 16px', overflowWrap: 'anywhere' }}>
                {t('search.noResults', { query })}
              </p>
            )}

            {results.length > 0 && (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {results.map(r => (
                  <li
                    key={r.id}
                    style={{
                      padding: '12px 16px', borderBottom: `1px solid ${theme.border}`,
                      cursor: editingId === r.id ? 'default' : 'pointer',
                      background: expanded === r.id || hoveredId === r.id ? theme.bg : theme.surface,
                      transition: 'background-color 0.1s',
                    }}
                    onMouseEnter={() => { if (editingId !== r.id) setHoveredId(r.id) }}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => { if (editingId === r.id) return; if (prefs.copyOnOpen) copyDefinition(r.id, r.definition); setExpanded(expanded === r.id ? null : r.id) }}
                    onContextMenu={e => openContextMenu(e, r)}
                    tabIndex={editingId === r.id ? -1 : 0}
                    onKeyDown={(e) => { if (editingId === r.id || e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (prefs.copyOnOpen) copyDefinition(r.id, r.definition); setExpanded(expanded === r.id ? null : r.id) } }}>

                    {editingId === r.id ? (
                      /* ── Inline edit form ── */
                      // biome-ignore lint/a11y/noStaticElementInteractions: stop propagation wrapper only
                      <div role="presentation" style={{ display: 'flex', flexDirection: 'column', gap: 6 }} onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
                        {/* biome-ignore lint/a11y/noAutofocus: focus moves to edit field when inline edit opens */}
                        <input autoFocus value={editForm.term}
                          onChange={e => setEditForm(f => ({ ...f, term: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Escape') setEditingId(null) }}
                          placeholder={t('search.edit.termPlaceholder')}
                          style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 5, padding: '5px 8px', fontSize: fs - 1, background: theme.bg, color: theme.text, outline: 'none' }} />
                        <input value={editForm.fullForm}
                          onChange={e => setEditForm(f => ({ ...f, fullForm: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Escape') setEditingId(null) }}
                          placeholder={t('search.edit.fullFormPlaceholder')}
                          style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 5, padding: '5px 8px', fontSize: fs - 1, background: theme.bg, color: theme.text, outline: 'none' }} />
                        <input value={editForm.definition}
                          onChange={e => setEditForm(f => ({ ...f, definition: e.target.value }))}
                          onKeyDown={e => { if (e.key === 'Enter' && editForm.term.trim() && editForm.definition.trim()) { void handleEditSave(r) } else if (e.key === 'Escape') setEditingId(null) }}
                          placeholder={t('search.edit.definitionPlaceholder')}
                          style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 5, padding: '5px 8px', fontSize: fs - 1, background: theme.bg, color: theme.text, outline: 'none' }} />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" onClick={() => { void handleEditSave(r) }}
                            disabled={!editForm.term.trim() || !editForm.definition.trim()}
                            style={{ flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 5, padding: '5px 0', fontSize: fs - 1, cursor: 'pointer', opacity: editForm.term.trim() && editForm.definition.trim() ? 1 : 0.5 }}>
                            {t('search.edit.save')}
                          </button>
                          <button type="button" onClick={() => setEditingId(null)}
                            style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 5, padding: '5px 10px', fontSize: fs - 1, cursor: 'pointer', color: theme.secondary }}>
                            {t('search.edit.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── Normal result display ── */
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: fs + 1, color: theme.text }}>{searchMode === 'term' ? <Marked text={r.term} query={query} theme={theme} /> : r.term}</strong>
                          {r.fullForm && (
                            <span style={{ fontSize: fs - 1, color: theme.secondary }}>{r.fullForm}</span>
                          )}
                          {r.domain && (
                            <span style={{ fontSize: fs - 2, color: theme.tagText, background: theme.tag, borderRadius: 999, padding: '2px 9px' }}>
                              {r.domain}
                            </span>
                          )}
                          {showSourceBadge && sourceMap[r.sourceId] && (
                            <span style={{ fontSize: fs - 2, color: theme.secondary, background: theme.border, borderRadius: 4, padding: '1px 6px', marginLeft: 'auto' }}>
                              {sourceMap[r.sourceId]}
                            </span>
                          )}
                        </div>
                        <p style={{
                          fontSize: fs, color: copiedId === r.id ? '#111827' : theme.secondary, lineHeight: 1.55, margin: 0,
                          background: copiedId === r.id ? '#fef9c3' : 'transparent',
                          borderRadius: copiedId === r.id ? 4 : 0,
                          padding: copiedId === r.id ? '3px 5px' : '0',
                        }}>
                          {searchMode === 'definition' ? <Marked text={r.definition} query={query} theme={theme} /> : r.definition}
                        </p>
                        {expanded !== r.id && searchMode === 'term' && r.matchType === 'alias' && matchedAlias(r, query) && (
                          <p style={{ fontSize: fs - 2, color: theme.muted, margin: '6px 0 0' }}>
                            {t('search.matchedAlias', { alias: matchedAlias(r, query) as string })}
                          </p>
                        )}
                        {copiedId === r.id && (
                          <p style={{ fontSize: fs - 2, color: theme.warn, margin: '4px 0 0', textAlign: 'right' }}>
                            {t('search.copied')}
                          </p>
                        )}
                        {expanded === r.id && r.aliases.length > 0 && (
                          <p style={{ fontSize: fs - 2, color: theme.muted, margin: '6px 0 0' }}>
                            {t('search.alsoKnownAs', { aliases: r.aliases.join(', ') })}
                          </p>
                        )}
                        {expanded === r.id && r.sourceReference && (
                          <p style={{ fontSize: fs - 2, color: theme.muted, margin: '4px 0 0' }}>
                            {t('search.sourceRef', { ref: r.sourceReference })}
                          </p>
                        )}
                        {expanded === r.id && (
                          // biome-ignore lint/a11y/noStaticElementInteractions: keeps clicks on the actions from toggling the card
                          <div role="presentation" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
                            {confirmDeleteId === r.id && !contextMenu ? (
                              <>
                                <span style={{ fontSize: fs - 1, color: theme.text, fontWeight: 600, marginRight: 'auto' }}>{t('search.context.deleteThisTerm')}</span>
                                <button type="button" onClick={() => { void handleTermDelete(r) }}
                                  style={{ ...actionBtn, background: theme.error, borderColor: theme.error, color: '#fff' }}>
                                  {t('search.context.confirm.delete')}
                                </button>
                                <button type="button" onClick={() => setConfirmDeleteId(null)} style={actionBtn}>
                                  {t('search.context.confirm.cancel')}
                                </button>
                              </>
                            ) : (
                              <>
                                <button type="button" onClick={() => copyDefinition(r.id, r.definition)} style={actionBtn}>
                                  <Icon name="copy" size={14} />{t('search.context.copy')}
                                </button>
                                <button type="button" onClick={() => startEdit(r)} style={actionBtn}>
                                  <Icon name="pencil" size={14} />{plainLabel(t('search.context.edit'))}
                                </button>
                                <button type="button" onClick={() => setConfirmDeleteId(r.id)} style={{ ...actionBtn, color: theme.error }}>
                                  <Icon name="trash" size={14} />{plainLabel(t('search.context.delete'))}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {hasMore && (
              <button type="button" onClick={() => setLimit(n => n + RESULT_PAGE)}
                style={{ display: 'block', width: '100%', fontSize: fs - 1, color: theme.primary, background: 'none', border: 'none',
                  borderTop: `1px solid ${theme.border}`, padding: '10px 16px', textAlign: 'center', cursor: 'pointer', fontFamily: 'inherit' }}>
                {t('search.showMore')}
              </button>
            )}
          </div>

          {/* Context menu */}
          {contextMenu && (() => {
            const r = results.find(x => x.id === contextMenu.id)
            if (!r) return null
            const menuW = 130, menuH = 72
            const x = Math.min(contextMenu.x, size.w - menuW - 4)
            const y = Math.min(contextMenu.y, size.h - menuH - 4)
            const menuBtn: React.CSSProperties = {
              display: 'block', width: '100%', textAlign: 'left', background: 'none',
              border: 'none', padding: '8px 14px', fontSize: fs - 1, cursor: 'pointer',
              color: theme.text, fontFamily: 'inherit',
            }
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: stop propagation wrapper only
              <div
                role="presentation"
                onClick={e => e.stopPropagation()}
                onKeyDown={e => e.stopPropagation()}
                style={{
                  position: 'fixed', top: y, left: x, width: menuW,
                  background: theme.surface, border: `1px solid ${theme.border}`,
                  borderRadius: 7, boxShadow: '0 4px 14px rgba(0,0,0,0.18)', zIndex: 200, overflow: 'hidden',
                }}>
                {confirmDeleteId === r.id ? (
                  <div style={{ padding: '10px 14px' }}>
                    <p style={{ fontSize: fs - 2, color: theme.text, margin: '0 0 8px', fontWeight: 600 }}>{t('search.context.deleteThisTerm')}</p>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button"
                        onClick={() => { void handleTermDelete(r) }}
                        style={{ flex: 1, background: theme.error, color: '#fff', border: 'none', borderRadius: 5, padding: '5px 0', fontSize: fs - 2, cursor: 'pointer' }}>
                        {t('search.context.confirm.delete')}
                      </button>
                      <button type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 5, padding: '5px 0', fontSize: fs - 2, cursor: 'pointer', color: theme.secondary }}>
                        {t('search.context.confirm.cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button type="button" style={menuBtn}
                      onMouseEnter={e => (e.currentTarget.style.background = theme.bg)}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      onClick={() => startEdit(r)}>
                      {t('search.context.edit')}
                    </button>
                    <button type="button" style={{ ...menuBtn, color: theme.error }}
                      onMouseEnter={e => (e.currentTarget.style.background = theme.bg)}
                      onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                      onClick={() => setConfirmDeleteId(r.id)}>
                      {t('search.context.delete')}
                    </button>
                  </>
                )}
              </div>
            )
          })()}
        </>
      )}
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

