import { loadBundledCsv, store } from './storage/browser'
import { ensureDefaults } from './storage/defaults'
import { requestPersistence } from './storage/persist'

// Runs once when the page opens: asks the browser to keep the data, adds the bundled glossaries
// on first launch, and returns the library. Not unit tested (needs a browser); see the e2e tests.
export async function boot() {
  await requestPersistence(navigator.storage)
  await ensureDefaults(store, loadBundledCsv)
  return { sources: await store.getSources(), activeId: await store.getActiveSourceId() }
}
