import { loadBundledCsv, store } from './storage/browser'
import { ensureDefaults } from './storage/defaults'
import { requestPersistence } from './storage/persist'

// Runs once when the page opens: asks the browser to keep the data, adds the bundled glossaries
// on first launch (if they cannot be loaded the app still opens and retries next launch), and returns the library. Not unit tested (needs a browser); see the e2e tests.
export async function boot() {
  await requestPersistence(navigator.storage)
  try {
    await ensureDefaults(store, loadBundledCsv)
  } catch {
    // The built-in glossaries could not be loaded (for example no network on the very first visit).
    // Nothing was saved, so the app opens without them and tries again next time.
  }
  return { sources: await store.getSources(), activeId: await store.getActiveSourceId() }
}
