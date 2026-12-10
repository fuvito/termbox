import { DEFAULT_GLOSSARIES } from '@termbox/core/defaults'
import { importGlossary } from '@termbox/core/import'
import { newSourceId, type Store } from './store'

// Adds the bundled glossaries once, on first launch. Ones the user deletes later stay deleted
// (the hasDefaults flag), and the first one (AI / ML) becomes the active glossary.
// loadText returns the text of a bundled CSV file; it is a parameter so tests need no network.
export async function ensureDefaults(
  store: Store,
  loadText: (file: string) => Promise<string>,
): Promise<boolean> {
  if ((await store.getPrefs()).hasDefaults) return false

  const sources = [...(await store.getSources())]
  for (const { file, name } of DEFAULT_GLOSSARIES) {
    if (sources.some(s => s.name === name)) continue
    const id = newSourceId()
    const result = importGlossary(await loadText(file), file, { id, existing: sources, fallbackName: name })
    await store.setTerms(id, result.terms)
    sources.push({ ...result.source, name })
  }
  await store.setSources(sources)

  const active = await store.getActiveSourceId()
  if (active === null) {
    const first = sources.find(s => s.name === DEFAULT_GLOSSARIES[0].name)
    await store.setActiveSourceId(first?.id ?? 'all')
  }
  await store.setPrefs({ hasDefaults: true })
  return true
}
