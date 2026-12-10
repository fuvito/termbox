import { useEffect, useState } from 'react'
import { type Route, parseHash } from './route'

// Foundation placeholder: shows the shell and the current route. The real screens are built in the
// next steps of docs/WEB-TASKLIST.md (storage, design system, features).
export function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return (
    <>
      <header className="tb-header">
        <h1>TermBox</h1>
        <span>on the web</span>
      </header>
      <main className="tb-main">
        <section className="tb-card" aria-labelledby="status">
          <h2 id="status">Coming soon</h2>
          <p className="tb-muted">
            The web version of TermBox is being built. Current screen: <strong>{route.name}</strong>. Version{' '}
            {__APP_VERSION__}.
          </p>
        </section>
      </main>
    </>
  )
}
