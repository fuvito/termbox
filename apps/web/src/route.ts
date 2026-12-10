// Hash-based routing: static hosting cannot rewrite paths, so a refresh must work on any screen.
// Examples: "#/", "#/glossaries", "#/import?url=https%3A%2F%2Fexample.com%2Fa.csv"

export type RouteName = 'search' | 'browse' | 'glossaries' | 'import' | 'settings' | 'help' | 'suggest' | 'about' | 'design'

export interface Route {
  name: RouteName
  params: Record<string, string>
}

const NAMES: Record<string, RouteName> = {
  '': 'search',
  browse: 'browse',
  glossaries: 'glossaries',
  import: 'import',
  settings: 'settings',
  help: 'help',
  suggest: 'suggest',
  about: 'about',
  design: 'design',
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '')
  const [path = '', query = ''] = raw.split('?')
  const name = NAMES[path.replace(/\/+$/, '')] ?? 'search'
  const params: Record<string, string> = {}
  for (const [k, v] of new URLSearchParams(query)) params[k] = v
  return { name, params }
}

export function buildHash(name: RouteName, params: Record<string, string> = {}): string {
  const path = name === 'search' ? '' : name
  const query = new URLSearchParams(params).toString()
  return `#/${path}${query ? `?${query}` : ''}`
}
