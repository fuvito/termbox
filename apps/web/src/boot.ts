import { loadBundledCsv, store } from './storage/browser'
import { ensureDefaults } from './storage/defaults'
import { requestPersistence } from './storage/persist'

// Runs once when the page opens: asks the browser to keep the data, adds the bundled glossaries
// on first launch (if they cannot be loaded the app still opens and retries next launch), and returns the library. Not unit tested (needs a browser); see the e2e tests.
async function run() {
  await requestPersistence(navigator.storage)
  try {
    await ensureDefaults(store, loadBundledCsv)
  } catch {
    // The built-in glossaries could not be loaded (for example no network on the very first visit).
    // Nothing was saved, so the app opens without them and tries again next time.
  }
  return { sources: await store.getSources(), activeId: await store.getActiveSourceId() }
}

// Boot runs once per page, however often it is asked for (development builds start the app twice).
// Two runs at the same time on a first launch would each add the five glossaries, and the second would
// overwrite the first's, leaving the saved active glossary pointing at one that no longer exists. The same
// can happen with two tabs opened together, so the run also takes a browser lock shared by all tabs.
let started: ReturnType<typeof run> | null = null
export function boot() {
  started ??= navigator.locks ? navigator.locks.request('termbox-web-boot', run) : run()
  return started
}
