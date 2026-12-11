import { devInitReady } from './chrome-mock'
import '@fontsource-variable/inter'
import { DARK, LIGHT } from '@termbox/core/tokens'
import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { StrictMode, useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { type Locale, LocaleCtx, makeT, BUILTIN_LOCALES } from './locale'
import { AboutView } from './popup/AboutView'
import { BrowseView } from './popup/BrowseView'
import { PinModal, type PinModalMode } from './popup/PinModal'
import { SearchView } from './popup/SearchView'
import { BackupReminder } from './popup/BackupReminder'
import { saveBackupFile } from './popup/backupFile'
import { SourcesView } from './popup/SourcesView'
import { type Prefs, prefersDark, useStoredPref } from './popup/shared'
import { backupReminderDue } from '@termbox/core/reminder'
import { type BackupState, clearSessionDek, dismissReminder, getBackupState, deleteEncryptedBlob, deleteSecureMeta, getActiveSourceId, getLastActivity, getSecureTerms, getSessionDek, getSources, loadGlossary, setSessionDek, setSources, setTerms, StorageError, touchActivity } from './storage'

type Screen = 'search' | 'sources' | 'about' | 'browse'

interface AppData {
  sources: GlossarySource[]
  activeSourceId: string | 'all' | null
  glossary: TermEntry[]
  backup: BackupState
}

function App() {
  const [dark, setDark] = useStoredPref('pref_dark', prefersDark())
  const [fontSize, setFontSize] = useStoredPref('pref_fontSize', 13)
  const [locale, setLocale] = useStoredPref<Locale>('pref_locale', 'en')
  const [copyOnOpen, setCopyOnOpen] = useStoredPref('pref_copyOnOpen', true)
  const [autoLock, setAutoLock] = useStoredPref('pref_autoLock', 15)
  const theme = dark ? DARK : LIGHT
  const prefs: Prefs = { dark, setDark, fontSize, setFontSize, copyOnOpen, setCopyOnOpen, autoLock, setAutoLock }

  const [rawSize, setSize] = useStoredPref<{ w: number; h: number }>('pref_size', { w: 360, h: 420 })
  // Clamp stored value to safe bounds — prevents clips when an old value exceeds Chrome's popup cap
  const size = { w: Math.max(280, Math.min(700, rawSize.w)), h: Math.max(220, Math.min(550, rawSize.h)) }

  const [screen, setScreen] = useState<Screen>('search')
  const [appData, setAppData] = useState<AppData>({ sources: [], activeSourceId: null, glossary: [], backup: { lastBackup: null, changes: 0, dismissedAt: null } })
  const [unlockedSources, setUnlockedSources] = useState<Set<string>>(new Set())
  const [pinModal, setPinModal] = useState<{ mode: PinModalMode; sourceId: string; then?: () => void } | null>(null)

  useEffect(() => { document.body.style.background = theme.bg }, [theme.bg])

  useEffect(() => {
    // Width must be set explicitly to override popup.html's min-width rule.
    // Height is left to the browser — it auto-sizes to the outer div's height.
    document.body.style.width = `${size.w}px`
  }, [size.w])

  const reload = useCallback(async () => {
    const srcs = await getSources()
    const rawActive = await getActiveSourceId()
    const effectiveId: string | 'all' | null =
      rawActive === 'all' ? 'all'
      : rawActive && srcs.some(s => s.id === rawActive) ? rawActive
      : srcs.length > 0 ? 'all'
      : null
    const glossary = await loadGlossary(srcs, effectiveId)
    setAppData({ sources: srcs, activeSourceId: effectiveId, glossary, backup: await getBackupState() })
  }, [])

  // Restore unlocked sources from session storage on mount, unless they have been unused for longer
  // than the person chose: then the keys are removed and the PIN is asked again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once when the popup opens, with the setting as it is then
  useEffect(() => {
    void (async () => {
      const srcs = await getSources()
      const last = await getLastActivity()
      if (autoLock >= 0 && last !== null && Date.now() - last >= autoLock * 60_000) {
        await Promise.all(srcs.filter(s => s.secured).map(s => clearSessionDek(s.id)))
        await reload()
      }
      await touchActivity()
      const ids = await Promise.all(
        srcs.filter(s => s.secured).map(async s => {
          const dek = await getSessionDek(s.id)
          return dek ? s.id : null
        })
      )
      const unlocked = new Set(ids.filter(Boolean) as string[])
      if (unlocked.size > 0) setUnlockedSources(unlocked)
    })()
  }, [])

  // While the popup is open: remember the last use, and lock when nothing was done for the chosen time.
  const lastUse = useRef(Date.now())
  useEffect(() => {
    let lastSaved = 0
    const note = () => {
      lastUse.current = Date.now()
      if (lastUse.current - lastSaved > 10_000) { lastSaved = lastUse.current; void touchActivity() }
    }
    document.addEventListener('pointerdown', note)
    document.addEventListener('keydown', note)
    return () => { document.removeEventListener('pointerdown', note); document.removeEventListener('keydown', note) }
  }, [])
  const unlockedRef = useRef(unlockedSources)
  unlockedRef.current = unlockedSources
  useEffect(() => {
    if (autoLock < 0) return
    const timer = setInterval(() => {
      if (unlockedRef.current.size === 0 || Date.now() - lastUse.current < autoLock * 60_000) return
      void (async () => {
        await Promise.all([...unlockedRef.current].map(id => clearSessionDek(id)))
        setUnlockedSources(new Set())
        await reload()
      })()
    }, 15_000)
    return () => clearInterval(timer)
  }, [autoLock, reload])

  async function handlePinSuccess(sourceId: string, dekHex: string) {
    await setSessionDek(sourceId, dekHex)
    setUnlockedSources(prev => new Set([...prev, sourceId]))
    await reload()
    const cb = pinModal?.then
    setPinModal(null)
    cb?.()
  }

  async function handleLockSource(sourceId: string) {
    await clearSessionDek(sourceId)
    setUnlockedSources(prev => { const n = new Set(prev); n.delete(sourceId); return n })
    await reload()
  }

  async function handleRemoveSecurity(sourceId: string) {
    const dek = await getSessionDek(sourceId)
    if (!dek) return
    const terms = await getSecureTerms(sourceId, dek)
    await setTerms(sourceId, terms)
    await deleteEncryptedBlob(sourceId)
    await deleteSecureMeta(sourceId)
    await clearSessionDek(sourceId)
    const srcs = await getSources()
    await setSources(srcs.map(s => s.id === sourceId ? { ...s, secured: false } : s))
    setUnlockedSources(prev => { const n = new Set(prev); n.delete(sourceId); return n })
    await reload()
  }

  useEffect(() => {
    void devInitReady.then(() => reload())
  }, [reload])

  // Changing screen moves focus to the new screen's title, so a screen reader announces where you
  // are and keyboard use starts at the top. Search focuses its own box.
  const shownScreen = useRef(screen)
  useEffect(() => {
    if (shownScreen.current === screen) return
    shownScreen.current = screen
    document.querySelector<HTMLElement>('[data-screen-title]')?.focus()
  }, [screen])

  // any failed save shows a message, wherever it started
  const [saveProblem, setSaveProblem] = useState<StorageError | null>(null)
  useEffect(() => {
    const onRejected = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof StorageError) {
        e.preventDefault()
        setSaveProblem(e.reason)
      }
    }
    window.addEventListener('unhandledrejection', onRejected)
    return () => window.removeEventListener('unhandledrejection', onRejected)
  }, [])

  // the page language follows the chosen language, so screen readers use the right voice
  useEffect(() => {
    if (BUILTIN_LOCALES.includes(locale)) document.documentElement.lang = locale
    else document.documentElement.removeAttribute('lang') // a custom pack: let the browser decide
  }, [locale])

  const localeCtxValue = { locale, setLocale, t: makeT(locale) }

  return (
    <LocaleCtx.Provider value={localeCtxValue}>
    <div style={{
      width: '100%',
      height: size.h,
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      borderRadius: 12,
    }}>
      {/* One focus style for every screen: fields and buttons used to lose their ring (outline: none) outside Search */}
      <style>{`
        .tb-field:focus-within { border-color: ${theme.focus}; box-shadow: 0 0 0 3px ${theme.focus}55; }
        button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, a:focus-visible,
        [role=menuitem]:focus-visible, li:focus-visible, [data-scroll]:focus-visible { outline: 2px solid ${theme.focus} !important; outline-offset: 1px; }
        .tb-field input:focus-visible { outline: none !important; }
        [data-screen-title]:focus { outline: none; }
      `}</style>
      {saveProblem && (
        <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', padding: '8px 12px', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ flex: 1 }}>{localeCtxValue.t(saveProblem.quota ? 'sources.error.storageFull' : 'sources.error.saveFailed')}</span>
          <button type="button" onClick={() => setSaveProblem(null)} aria-label={localeCtxValue.t('sources.url.dismiss')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 16 }}>×</button>
        </div>
      )}
      {(screen === 'search' || screen === 'sources') && backupReminderDue({ changes: appData.backup.changes, lastBackup: appData.backup.lastBackup, dismissedAt: appData.backup.dismissedAt }) && (
        <BackupReminder
          theme={theme}
          fs={fontSize}
          changes={appData.backup.changes}
          neverBackedUp={appData.backup.lastBackup === null}
          onBackup={() => { void saveBackupFile().then(reload).catch(() => undefined) }}
          onLater={() => { void dismissReminder().then(reload) }}
        />
      )}
      {screen === 'search' && (
        <SearchView
          sources={appData.sources}
          activeSourceId={appData.activeSourceId}
          glossary={appData.glossary}
          unlockedSources={unlockedSources}
          onOpenSources={() => setScreen('sources')}
          onOpenBrowse={() => setScreen('browse')}
          onOpenAbout={() => setScreen('about')}
          onReload={reload}
          onRequestUnlock={sourceId => setPinModal({ mode: 'unlock', sourceId })}
          theme={theme}
          prefs={prefs}
          size={size}
          setSize={setSize}
        />
      )}
      {screen === 'browse' && (
        <BrowseView
          glossary={appData.glossary}
          sources={appData.sources}
          activeSourceId={appData.activeSourceId}
          unlockedSources={unlockedSources}
          onBack={() => setScreen('search')}
          onRequestUnlock={sourceId => setPinModal({ mode: 'unlock', sourceId })}
          theme={theme}
          prefs={prefs}
        />
      )}
      {screen === 'sources' && (
        <SourcesView
          sources={appData.sources}
          activeSourceId={appData.activeSourceId}
          unlockedSources={unlockedSources}
          onBack={() => setScreen('search')}
          onReload={reload}
          onRequestUnlock={(sourceId, then) => setPinModal({ mode: 'unlock', sourceId, then })}
          onRequestSetupPin={sourceId => setPinModal({ mode: 'setup', sourceId })}
          onLockSource={sourceId => { void handleLockSource(sourceId) }}
          onRemoveSecurity={handleRemoveSecurity}
          theme={theme}
          prefs={prefs}
          lastBackup={appData.backup.lastBackup}
        />
      )}
      {pinModal && (
        <PinModal
          mode={pinModal.mode}
          sourceId={pinModal.sourceId}
          sources={appData.sources}
          theme={theme}
          prefs={prefs}
          onSuccess={handlePinSuccess}
          onClose={() => setPinModal(null)}
        />
      )}
      {screen === 'about' && (
        <AboutView
          onBack={() => setScreen('search')}
          theme={theme}
          prefs={prefs}
          sources={appData.sources}
        />
      )}
    </div>
    </LocaleCtx.Provider>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode><App /></StrictMode>,
)
