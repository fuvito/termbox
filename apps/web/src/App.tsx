import type { GlossarySource } from '@termbox/core/types'
import { useEffect, useState } from 'react'
import { DesignGallery } from './DesignGallery'
import { Shell } from './Shell'
import { boot } from './boot'
import { type Route, parseHash } from './route'
import { type ThemeMode, applyTheme, systemTheme } from './theme'
import { Card, ToastProvider } from './ui'

export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [theme, setTheme] = useState<ThemeMode>(systemTheme)
  const [sources, setSources] = useState<GlossarySource[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  useEffect(() => applyTheme(theme), [theme])
  useEffect(() => {
    boot().then(setSources, () => setFailed(true))
  }, [])

  const dark = theme === 'dark'
  return (
    <ToastProvider>
      <Shell
        menuItems={[
          {
            label: dark ? 'Switch to light mode' : 'Switch to dark mode',
            icon: dark ? 'sun' : 'moon',
            onSelect: () => setTheme(dark ? 'light' : 'dark'),
          },
          { label: 'Design gallery', icon: 'sliders', onSelect: () => { window.location.hash = '#/design' } },
        ]}
      >
        {route.name === 'design' ? (
          <DesignGallery />
        ) : (
          // Foundation placeholder: the real screens are built next (docs/WEB-TASKLIST.md, sections 3-4).
          <Card>
            <h1>Coming soon</h1>
            <p className="tb-muted">
              The web version of TermBox is being built. Current screen: <strong>{route.name}</strong>. Version{' '}
              {__APP_VERSION__}.
            </p>
            {failed && <p role="alert">Could not open the glossary storage in this browser.</p>}
            {sources && (
              <ul aria-label="Glossaries on this device">
                {sources.map(g => (
                  <li key={g.id}>
                    {g.name} <span className="tb-muted">({g.termCount} terms)</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </Shell>
    </ToastProvider>
  )
}
