#!/usr/bin/env node
// Builds the web app and copies it into the landing site repository, which serves it at
// https://fuatyazar.com/termbox/web (docs/WEB-TASKLIST.md, section 9).
//
//   npm run deploy:web                    uses ../fuat-landing
//   npm run deploy:web -- /path/to/repo   uses another folder
//
// It replaces <landing>/public/termbox/web and <landing>/termbox-web completely (so removed files do not
// linger) and writes the security headers to <landing>/termbox-web-headers.json, which the route handler reads.
// It does not commit or push anything: review the landing repository's changes yourself.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const landing = resolve(process.argv[2] ?? join(root, '..', 'fuat-landing'))
if (!existsSync(join(landing, 'next.config.mjs'))) {
  console.error(`Not the landing repository (no next.config.mjs): ${landing}`)
  process.exit(1)
}

execFileSync('npm', ['run', 'build', '-w', '@termbox/web'], { cwd: root, stdio: 'inherit' })
const dist = join(root, 'apps', 'web', 'dist')
for (const must of ['index.html', 'sw.js', 'manifest.webmanifest', 'headers.json']) {
  if (!existsSync(join(dist, must))) {
    console.error(`The build has no ${must}`)
    process.exit(1)
  }
}

// Two places, because of how the landing site is hosted (Amplify serves public/ straight from its CDN,
// so headers and rewrites set in Next.js do not apply to those files):
//  - public/termbox/web/        the files that need nothing special: scripts, styles, icons, manifest
//  - termbox-web/               the pages and the service worker, served by a route handler in the landing
//                               repository (src/app/termbox/web/[[...path]]/route.ts) so they get their
//                               security headers, the /termbox/web address without a file name, and
//                               Service-Worker-Allowed
const PAGES = ['index.html', 'embed.html', 'sw.js']
const target = join(landing, 'public', 'termbox', 'web')
const pages = join(landing, 'termbox-web')
rmSync(target, { recursive: true, force: true })
rmSync(pages, { recursive: true, force: true })
mkdirSync(target, { recursive: true })
mkdirSync(pages, { recursive: true })
cpSync(dist, target, { recursive: true, filter: src => !src.endsWith('headers.json') && !PAGES.some(p => src === join(dist, p)) })
for (const p of PAGES) cpSync(join(dist, p), join(pages, p))
writeFileSync(join(landing, 'termbox-web-headers.json'), readFileSync(join(dist, 'headers.json')))

const count = (dir) => readdirSync(dir).reduce((n, f) => (statSync(join(dir, f)).isDirectory() ? n + count(join(dir, f)) : n + 1), 0)
console.log(`\nCopied ${count(target)} files to ${target} and ${PAGES.length} pages to ${pages}`)
console.log(`Wrote ${join(landing, 'termbox-web-headers.json')}`)
console.log('Review and commit them in the landing repository when you are ready to publish.')
