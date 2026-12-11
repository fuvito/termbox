import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { I18nProvider } from './I18nProvider'
import { useT } from './i18n'
import { useAppUpdate, useInstall } from './pwa'
import { backupReminderDue } from './reminder'
import { isKnownHash, parseHash, type Route } from './route'
import { Shell } from './Shell'
import { AboutScreen } from './screens/AboutScreen'
import { BackupReminder } from './screens/BackupReminder'
import { BrowseScreen } from './screens/BrowseScreen'
import { GlossariesScreen } from './screens/GlossariesScreen'
import { HelpScreen } from './screens/HelpScreen'
import { ImportScreen } from './screens/ImportScreen'
import { SearchScreen } from './screens/SearchScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { Welcome } from './screens/Welcome'
import { resolveTheme } from './settings'
import { systemTheme } from './theme'
import { Card, ToastProvider } from './ui'
import { useLibrary } from './useLibrary'
import { type PrefsActions, type PrefsState, usePrefs } from './usePrefs'

// Development only: the bundler removes this (and the gallery) from the production build.
const DesignGallery = import.meta.env.DEV
  ? lazy(() => import('./DesignGallery').then(m => ({ default: m.DesignGallery })))
  : null

export function App() {
  const { prefs, actions } = usePrefs()
  return (
    <I18nProvider locale={prefs.locale} packs={prefs.packs}>
      <ToastProvider>
        <Screens prefs={prefs} prefActions={actions} />
      </ToastProvider>
    </I18nProvider>
  )
}

function Screens({ prefs, prefActions }: { prefs: PrefsState; prefActions: PrefsActions }) {
  const t = useT()
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const { library, terms, unlocked, failed, actions, pin } = useLibrary(prefActions.countChange, prefs.autoLock)
  const applyUpdate = useAppUpdate()
  const install = useInstall()

  useEffect(() => {
    const onChange = () => {
      // an address that matches no screen goes back to search
      if (!isKnownHash(window.location.hash)) window.location.replace('#/')
      setRoute(parseHash(window.location.hash))
    }
    window.addEventListener('hashchange', onChange)
    onChange() // the address may have changed between the first render and now
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  // Each screen has its own page title, and a page change moves focus to the page heading, so
  // screen readers announce where the person is and keyboard users start at the top.
  const pageTitle: Partial<Record<Route['name'], string>> = {
    browse: t('browse.title'),
    glossaries: t('glossaries.title'),
    import: t('import.title'),
    settings: t('settings.title'),
    help: t('help.title'),
    about: t('header.about'),
  }
  const title = pageTitle[route.name]
  useEffect(() => {
    document.title = title ? `${title} – TermBox` : 'TermBox'
  }, [title])
  const shown = useRef(route.name)
  useEffect(() => {
    if (shown.current === route.name) return // first render, or a re-run of this effect
    shown.current = route.name
    const heading = document.querySelector<HTMLElement>('#tb-main h1')
    const target = heading ?? document.getElementById('tb-main')
    if (heading && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
    target?.focus({ preventScroll: false })
  }, [route.name])

  const reminder =
    prefs.ready &&
    ['search', 'browse', 'glossaries'].includes(route.name) &&
    backupReminderDue({ changes: prefs.changes, lastBackup: prefs.lastBackup, dismissedAt: prefs.reminderDismissedAt })
  const dark = resolveTheme(prefs.theme, systemTheme() === 'dark') === 'dark'
  return (
    <Shell
      onUpdate={applyUpdate}
      menuItems={[
        {
          label: dark ? t('header.lightMode') : t('header.darkMode'),
          icon: dark ? 'sun' : 'moon',
          onSelect: () => prefActions.setTheme(dark ? 'light' : 'dark'),
        },
        ...(install.canInstall
          ? [{ label: t('app.install'), icon: 'download' as const, onSelect: () => void install.install() }]
          : []),
        {
          label: prefs.lastBackup
            ? t('menu.backupLast', { date: new Date(prefs.lastBackup).toLocaleDateString() })
            : t('menu.backupNever'),
          icon: 'download',
          onSelect: () => { window.location.hash = '#/settings' },
        },
        { label: t('settings.title'), icon: 'sliders', onSelect: () => { window.location.hash = '#/settings' } },
        { label: t('header.help'), icon: 'help', onSelect: () => { window.location.hash = '#/help' } },
        { label: t('header.about'), icon: 'info', onSelect: () => { window.location.hash = '#/about' } },
        ...(import.meta.env.DEV
          ? [{ label: 'Design gallery', icon: 'sliders' as const, onSelect: () => { window.location.hash = '#/design' } }]
          : []),
      ]}
    >
      {reminder && (
        <BackupReminder
          changes={prefs.changes}
          neverBackedUp={prefs.lastBackup === null}
          onBackup={() => {
            void actions.backup().then(() => prefActions.markBackup())
          }}
          onLater={prefActions.dismissReminder}
        />
      )}
      {failed ? (
        <Card>
          <p role="alert">{t('app.storageFailed')}</p>
          <p>
            <button type="button" className="tb-btn" onClick={() => window.location.reload()}>
              {t('app.retry')}
            </button>
          </p>
        </Card>
      ) : route.name === 'design' && DesignGallery ? (
        <Suspense fallback={null}>
          <DesignGallery />
        </Suspense>
      ) : route.name === 'search' ? (
        <>
          {prefs.ready && !prefs.welcomeSeen && <Welcome onDismiss={() => prefActions.setWelcomeSeen(true)} />}
          <SearchScreen
          sources={library?.sources ?? []}
          activeId={library?.activeId ?? null}
          terms={terms}
          loading={library === null}
          unlocked={unlocked}
          pin={pin}
          onSelectSource={actions.select}
          onSaveTerm={async (sourceId, draft, termId) => {
            await actions.saveTerm(sourceId, draft, termId)
          }}
          onSaveTerms={actions.saveTerms}
          onDeleteTerm={actions.deleteTerm}
          copyOnOpen={prefs.copyOnOpen}
        />
        </>
      ) : route.name === 'browse' ? (
        <BrowseScreen
          sources={library?.sources ?? []}
          activeId={library?.activeId ?? null}
          terms={terms}
          loading={library === null}
          unlocked={unlocked}
          pin={pin}
          onSelectSource={actions.select}
          onSaveTerm={async (sourceId, draft, termId) => {
            await actions.saveTerm(sourceId, draft, termId)
          }}
          onSaveTerms={actions.saveTerms}
          onDeleteTerm={actions.deleteTerm}
          copyOnOpen={prefs.copyOnOpen}
        />
      ) : route.name === 'import' ? (
        <ImportScreen url={route.params.url} sources={library?.sources ?? []} loading={library === null} actions={actions} />
      ) : route.name === 'about' ? (
        <AboutScreen sources={library?.sources ?? []} packs={prefs.packs} />
      ) : route.name === 'help' ? (
        <HelpScreen onShowWelcome={() => { prefActions.setWelcomeSeen(false); window.location.hash = '#/' }} />
      ) : route.name === 'settings' ? (
        <SettingsScreen prefs={prefs} actions={prefActions} library={actions} ready={library !== null} app={install} />
      ) : route.name === 'glossaries' && library ? (
        <GlossariesScreen sources={library.sources} activeId={library.activeId} actions={actions} unlocked={unlocked} pin={pin} />
      ) : (
        // the glossaries screen while the library opens
        <div className="tb-stack" aria-busy="true">
          <h1 className="tb-h1">{t('glossaries.title')}</h1>
          <Card>
            <p className="tb-muted" role="status">
              {t('search.loading')}
            </p>
          </Card>
        </div>
      )}
    </Shell>
  )
}
