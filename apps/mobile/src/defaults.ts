import { type DefaultGlossaryFile, DEFAULT_GLOSSARIES } from '@termbox/core/defaults'
import { importGlossary } from '@termbox/core/import'
import { Asset } from 'expo-asset'
import { File } from 'expo-file-system'
import { type Library, newSourceId } from './library'

// The CSV files are shared with the extension. Metro needs each path spelled out.
const ASSETS: Record<DefaultGlossaryFile, number> = {
  'artificial-intelligence-and-machine-learning.csv': require('../../extension/public/artificial-intelligence-and-machine-learning.csv'),
  'biotest-diagnostics.csv': require('../../extension/public/biotest-diagnostics.csv'),
  'cybersecurity.csv': require('../../extension/public/cybersecurity.csv'),
  'finance-business-intelligence.csv': require('../../extension/public/finance-business-intelligence.csv'),
  'software-engineering-cloud-devops.csv': require('../../extension/public/software-engineering-cloud-devops.csv'),
}

async function readAsset(module: number): Promise<string> {
  const asset = await Asset.fromModule(module).downloadAsync()
  if (!asset.localUri) throw new Error('Bundled glossary is not available')
  return new File(asset.localUri).text()
}

// Adds the bundled glossaries once. Ones the user deletes later stay deleted.
export async function addDefaults(library: Library): Promise<Library> {
  const sources = [...library.sources]
  const terms = { ...library.terms }
  for (const { file, name } of DEFAULT_GLOSSARIES) {
    if (sources.some(s => s.name === name)) continue
    const id = newSourceId()
    const result = importGlossary(await readAsset(ASSETS[file]), file, { id, existing: sources, fallbackName: name })
    sources.push({ ...result.source, name })
    terms[id] = result.terms
  }
  const activeId = library.activeId ?? sources.find(s => s.name === DEFAULT_GLOSSARIES[0].name)?.id ?? 'all'
  return { ...library, sources, terms, activeId, hasDefaults: true }
}
