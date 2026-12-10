import { useEffect, useState } from 'react'
import { DesignGallery } from './DesignGallery'
import { Shell } from './Shell'
import { I18nProvider, useT } from './i18n'
import { type Route, parseHash } from './route'
import { BrowseScreen } from './screens/BrowseScreen'
import { GlossariesScreen } from './screens/GlossariesScreen'
import { SearchScreen } from './screens/SearchScreen'
import { type ThemeMode, applyTheme, systemTheme } from './theme'
import { Card, ToastProvider } from './ui'
import { useLibrary } from './useLibrary'

export function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <Screens />
      </ToastProvider>
    </I18nProvider>
  )
}

function Screens() {
  const t = useT()
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [theme, setTheme] = useState<ThemeMode>(systemTheme)
  const { library, terms, failed, actions } = useLibrary()

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  useEffect(() => applyTheme(theme), [theme])

  const dark = theme === 'dark'
  return (
    <Shell
      menuItems={[
        {
          label: dark ? t('header.lightMode') : t('header.darkMode'),
          icon: dark ? 'sun' : 'moon',
          onSelect: () => setTheme(dark ? 'light' : 'dark'),
        },
        { label: 'Design gallery', icon: 'sliders', onSelect: () => { window.location.hash = '#/design' } },
      ]}
    >
      {failed ? (
        <Card>
          <p role="alert">Could not open the glossary storage in this browser.</p>
        </Card>
      ) : route.name === 'design' ? (
        <DesignGallery />
      ) : route.name === 'search' ? (
        <SearchScreen
          sources={library?.sources ?? []}
          activeId={library?.activeId ?? null}
          terms={terms}
          loading={library === null}
          onSelectSource={actions.select}
          onSaveTerm={async (sourceId, draft, termId) => {
            await actions.saveTerm(sourceId, draft, termId)
          }}
          onDeleteTerm={actions.deleteTerm}
        />
      ) : route.name === 'browse' ? (
        <BrowseScreen
          sources={library?.sources ?? []}
          activeId={library?.activeId ?? null}
          terms={terms}
          loading={library === null}
          onSelectSource={actions.select}
          onSaveTerm={async (sourceId, draft, termId) => {
            await actions.saveTerm(sourceId, draft, termId)
          }}
          onDeleteTerm={actions.deleteTerm}
        />
      ) : route.name === 'glossaries' && library ? (
        <GlossariesScreen sources={library.sources} activeId={library.activeId} actions={actions} />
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
