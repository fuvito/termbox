import type { GlossarySource, TermEntry } from '@termbox/core/types'
import { useEffect, useState } from 'react'
import { DesignGallery } from './DesignGallery'
import { Shell } from './Shell'
import { boot } from './boot'
import { I18nProvider, useT } from './i18n'
import { type Route, parseHash } from './route'
import { SearchScreen } from './screens/SearchScreen'
import { store } from './storage/browser'
import { type ThemeMode, applyTheme, systemTheme } from './theme'
import { Card, ToastProvider } from './ui'

interface Library {
  sources: GlossarySource[]
  activeId: string | 'all' | null
}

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
  const [library, setLibrary] = useState<Library | null>(null)
  const [terms, setTerms] = useState<TermEntry[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  useEffect(() => applyTheme(theme), [theme])
  useEffect(() => {
    boot().then(setLibrary, () => setFailed(true))
  }, [])
  // The terms of the active glossary (or all of them), reloaded when the choice changes.
  useEffect(() => {
    if (!library) return
    let stale = false
    store.loadGlossary(library.sources, library.activeId).then(loaded => {
      if (!stale) setTerms(loaded)
    })
    return () => {
      stale = true
    }
  }, [library])

  function selectSource(id: string | 'all') {
    void store.setActiveSourceId(id)
    setLibrary(l => (l ? { ...l, activeId: id } : l))
  }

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
          onSelectSource={selectSource}
        />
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
