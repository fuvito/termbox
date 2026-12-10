import { useEffect, useState } from 'react'
import { DesignGallery } from './DesignGallery'
import { I18nProvider } from './I18nProvider'
import { useT } from './i18n'
import { useAppUpdate, useInstall } from './pwa'
import { backupReminderDue } from './reminder'
import { parseHash, type Route } from './route'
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
  const { library, terms, unlocked, failed, actions, pin } = useLibrary(prefActions.countChange)
  const applyUpdate = useAppUpdate()
  const install = useInstall()

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    onChange() // the address may have changed between the first render and now
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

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
        { label: t('settings.title'), icon: 'sliders', onSelect: () => { window.location.hash = '#/settings' } },
        { label: t('header.help'), icon: 'book', onSelect: () => { window.location.hash = '#/help' } },
        { label: t('header.about'), icon: 'info', onSelect: () => { window.location.hash = '#/about' } },
        { label: 'Design gallery', icon: 'sliders', onSelect: () => { window.location.hash = '#/design' } },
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
          <p role="alert">Could not open the glossary storage in this browser.</p>
        </Card>
      ) : route.name === 'design' ? (
        <DesignGallery />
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
          onDeleteTerm={actions.deleteTerm}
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
          onDeleteTerm={actions.deleteTerm}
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
        // The other screens are built in the next steps of docs/WEB-TASKLIST.md, section 4.
        <Card>
          <h1>Coming soon</h1>
          <p className="tb-muted">
            This screen (<strong>{route.name}</strong>) is not built yet. Version {__APP_VERSION__}.
          </p>
          <p>
            <a href="#/">Back to search</a>
          </p>
        </Card>
      )}
    </Shell>
  )
}
