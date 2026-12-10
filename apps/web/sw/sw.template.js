// TermBox on the web: service worker. Generated into dist/sw.js at build time by the plugin in
// vite.config.ts, which fills in the version and the list of files to keep (do not edit dist/sw.js).
//
// - First load: every file of the app is saved, so later visits work with no network.
// - Updates: a new version waits until the person chooses to reload (the page shows a notice), so
//   nothing changes under them while they work.
// - Only files of this app are handled. Downloads of glossaries from other sites are left alone.

const VERSION = '__VERSION__'
const CACHE = `termbox-web-${VERSION}`
// The scope has no trailing slash (https://…/termbox/web) so the app is covered when opened with or
// without one; DIR is the same with the slash, for resolving file names.
const SCOPE = self.registration.scope.replace(/\/$/, '')
const DIR = `${SCOPE}/`
const FILES = __FILES__ // relative to the scope

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(f => new URL(f, DIR).href))))
})

self.addEventListener('activate', event => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('termbox-web-') && key !== CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const path = url.origin + url.pathname // not the #hash: screens are addressed with it
  if (path !== SCOPE && !path.startsWith(DIR)) return
  // Every address inside the app (screens are in the #hash) is the same page. The embeddable search
  // (embed.html?src=…) is its own page.
  if (request.mode === 'navigate') {
    const page = path === `${DIR}embed.html` ? 'embed.html' : 'index.html'
    event.respondWith(caches.match(new URL(page, DIR).href).then(hit => hit || fetch(request)))
    return
  }
  event.respondWith(
    // the stored copies are only ever used for this app's own files, so a Vary header (the preview
    // server sends Vary: Origin) must not make a saved file look like a different one
    caches.match(request, { ignoreVary: true }).then(
      hit =>
        hit ||
        fetch(request).then(response => {
          // files not in the list (such as a font file used for the first time) are kept as they come
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE).then(cache => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
