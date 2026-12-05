// Minimal MV3 service worker — required by the manifest.
import { csvToTermEntries, parseCsv } from '@termbox/core/csv'
import { DEFAULT_GLOSSARIES } from '@termbox/core/defaults'
import { getSources, setActiveSourceId, setSources, setTerms } from './storage'

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason !== 'install') return
  const existing = await getSources()
  if (existing.length > 0) return

  const sources = []
  for (const { file, name } of DEFAULT_GLOSSARIES) {
    try {
      const text = await (await fetch(chrome.runtime.getURL(file))).text()
      const id = crypto.randomUUID()
      const terms = csvToTermEntries(parseCsv(text), id)
      await setTerms(id, terms)
      sources.push({
        id,
        name,
        type: 'file' as const,
        url: null,
        termCount: terms.length,
        lastLoaded: new Date().toISOString(),
        autoRefresh: false,
        secured: false,
        author: null,
        authorUrl: null,
      })
    } catch {
      // File not bundled (e.g. unpacked/dev mode) — skip silently
    }
  }

  await setSources(sources)
  const aiMl = sources.find(s => s.name === 'AI / ML')
  if (aiMl) await setActiveSourceId(aiMl.id)
})
