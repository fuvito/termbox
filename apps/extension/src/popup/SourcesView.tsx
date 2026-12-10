import { csvToTermEntries, parseCsv, termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { addTerm as appendTerm, isCompleteDraft } from '@termbox/core/edit'
import { importGlossary, uniqueName } from '@termbox/core/import'
import { timeAgo } from '@termbox/core/time'
import { BRAND, DARK } from '@termbox/core/tokens'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useRef, useState } from 'react'
import { useLocale } from '../locale'
import { clearSessionDek, deleteEncryptedBlob, deleteSecureMeta, deleteTerms, getSecureTerms, getSessionDek, getSources, getTerms, setActiveSourceId, setSecureTerms, setSources, setTerms, StorageError } from '../storage'
import { BackButton, describeStorageError, Icon, loadFromFile, loadFromUrl, type Prefs, requestOriginPermission, type Theme } from './shared'

export function SourcesView({
  sources,
  activeSourceId,
  unlockedSources,
  onBack,
  onReload,
  onRequestUnlock,
  onRequestSetupPin,
  onLockSource,
  onRemoveSecurity,
  theme,
  prefs,
}: {
  sources: GlossarySource[]
  activeSourceId: string | 'all' | null
  unlockedSources: Set<string>
  onBack: () => void
  onReload: () => Promise<void>
  onRequestUnlock: (sourceId: string, then?: () => void) => void
  onRequestSetupPin: (sourceId: string) => void
  onLockSource: (sourceId: string) => void
  onRemoveSecurity: (sourceId: string) => Promise<void>
  theme: Theme
  prefs: Prefs
}) {
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [newGlossaryMode, setNewGlossaryMode] = useState(false)
  const [newGlossaryName, setNewGlossaryName] = useState('')
  const [downloadMenuId, setDownloadMenuId] = useState<string | null>(null)
  const [addTermSourceId, setAddTermSourceId] = useState<string | null>(null)
  const [newTerm, setNewTerm] = useState({ term: '', fullForm: '', definition: '' })
  const [managingSourceId, setManagingSourceId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [confirmDeleteSourceId, setConfirmDeleteSourceId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fs = prefs.fontSize
  const { t } = useLocale()
  const isBusy = loadingId !== null
  const isFirefox = /Firefox/.test(navigator.userAgent)

  function isLocked(sourceId: string) {
    return sources.find(s => s.id === sourceId)?.secured && !unlockedSources.has(sourceId)
  }

  async function importFileContent(content: string, filename: string, currentSources: GlossarySource[] = sources) {
    const id = crypto.randomUUID()
    setLoadingId(id)
    try {
      const { source, terms } = importGlossary(content, filename, {
        id, existing: currentSources, fallbackName: t('autoName.default'),
      })
      // the terms first: if the storage is full the list of glossaries never mentions a glossary
      // that has no terms
      await setTerms(id, terms)
      try {
        await setSources([...currentSources, source])
      } catch (err) {
        await deleteTerms(id).catch(() => {})
        throw err
      }
      await setActiveSourceId(id)
      await onReload()
    } catch (err) {
      setError(err instanceof StorageError ? describeStorageError(t, err) : (err as Error).message || t('sources.error.failedToLoad'))
    } finally {
      setLoadingId(null)
    }
  }

  // Firefox: popup closes when file dialog opens, so we open a separate importer window.
  // When that window saves the file to storage, pick it up here on mount or via listener.
  // biome-ignore lint/correctness/useExhaustiveDependencies: getSources() reads fresh state; stale importFileContent closure is safe
  useEffect(() => {
    async function checkPending() {
      const res = await chrome.storage.local.get('termbox_pending_import')
      const pending = res.termbox_pending_import as { content: string; filename: string } | undefined
      if (!pending || typeof pending.content !== 'string' || typeof pending.filename !== 'string') return
      await chrome.storage.local.remove('termbox_pending_import')
      const freshSources = await getSources()
      setError(null)
      await importFileContent(pending.content, pending.filename, freshSources)
    }
    void checkPending()
    const listener = (changes: Record<string, chrome.storage.StorageChange>) => {
      if (changes.termbox_pending_import?.newValue) void checkPending()
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function resetFooter() {
    setShowUrlInput(false)
    setNewGlossaryMode(false)
    setAddTermSourceId(null)
    setNewTerm({ term: '', fullForm: '', definition: '' })
    setError(null)
  }

  async function handleCreateGlossary() {
    const name = uniqueName(newGlossaryName.trim() || t('sources.newGlossary.defaultName'), sources)
    const id = crypto.randomUUID()
    const source: GlossarySource = {
      id, name, type: 'file', url: null,
      termCount: 0, lastLoaded: new Date().toISOString(), autoRefresh: false, secured: false,
      author: null, authorUrl: null,
    }
    await setSources([...sources, source])
    await setTerms(id, [])
    await setActiveSourceId(id)
    resetFooter()
    await onReload()
  }

  async function handleAddTerm() {
    if (!addTermSourceId) return
    if (!isCompleteDraft(newTerm)) return
    const src = sources.find(s => s.id === addTermSourceId)
    let existing: TermEntry[]
    let save: (terms: TermEntry[]) => Promise<void>
    if (src?.secured) {
      const dek = await getSessionDek(addTermSourceId)
      if (!dek) return
      existing = await getSecureTerms(addTermSourceId, dek)
      save = terms => setSecureTerms(addTermSourceId, terms, dek)
    } else {
      existing = await getTerms(addTermSourceId)
      save = terms => setTerms(addTermSourceId, terms)
    }
    const updated = appendTerm(existing, newTerm, addTermSourceId)
    await save(updated)
    await setSources(sources.map(s =>
      s.id === addTermSourceId ? { ...s, termCount: updated.length, lastLoaded: new Date().toISOString() } : s
    ))
    setNewTerm({ term: '', fullForm: '', definition: '' })
    await onReload()
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setError(null)
    const text = await loadFromFile(file)
    await importFileContent(text, file.name)
  }

  async function handleRefresh(source: GlossarySource) {
    if (!source.url) return
    setError(null)
    const granted = await requestOriginPermission(source.url)
    if (!granted) {
      setError(t('sources.error.permissionNotGranted'))
      return
    }
    setLoadingId(source.id)
    try {
      const text = await loadFromUrl(source.url)
      const { rows, meta } = parseCsv(text, true)
      const terms = csvToTermEntries(rows, source.id)
      const updated: GlossarySource = { ...source, termCount: terms.length, lastLoaded: new Date().toISOString(), author: meta.author ?? source.author, authorUrl: meta.url ?? source.authorUrl }
      await setSources(sources.map(s => s.id === source.id ? updated : s))
      await setTerms(source.id, terms)
      await onReload()
    } catch (err) {
      setError((err as Error).message || t('sources.error.failedToRefresh'))
    } finally {
      setLoadingId(null)
    }
  }

  async function handleDelete(sourceId: string) {
    if (isLocked(sourceId)) {
      onRequestUnlock(sourceId, () => { void handleDelete(sourceId) })
      return
    }
    const src = sources.find(s => s.id === sourceId)
    const newSources = sources.filter(s => s.id !== sourceId)
    await setSources(newSources)
    if (src?.secured) {
      await deleteEncryptedBlob(sourceId)
      await deleteSecureMeta(sourceId)
      await clearSessionDek(sourceId)
    } else {
      await deleteTerms(sourceId)
    }
    const newActiveId: string | 'all' | null =
      activeSourceId === sourceId
        ? (newSources.length > 0 ? newSources[0].id : null)
        : activeSourceId
    await setActiveSourceId(newActiveId)
    await onReload()
  }

  async function handleSetActive(id: string | 'all') {
    if (id !== 'all' && isLocked(id)) {
      onRequestUnlock(id, () => { void setActiveSourceId(id).then(onReload) })
      return
    }
    await setActiveSourceId(id)
    await onReload()
  }

  async function handleDownload(source: GlossarySource) {
    if (isLocked(source.id)) {
      onRequestUnlock(source.id, () => { void handleDownload(source) })
      return
    }
    let terms: TermEntry[]
    if (source.secured) {
      const dek = await getSessionDek(source.id)
      if (!dek) return
      terms = await getSecureTerms(source.id, dek)
    } else {
      terms = await getTerms(source.id)
    }
    const csv = termEntriesToCsv(terms)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${source.name.toLowerCase().replace(/\s+/g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setDownloadMenuId(null)
  }

  async function handleDownloadJson(source: GlossarySource) {
    if (isLocked(source.id)) {
      onRequestUnlock(source.id, () => { void handleDownloadJson(source) })
      return
    }
    let terms: TermEntry[]
    if (source.secured) {
      const dek = await getSessionDek(source.id)
      if (!dek) return
      terms = await getSecureTerms(source.id, dek)
    } else {
      terms = await getTerms(source.id)
    }
    const json = termEntriesToSourcePackJson(terms, { name: source.name, author: source.author, authorUrl: source.authorUrl })
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${source.name.toLowerCase().replace(/\s+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
    setDownloadMenuId(null)
  }

  const iconBtn: React.CSSProperties = {
    background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center',
    padding: '5px 6px', borderRadius: 8, color: theme.muted, fontSize: 14, lineHeight: 1,
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: theme.bg }}>

      {/* Header */}
      <header style={{ background: BRAND, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <BackButton onBack={onBack} label={t('pin.back')} />
        <h1 data-screen-title tabIndex={-1} style={{ fontWeight: 700, color: '#fff', fontSize: 18, margin: 0 }}>{t('sources.title')}</h1>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>

        {/* All sources toggle */}
        {sources.length > 1 && (
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${theme.border}`, background: theme.surface }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: fs }}>
              <input
                type="radio" name="activeSource"
                checked={activeSourceId === 'all'}
                onChange={() => { void handleSetActive('all') }}
                style={{ accentColor: BRAND, cursor: 'pointer', margin: 0 }}
              />
              <span style={{ color: theme.text, fontWeight: 500 }}>{t('sources.allSources')}</span>
              <span style={{ color: theme.muted, fontSize: fs - 1 }}>
                {t('sources.allSourcesCount', { count: sources.reduce((n, s) => n + s.termCount, 0) })}
              </span>
            </label>
          </div>
        )}

        {/* Source list */}
        {sources.length === 0 && (
          <p style={{ color: theme.muted, fontSize: fs, padding: '20px 14px' }}>{t('sources.noSources')}</p>
        )}
        {sources.map(source => {
          // biome-ignore lint/a11y/noStaticElementInteractions: hover highlight only, child elements are interactive
          return <div key={source.id}
            onMouseEnter={() => setHoveredId(source.id)}
            onMouseLeave={() => setHoveredId(null)}
            style={{
              padding: '10px 14px', borderBottom: `1px solid ${theme.border}`,
              background: hoveredId === source.id ? theme.bg : theme.surface,
              transition: 'background-color 0.1s',
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', minWidth: 0 }}>
                <input
                  type="radio" name="activeSource"
                  checked={activeSourceId === source.id || (sources.length === 1 && activeSourceId !== 'all')}
                  onChange={() => { void handleSetActive(source.id) }}
                  style={{ accentColor: BRAND, cursor: 'pointer', margin: 0, flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: fs, color: theme.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {source.name}
                  </div>
                  <div style={{ fontSize: fs - 2, color: theme.muted, marginTop: 2 }}>
                    {source.termCount !== 1 ? t('sources.termCountPlural', { count: source.termCount }) : t('sources.termCount', { count: source.termCount })} · {t('sources.loadedAgo', { ago: timeAgo(t, source.lastLoaded) })}
                  </div>
                </div>
              </label>
              {/* Lock icon */}
              {(() => {
                const secured = source.secured
                const unlocked = unlockedSources.has(source.id)
                const dark = theme.bg === DARK.bg // the brighter colours need a dark page; on white they are below 3:1
                const color = secured ? (unlocked ? (dark ? '#16a34a' : '#15803d') : (dark ? '#f97316' : '#c2410c')) : theme.muted
                const label = secured
                  ? (unlocked ? t('sources.lock.securedUnlocked') : t('sources.lock.locked'))
                  : t('sources.lock.addPin')
                return (
                  <button type="button" title={label} disabled={isBusy}
                    onClick={() => {
                      if (!secured) { onRequestSetupPin(source.id); return }
                      if (!unlocked) { onRequestUnlock(source.id); return }
                      setManagingSourceId(managingSourceId === source.id ? null : source.id)
                    }}
                    style={{ ...iconBtn, color, opacity: isBusy ? 0.4 : 1 }}>
                    <Icon name={secured && unlocked ? 'unlock' : 'lock'} size={17} />
                  </button>
                )
              })()}
              {source.type === 'url' && (
                <button type="button"
                  onClick={() => { void handleRefresh(source) }}
                  disabled={isBusy}
                  title={t('sources.refresh.title')}
                  style={{ ...iconBtn, opacity: isBusy ? 0.4 : 1 }}>
                  {loadingId === source.id ? '…' : <Icon name="refresh" size={17} />}
                </button>
              )}
              <button type="button"
                onClick={() => {
                  if (isLocked(source.id)) { onRequestUnlock(source.id, () => { resetFooter(); setAddTermSourceId(source.id) }); return }
                  resetFooter(); setAddTermSourceId(source.id)
                }}
                disabled={isBusy}
                title={t('sources.addTerm.title')}
                style={{ ...iconBtn, opacity: isBusy ? 0.4 : 1 }}>
                <Icon name="plus" size={17} />
              </button>
              <div style={{ position: 'relative' }}>
                <button type="button"
                  onClick={() => setDownloadMenuId(downloadMenuId === source.id ? null : source.id)}
                  disabled={isBusy}
                  title={t('sources.download.title')}
                  style={{ ...iconBtn, opacity: isBusy ? 0.4 : 1 }}>
                  <Icon name="download" size={17} />
                </button>
                {downloadMenuId === source.id && (<>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: dismiss overlay */}
                  <div role="presentation"
                    style={{ position: 'fixed', inset: 0, zIndex: 10 }}
                    onClick={() => setDownloadMenuId(null)}
                    onKeyDown={e => { if (e.key === 'Escape') setDownloadMenuId(null) }}
                  />
                  <div role="menu"
                    style={{ position: 'absolute', top: '100%', right: 0, background: theme.surface, border: `1px solid ${theme.border}`, borderRadius: 6, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 11, minWidth: 90, overflow: 'hidden' }}>
                    <button type="button" role="menuitem"
                      onClick={() => { void handleDownload(source) }}
                      style={{ display: 'block', width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: prefs.fontSize - 1, color: theme.text, fontFamily: 'inherit' }}>
                      {t('sources.download.csv')}
                    </button>
                    <button type="button" role="menuitem"
                      onClick={() => { void handleDownloadJson(source) }}
                      style={{ display: 'block', width: '100%', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: prefs.fontSize - 1, color: theme.text, fontFamily: 'inherit' }}>
                      {t('sources.download.json')}
                    </button>
                  </div>
                </>)}
              </div>
              <button type="button"
                onClick={() => setConfirmDeleteSourceId(source.id)}
                disabled={isBusy}
                title={t('sources.delete.title')}
                style={{ ...iconBtn, color: theme.error, opacity: isBusy ? 0.4 : 1 }}>
                <Icon name="trash" size={17} />
              </button>
            </div>
            {/* Lock-manage dropdown for secured+unlocked sources */}
            {managingSourceId === source.id && (
              <div style={{ marginTop: 8, background: theme.bg, border: `1px solid ${theme.border}`, borderRadius: 6, overflow: 'hidden' }}>
                <button type="button"
                  onClick={() => { onLockSource(source.id); setManagingSourceId(null) }}
                  style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '8px 12px', fontSize: fs - 1, cursor: 'pointer', color: theme.text, fontFamily: 'inherit' }}
                  onMouseEnter={e => (e.currentTarget.style.background = theme.surface)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                  {t('sources.lock.lockNow')}
                </button>
                <button type="button"
                  onClick={() => { void onRemoveSecurity(source.id); setManagingSourceId(null) }}
                  style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '8px 12px', fontSize: fs - 1, cursor: 'pointer', color: theme.error, fontFamily: 'inherit', borderTop: `1px solid ${theme.border}` }}
                  onMouseEnter={e => (e.currentTarget.style.background = theme.surface)}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                  {t('sources.lock.removePin')}
                </button>
              </div>
            )}
            {confirmDeleteSourceId === source.id && (
              <div style={{ marginTop: 8, background: theme.bg, border: `1px solid ${theme.error}55`, borderRadius: 6, padding: '10px 12px' }}>
                <p style={{ fontSize: fs - 1, color: theme.text, margin: '0 0 8px', fontWeight: 600 }}>
                  {t('sources.delete.confirm', { name: source.name })}
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button"
                    onClick={() => { void handleDelete(source.id); setConfirmDeleteSourceId(null) }}
                    style={{ flex: 1, background: theme.error, color: '#fff', border: 'none', borderRadius: 5, padding: '6px 0', fontSize: fs - 1, cursor: 'pointer', fontFamily: 'inherit' }}>
                    {t('sources.delete.delete')}
                  </button>
                  <button type="button"
                    onClick={() => setConfirmDeleteSourceId(null)}
                    style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 5, padding: '6px 0', fontSize: fs - 1, cursor: 'pointer', color: theme.secondary, fontFamily: 'inherit' }}>
                    {t('sources.delete.cancel')}
                  </button>
                </div>
              </div>
            )}
          </div>
        })}

        {/* Error */}
        {error && (
          <div style={{ margin: '12px 14px', padding: '10px 12px', background: `${theme.error}18`, borderRadius: 6, border: `1px solid ${theme.error}55` }}>
            <p style={{ fontSize: fs - 1, color: theme.error, lineHeight: 1.5, margin: 0 }}>{error}</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ borderTop: `1px solid ${theme.border}`, padding: 14, background: theme.surface, flexShrink: 0 }}>
        <input ref={fileInputRef} type="file" accept=".csv,.json" style={{ display: 'none' }} onChange={handleFile} />

        {addTermSourceId ? (
          /* ── Add term form ── */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: fs - 1, color: theme.muted }}>
              {t('sources.addTerm.addingTo', { name: sources.find(s => s.id === addTermSourceId)?.name ?? '' })}
            </span>
            <input
              type="text" placeholder={t('sources.addTerm.termPlaceholder')} value={newTerm.term}
              onChange={e => setNewTerm(t => ({ ...t, term: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.inputBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <input
              type="text" placeholder={t('sources.addTerm.fullFormPlaceholder')} value={newTerm.fullForm}
              onChange={e => setNewTerm(prev => ({ ...prev, fullForm: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.inputBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <input
              type="text" placeholder={t('sources.addTerm.definitionPlaceholder')} value={newTerm.definition}
              onChange={e => setNewTerm(prev => ({ ...prev, definition: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Enter' && newTerm.term.trim() && newTerm.definition.trim()) { void handleAddTerm() } else if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.inputBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button"
                onClick={() => { void handleAddTerm() }}
                disabled={!newTerm.term.trim() || !newTerm.definition.trim()}
                style={{
                  flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 6,
                  padding: '8px 0', fontSize: fs,
                  cursor: newTerm.term.trim() && newTerm.definition.trim() ? 'pointer' : 'not-allowed',
                  opacity: newTerm.term.trim() && newTerm.definition.trim() ? 1 : 0.5,
                }}>
                {t('sources.addTerm.add')}
              </button>
              <button type="button" onClick={resetFooter}
                style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary }}>
                {t('sources.addTerm.done')}
              </button>
            </div>
          </div>

        ) : newGlossaryMode ? (
          /* ── New glossary name input ── */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="text" placeholder={t('sources.newGlossary.namePlaceholder')} value={newGlossaryName}
              onChange={e => setNewGlossaryName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { void handleCreateGlossary() } else if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.inputBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button"
                onClick={() => { void handleCreateGlossary() }}
                style={{ flex: 1, background: BRAND, color: '#fff', border: 'none', borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: 'pointer' }}>
                {t('sources.newGlossary.create')}
              </button>
              <button type="button" onClick={resetFooter}
                style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary }}>
                {t('sources.newGlossary.cancel')}
              </button>
            </div>
          </div>

        ) : showUrlInput ? (
          /* ── URL not available notice ── */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ padding: '10px 12px', background: theme.bg, borderRadius: 6, border: `1px solid ${theme.border}` }}>
              <p style={{ fontSize: fs - 1, color: theme.text, margin: '0 0 4px', fontWeight: 600 }}>
                {t('sources.url.notAvailableTitle')}
              </p>
              <p style={{ fontSize: fs - 1, color: theme.secondary, margin: 0, lineHeight: 1.55 }}>
                {t('sources.url.notAvailableBody')}
              </p>
            </div>
            <button type="button" onClick={resetFooter}
              style={{ background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 12px', fontSize: fs, cursor: 'pointer', color: theme.secondary, alignSelf: 'flex-end' }}>
              {t('sources.url.dismiss')}
            </button>
          </div>

        ) : (
          /* ── Default buttons ── */
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button"
              onClick={() => {
                if (isFirefox) {
                  void chrome.windows.create({ url: chrome.runtime.getURL('importer.html'), type: 'popup', width: 380, height: 200 })
                } else {
                  fileInputRef.current?.click()
                }
              }}
              disabled={isBusy}
              style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: isBusy ? 'not-allowed' : 'pointer', color: theme.text, opacity: isBusy ? 0.5 : 1 }}>
              {t('sources.btn.addFromFile')}
            </button>
            <button type="button"
              onClick={() => { resetFooter(); setNewGlossaryMode(true) }}
              disabled={isBusy}
              style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '8px 0', fontSize: fs, cursor: isBusy ? 'not-allowed' : 'pointer', color: theme.text, opacity: isBusy ? 0.5 : 1 }}>
              {t('sources.btn.newGlossary')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── BrowseView ──────────────────────────────────────────────────────────────

