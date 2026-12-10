import { DEFAULT_GLOSSARIES } from '@termbox/core/defaults'
import { idbKv, sessionKv } from './kv'
import { createStore } from './store'

// The real thing, wired to this browser. Not covered by unit tests (needs a browser).
export const store = createStore(idbKv(), sessionKv(sessionStorage))

// The bundled CSV files are shared with the extension and the app. Vite turns each into a hashed
// file under /termbox/web/assets/, fetched only on first launch.
const urls = import.meta.glob<string>('../../../extension/public/*.csv', {
  query: '?url',
  import: 'default',
  eager: true,
})

export async function loadBundledCsv(file: string): Promise<string> {
  const known = DEFAULT_GLOSSARIES.some(g => g.file === file)
  const url = known ? Object.entries(urls).find(([path]) => path.endsWith(`/${file}`))?.[1] : undefined
  if (!url) throw new Error(`Bundled glossary not found: ${file}`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${file} (${res.status})`)
  return res.text()
}
