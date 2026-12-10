import { termEntriesToCsv, termEntriesToSourcePackJson } from '@termbox/core/csv'
import { addTerm as appendTerm, isCompleteDraft } from '@termbox/core/edit'
import { importGlossary, uniqueName } from '@termbox/core/import'
import { timeAgo } from '@termbox/core/time'
import { BRAND, DARK } from '@termbox/core/tokens'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useRef, useState } from 'react'
import { useLocale } from '../locale'
import { BackupError } from '@termbox/core/backup'
import { looksLikeBackup, makeBackup, restoreFromBackup } from '../backup'
import { RowMenu } from './RowMenu'
import { clearSessionDek, deleteEncryptedBlob, deleteSecureMeta, deleteTerms, getSecureTerms, getSessionDek, getSources, getTerms, setActiveSourceId, setSecureTerms, setSources, setTerms, StorageError } from '../storage'
import { BackButton, describeStorageError, Icon, loadFromFile, type Prefs, type Theme } from './shared'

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
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [newGlossaryMode, setNewGlossaryMode] = useState(false)
  const [newGlossaryName, setNewGlossaryName] = useState('')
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

  async function restoreBackupContent(content: string) {
    setLoadingId('backup')
    try {
      const { added, skipped } = await restoreFromBackup(content)
      setNotice(t('backup.done', { added, skipped }))
      await onReload()
    } catch (err) {
      setError(err instanceof StorageError ? describeStorageError(t, err) : err instanceof BackupError ? t('backup.error') : (err as Error).message || t('sources.error.failedToLoad'))
    } finally {
      setLoadingId(null)
    }
  }

  async function handleBackup() {
    setError(null)
    setNotice(null)
    try {
      const { filename, text } = await makeBackup()
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8;' }))
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
      setNotice(`${t('backup.create')}: ${filename}`)
    } catch (err) {
      setError((err as Error).message || t('sources.error.failedToLoad'))
    }
  }

  // A file chosen with "Add from file" or "Restore from backup": a backup file is restored, anything else is imported.
  function openFilePicker() {
    if (isFirefox) {
      void chrome.windows.create({ url: chrome.runtime.getURL('importer.html'), type: 'popup', width: 380, height: 200 })
    } else {
      fileInputRef.current?.click()
    }
  }

  async function importFileContent(content: string, filename: string, currentSources: GlossarySource[] = sources) {
    if (looksLikeBackup(content)) { await restoreBackupContent(content); return }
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
              <RowMenu label={t('sources.actions')} theme={theme} fs={fs} disabled={isBusy} button={iconBtn}
                actions={[
                  { label: t('sources.addTerm.title'), onSelect: () => {
                    if (isLocked(source.id)) { onRequestUnlock(source.id, () => { resetFooter(); setAddTermSourceId(source.id) }); return }
                    resetFooter(); setAddTermSourceId(source.id)
                  } },
                  { label: t('sources.download.csv'), onSelect: () => { void handleDownload(source) } },
                  { label: t('sources.download.json'), onSelect: () => { void handleDownloadJson(source) } },
                  { label: t('sources.delete.title'), danger: true, onSelect: () => setConfirmDeleteSourceId(source.id) },
                ]} />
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

        {/* Backup */}
        <section aria-labelledby="backup-title" style={{ margin: '14px', padding: '12px', border: `1px solid ${theme.border}`, borderRadius: 8, background: theme.surface }}>
          <h2 id="backup-title" style={{ fontSize: fs, fontWeight: 700, color: theme.text, margin: '0 0 6px' }}>{t('backup.title')}</h2>
          <p style={{ fontSize: fs - 2, color: theme.secondary, lineHeight: 1.5, margin: '0 0 10px' }}>{t('backup.warning')}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => { void handleBackup() }} disabled={isBusy || sources.length === 0}
              style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '7px 6px', fontSize: fs - 1, cursor: 'pointer', color: theme.text, fontFamily: 'inherit', opacity: isBusy || sources.length === 0 ? 0.5 : 1 }}>
              {t('backup.create')}
            </button>
            <button type="button" onClick={openFilePicker} disabled={isBusy}
              style={{ flex: 1, background: 'none', border: `1px solid ${theme.border}`, borderRadius: 6, padding: '7px 6px', fontSize: fs - 1, cursor: 'pointer', color: theme.text, fontFamily: 'inherit', opacity: isBusy ? 0.5 : 1 }}>
              {t('backup.restore')}
            </button>
          </div>
          <p role="status" style={{ fontSize: fs - 2, color: theme.secondary, margin: notice ? '8px 0 0' : 0 }}>{notice}</p>
        </section>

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
              style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <input
              type="text" placeholder={t('sources.addTerm.fullFormPlaceholder')} value={newTerm.fullForm}
              onChange={e => setNewTerm(prev => ({ ...prev, fullForm: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
            />
            <textarea
              placeholder={t('sources.addTerm.definitionPlaceholder')} value={newTerm.definition} rows={3}
              onChange={e => setNewTerm(prev => ({ ...prev, definition: e.target.value }))}
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && newTerm.term.trim() && newTerm.definition.trim()) { e.preventDefault(); void handleAddTerm() } else if (e.key === 'Escape') resetFooter() }}
              style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text, fontFamily: 'inherit', resize: 'vertical', maxHeight: 120 }}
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
              style={{ border: `1px solid ${theme.fieldBorder}`, borderRadius: 6, padding: '7px 10px', fontSize: fs, outline: 'none', background: theme.bg, color: theme.text }}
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

        ) : (
          /* ── Default buttons ── */
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button"
              onClick={openFilePicker}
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

